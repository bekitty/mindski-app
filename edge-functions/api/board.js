// “我要单板”的计数，跑在 EdgeOne 边缘函数上，地址 /api/board。
//   POST  { id, n, was }：这个人一共点了 n 次，上次收到的是 was 次
//   GET   只看数字
// 存储不能原子加一，几个人同时点会互相覆盖，所以不存总数，每个人一条记录：名字是 b_编号.次数，数一遍名字就是真实的人数和次数。
import { getStore } from '@edgeone/pages-blob';

const DAILY = 100, MOST = 999, FRESH = 20000; // 同一个网络地址每天最多算几个新的人（手机网络常常很多人共用一个地址，不能太小）；每人最多记几次（次数是对方报来的，防不住作假，封顶让一个人改不了大局，看需求以人数为准）；总数隔多久重数
const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex' } });
const ready = env => env?.FEEDBACK_KEY?.length >= 16 && getStore({ name: 'board', consistency: 'strong' });
const failed = e => { console.error('board', e?.code || '', e?.message); return json({ error: 'failed' }, 500); };
const digest = async s => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))].map(b => b.toString(16).padStart(2, '0')).join('');

async function count(store, now) {
  const old = JSON.parse(await store.get('total') || 'null'); if (old && now - old.at < FRESH) return { ...old, stale: true };
  const best = new Map(); for (const { key } of (await store.list({ prefix: 'b_' })).blobs) { const [id, n] = key.split('.'); best.set(id, Math.max(best.get(id) || 0, +n || 0)); } // 换新记录时旧的可能还没删掉，同一个人只算最多的那条
  const total = { people: best.size, taps: [...best.values()].reduce((a, n) => a + n, 0), at: now }; await store.set('total', JSON.stringify(total)); return total;
}
const reply = ({ people, taps }) => json({ people, taps });

export async function onRequestGet({ env }) {
  const store = ready(env); if (!store) return json({ error: 'not_ready' }, 503);
  try { return reply(await count(store, Date.now())); } catch (e) { return failed(e); }
}

export async function onRequestPost({ request, env }) {
  const store = ready(env); if (!store) return json({ error: 'not_ready' }, 503);
  if (!/^application\/json/.test(request.headers.get('content-type') || '') || request.headers.get('sec-fetch-site') === 'cross-site') return json({ error: 'refused' }, 403);
  let d; try { const raw = await request.text(); if (raw.length > 300) return json({ error: 'too_long' }, 413); d = JSON.parse(raw); } catch (e) { return json({ error: 'bad' }, 400); }
  if (!/^[0-9a-f]{20}$/.test(d?.id) || !Number.isInteger(d.n) || d.n < 1) return json({ error: 'bad' }, 400);
  try {
    const now = Date.now(), n = Math.min(d.n, MOST), was = Number.isInteger(d.was) && d.was > 0 ? Math.min(d.was, MOST) : 0, key = k => `b_${d.id}.${k}`;
    const known = was && await store.get(key(was)) != null; let fresh = false;
    if (known && n <= was) return reply(await count(store, now));
    if (!known) { // 名单里没有这个人：先看这个网络地址今天是不是已经来了太多新的人
      fresh = !(await store.list({ prefix: `b_${d.id}.`, limit: 1 })).blobs.length;
      const day = Math.floor(now / 864e5), ip = request.eo?.clientIp;
      if (fresh && ip) { const mark = 'l_' + (await digest(env.FEEDBACK_KEY + ip)).slice(0, 32), [d0, n0] = (await store.get(mark) || '').split(':').map(Number), used = d0 === day ? n0 : 0; if (used >= DAILY) return json({ error: 'too_many' }, 429); await store.set(mark, `${day}:${used + 1}`); }
    }
    await store.set(key(n), '1'); if (known) await store.delete(key(was));
    const total = await count(store, now); return reply(fresh && total.stale ? { people: total.people + 1, taps: total.taps + n } : total); // 总数还没重数时，把刚来的这个人加上
  } catch (e) { return failed(e); }
}
