// 每个动作多少人“练会了”，跑在 EdgeOne 边缘函数上，地址 /api/learned。
//   POST  { id, seq, mask }：这个人练会了哪些动作。mask 的第 n 位是 LEVELS 里第 n 个动作，seq 每改一次加一
//   GET   只看数字：{ people, counts }，counts 按 LEVELS 的顺序
// 和 board.js 一样，存储不能原子加一，所以不存总数，每个人一条记录：名字是 p_编号.第几次改.练会了哪些，数一遍名字就是真实的人数。
import { getStore } from '@edgeone/pages-blob';

const DAILY = 100, FRESH = 20000, BITS = 30; // 同一个网络地址每天最多算几个新的人；总数隔多久重数；最多记几个动作
const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex' } });
const ready = env => env?.FEEDBACK_KEY?.length >= 16 && getStore({ name: 'learned', consistency: 'strong' });
const failed = e => { console.error('learned', e?.code || '', e?.message); return json({ error: 'failed' }, 500); };
const digest = async s => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))].map(b => b.toString(16).padStart(2, '0')).join('');
const bits = m => Array.from({ length: BITS }, (_, i) => m >> i & 1);

async function count(store, now) {
  const old = JSON.parse(await store.get('total') || 'null'); if (old && now - old.at < FRESH) return { ...old, stale: true };
  const last = new Map(); for (const { key } of (await store.list({ prefix: 'p_' })).blobs) { const [id, seq, mask] = key.split('.'); if (!(last.get(id)?.[0] >= +seq)) last.set(id, [+seq, +mask || 0]); } // 换新记录时旧的可能还没删掉，只认最后一次
  const counts = Array(BITS).fill(0); let people = 0; for (const [, m] of last.values()) { if (m) people++; bits(m).forEach((v, i) => { counts[i] += v; }); }
  const total = { people, counts, at: now }; await store.set('total', JSON.stringify(total)); return total;
}
const reply = ({ people, counts }) => json({ people, counts });

export async function onRequestGet({ env }) {
  const store = ready(env); if (!store) return json({ error: 'not_ready' }, 503);
  try { return reply(await count(store, Date.now())); } catch (e) { return failed(e); }
}

export async function onRequestPost({ request, env }) {
  const store = ready(env); if (!store) return json({ error: 'not_ready' }, 503);
  if (!/^application\/json/.test(request.headers.get('content-type') || '') || request.headers.get('sec-fetch-site') === 'cross-site') return json({ error: 'refused' }, 403);
  let d; try { const raw = await request.text(); if (raw.length > 300) return json({ error: 'too_long' }, 413); d = JSON.parse(raw); } catch (e) { return json({ error: 'bad' }, 400); }
  if (!/^[0-9a-f]{20}$/.test(d?.id) || !Number.isInteger(d.seq) || d.seq < 1 || d.seq > 1e6 || !Number.isInteger(d.mask) || d.mask < 0 || d.mask >= 2 ** BITS) return json({ error: 'bad' }, 400);
  try {
    const now = Date.now(), had = (await store.list({ prefix: `p_${d.id}.` })).blobs.map(b => b.key), [seq, was] = had.map(k => k.split('.').slice(1).map(Number)).sort((a, b) => b[0] - a[0])[0] || [0, 0];
    if (d.seq <= seq) return reply(await count(store, now)); // 重发的，或比已经收到的旧
    if (!had.length) { // 新来的人：先看这个网络地址今天是不是已经来了太多
      const day = Math.floor(now / 864e5), ip = request.eo?.clientIp;
      if (ip) { const mark = 'l_' + (await digest(env.FEEDBACK_KEY + ip)).slice(0, 32), [d0, n0] = (await store.get(mark) || '').split(':').map(Number), used = d0 === day ? n0 : 0; if (used >= DAILY) return json({ error: 'too_many' }, 429); await store.set(mark, `${day}:${used + 1}`); }
    }
    await store.set(`p_${d.id}.${d.seq}.${d.mask}`, '1'); await Promise.all(had.map(k => store.delete(k)));
    const total = await count(store, now); if (!total.stale) return reply(total);
    const a = bits(was), b = bits(d.mask); const next = { people: Math.max(0, total.people + !!d.mask - !!was), counts: total.counts.map((n, i) => Math.max(0, n + b[i] - a[i])), at: total.at }; await store.set('total', JSON.stringify(next)); return reply(next); // 总数还没重数时，把刚改的算上；同时改的人互相覆盖也不要紧，过一会儿重数就准了
  } catch (e) { return failed(e); }
}
