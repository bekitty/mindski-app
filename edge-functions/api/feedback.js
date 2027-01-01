// 反馈接口，跑在 EdgeOne 边缘函数上，地址 /api/feedback。
// 内容存在 EdgeOne 的 Blob 存储里，第一次使用时平台自动创建。后台只要设一个环境变量 FEEDBACK_KEY，是查看反馈的口令。
//   POST   任何人提交一条反馈
//   GET    带口令，按时间从新到旧列出反馈
//   DELETE 带口令，删掉一条
import { getStore } from '@edgeone/pages-blob';

const DAILY = 10, PAGE = 50; // 同一个网络地址每天大约最多提交几条（存储不能原子计数，同时发来的几条可能一起放过）；每页几条
const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex' } });
const ready = env => env?.FEEDBACK_KEY?.length >= 16 && getStore({ name: 'feedback', consistency: 'strong' }); // 口令太短也算没设好，免得收了反馈却打不开列表
const failed = e => { console.error('feedback', e?.code || '', e?.message); return json({ error: 'failed' }, 500); };
const clean = (v, max) => typeof v === 'string' ? v.trim().slice(0, max) : '';
const digest = async s => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))].map(b => b.toString(16).padStart(2, '0')).join('');
const allowed = async ({ request, env }) => {
  const key = env?.FEEDBACK_KEY, given = (request.headers.get('authorization') || '').replace(/^Bearer /, '');
  return await digest(given) === await digest(key);
};

export async function onRequestPost({ request, env }) {
  const store = ready(env); if (!store) return json({ error: 'not_ready' }, 503);
  // 只收自己网页发来的：别的网站发不出带这个类型的请求
  if (!/^application\/json/.test(request.headers.get('content-type') || '') || request.headers.get('sec-fetch-site') === 'cross-site') return json({ error: 'refused' }, 403);
  let d; try { const raw = await request.text(); if (raw.length > 8000) return json({ error: 'too_long' }, 413); d = JSON.parse(raw); } catch (e) { return json({ error: 'bad' }, 400); }
  const text = clean(d?.text, 2000); if (!text) return json({ error: 'empty' }, 400);
  try {
    // 只存网络地址加口令算出的一段码，不存地址本身；同一个人反复覆盖同一条记录，不会越积越多
    const now = Date.now(), since = Math.abs(now - d.since) < 864e5 ? Math.floor(d.since) : now, day = Math.floor(now / 864e5), ip = request.eo?.clientIp, mark = ip && 'l_' + (await digest(env.FEEDBACK_KEY + ip)).slice(0, 32);
    let count; if (mark) {
      const [d0, n0] = (await store.get(mark) || '').split(':').map(Number), n = d0 === day ? n0 : 0;
      if (n >= DAILY) return json({ error: 'too_many' }, 429);
      count = store.set(mark, `${day}:${n + 1}`);
    }
    // 网络慢时网页可能已经放弃、这里却存成了，对方会再发一次。同一条反馈带着同样的 since 和 id，重发只会覆盖，不会变成两条
    // 键按字母顺序列出，所以用“很大的数减去时间”，新的排在前面
    const id = `f_${1e14 - since}_${/^\w{8}$/.test(d.id) ? d.id : crypto.randomUUID().slice(0, 8)}`;
    await Promise.all([count, store.set(id, JSON.stringify({ at: since, kind: clean(d.kind, 20), text, contact: clean(d.contact, 120), where: clean(d.where, 120), lang: clean(d.lang, 10), device: clean(d.device, 40), country: clean(request.eo?.geo?.countryCodeAlpha2, 4) }))]);
    return json({ ok: true });
  } catch (e) { return failed(e); }
}

export async function onRequestGet(context) {
  const store = ready(context.env); if (!store) return json({ error: 'not_ready' }, 503);
  if (!await allowed(context)) return json({ error: 'key' }, 401);
  try {
    const cursor = new URL(context.request.url).searchParams.get('cursor') || undefined, page = await store.list({ prefix: 'f_', limit: PAGE, paginate: false, ...(cursor && { cursor }) });
    const rows = await Promise.all(page.blobs.map(async ({ key: id }) => { const v = await store.get(id); return v ? { id, ...JSON.parse(v) } : null; }));
    return json({ rows: rows.filter(Boolean), cursor: page.cursor || null });
  } catch (e) { return failed(e); }
}

export async function onRequestDelete(context) {
  const store = ready(context.env); if (!store) return json({ error: 'not_ready' }, 503);
  if (!await allowed(context)) return json({ error: 'key' }, 401);
  const id = new URL(context.request.url).searchParams.get('id') || ''; if (!/^f_\d+_\w+$/.test(id)) return json({ error: 'bad' }, 400);
  try { await store.delete(id); return json({ ok: true }); } catch (e) { return failed(e); }
}
