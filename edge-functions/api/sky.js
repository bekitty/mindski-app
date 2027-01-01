// “满天飞”小游戏的排行榜，跑在 EdgeOne 边缘函数上，地址 /api/sky。
//   GET    看榜：{ week, all, ends, here }，每榜前 20 名；here 是按网络地址猜的国家或地区，只用来先帮人填好旗，不存。请求头 x-id 是这台设备的编号，带上就多一份自己的名次
//   POST   { id, name, flag, jumps, height }：交一局的成绩。flag 是用户自己选的国家或地区代码，空着就是不挂旗。分数不听网页报的，按每一跳重新算
//   DELETE ?id= 带口令：把这个人从榜上拿掉，以后也不再收。GET 带口令时，每一行多给编号
// 和 board.js 一样，存储不能原子加一，所以每个人一条记录，成绩写在名字里：a_编号.分数.高度 是历史最高，w周_编号.分数.高度 是这一周最高，n_编号 存“旗|名字”，x_编号 是不再收的人。
import { getStore } from '@edgeone/pages-blob';

const DAILY = 60, FRESH = 15000, TOP = 20, JUMPS = 10, WEEK = 7 * 864e5; // 同一个网络地址每天最多几个新的人；榜隔多久重排；每榜几名；一局几跳
const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex' } });
const ready = env => env?.FEEDBACK_KEY?.length >= 16 && getStore({ name: 'sky', consistency: 'strong' });
const failed = e => { console.error('sky', e?.code || '', e?.message); return json({ error: 'failed' }, 500); };
const digest = async s => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))].map(b => b.toString(16).padStart(2, '0')).join('');
const allowed = async ({ request, env }) => { const h = request.headers.get('authorization') || ''; return !!h && await digest(h.replace(/^Bearer /, '')) === await digest(env.FEEDBACK_KEY); };
const isId = s => /^[0-9a-f]{20}$/.test(s || '');
const START = 4 * 864e5 - 8 * 36e5, weekOf = t => Math.floor((t - START) / WEEK), endOf = w => START + (w + 1) * WEEK; // 按北京时间，周一零点换榜

// 名字公开给所有人看：去掉看不见的字，最多 12 个字；骂人的、留联系方式的不收
const BAD = /傻[逼比叉屄bB]|[草操艹肏][你尼泥]|[你尼]妈[的逼比]|他妈|妈逼|煞笔|沙比|鸡巴|几把|婊子|贱人|强奸|约炮|裸聊|色情|赌博|代开|发票|fuck|shit|bitch|cunt|nigg|faggot|hitler|nazi|微信|加[vV微薇]|[vV][xX]|wechat|whatsapp|telegram|qq|https?|www|\.(com|cn|net|pro)|\d{6,}/i;
const more = env => (env.NAME_BLOCK || '').split('|').map(s => s.trim().toLowerCase()).filter(Boolean); // 另外不收的词放在后台的环境变量 NAME_BLOCK 里，用竖线隔开
const refused = (name, env) => [name, name.replace(/[\s\p{P}\p{S}]/gu, '')].some(s => BAD.test(s) || more(env).some(w => s.toLowerCase().includes(w)));
const nameOf = v => typeof v === 'string' ? [...v.normalize('NFKC').replace(/[\p{C}\p{Zl}\p{Zp}\u3164\u115f\u1160]/gu, '').replace(/\p{M}{3,}/gu, '').replace(/\s+/g, ' ').trim()].slice(0, 12).join('').trim() : '';

// 按每一跳重新算分，规则和 src/sky.js 一样。一跳是 [出了几招, 摆了几个姿势, 新碰到几样东西, 落地 0 没做动作 1 差点 2 稳 4 压哨, 落地前按住 0 没有 1 早了 2 刚好]
export function scoreOf(jumps) {
  if (!Array.isArray(jumps) || !jumps.length || jumps.length > JUMPS) return -1; let score = 0, combo = 0, seen = 0;
  for (const j of jumps) {
    if (!Array.isArray(j) || j.length !== 5 || !j.every(v => Number.isInteger(v) && v >= 0)) return -1; const [n, poses, sights, times, brace] = j;
    const top = Math.min(66, 5.9 * (1 + combo)), air = 2 * Math.sqrt(2 * top / (11 + Math.min(top, 60) * .09)) * 2 + .3; // 蓄满力能在天上待多久，慢动作也算进去
    if (n > 4 + air * 12 || poses > 2 + air / .25 || ![0, 1, 2, 4].includes(times) || brace > 2 || brace && !times || !times !== !(n + poses)) return -1;
    let pts = 50 * n * (n + 1) + 150 * poses; for (let i = 0; i < sights; i++) pts += 200 * ++seen; if (seen > 6) return -1;
    combo = times ? combo + 1 : 0; score += Math.round(pts * times * [1, 1.2, 1.5][brace] * (1 + (combo - 1) * .25) / 10) * 10 || 0;
  }
  return score;
}

const read = k => { const [who, s, h] = k.split('.'); return [who.slice(who.indexOf('_') + 1), +s || 0, +h || 0]; };
const rank = rows => { const best = new Map(); for (const r of rows) if (!(best.get(r[0])?.[1] >= r[1])) best.set(r[0], r); return [...best.values()].sort((a, b) => b[1] - a[1]); }; // 换新记录时旧的可能还没删掉，同一个人只算最高的那条
async function board(store, now, mine) { // mine：刚交上来的，榜还没重排时先把它插进去
  const w = weekOf(now), old = JSON.parse(await store.get('top') || 'null'); let b = old && old.w === w && now - old.at < FRESH ? old : null;
  if (!b) { const [a, k] = await Promise.all(['a_', `w${w}_`].map(async prefix => rank((await store.list({ prefix })).blobs.map(x => read(x.key))))); b = { at: now, w, all: a, week: k, names: {} }; }
  if (mine) { b.names[mine.id] = mine.tag; for (const k of ['all', 'week']) if (mine[k]) b[k] = rank([...b[k], [mine.id, ...mine[k]]]); }
  const need = [...new Set([...b.all.slice(0, TOP), ...b.week.slice(0, TOP)].map(r => r[0]))].filter(id => !(id in b.names)); await Promise.all(need.map(async id => { b.names[id] = await store.get('n_' + id) || ''; }));
  if (b !== old || mine || need.length) await store.set('top', JSON.stringify(b)); return b;
}
const split = v => { const i = (v || '').indexOf('|'); return { name: (v || '').slice(i + 1) || '?', flag: (v || '').slice(0, Math.max(0, i)) }; };
async function show(store, b, { request, id, admin }) {
  const row = r => ({ ...split(b.names[r[0]]), score: r[1], height: r[2], ...(r[0] === id && { me: true }), ...(admin && { id: r[0] }) }), out = { week: b.week.slice(0, TOP).map(row), all: b.all.slice(0, TOP).map(row), ends: endOf(b.w), here: request.eo?.geo?.countryCodeAlpha2 || '' };
  if (isId(id)) for (const k of ['week', 'all']) { const i = b[k].findIndex(r => r[0] === id); if (i < 0) continue; const up = b[k][i - 1]; (out.mine ??= {})[k] = { rank: i + 1, of: b[k].length, score: b[k][i][1], ...(up && { next: { name: split(b.names[up[0]] ?? await store.get('n_' + up[0])).name, gap: up[1] - b[k][i][1] } }) }; }
  return json(out);
}

export async function onRequestGet({ request, env }) {
  const store = ready(env); if (!store) return json({ error: 'not_ready' }, 503);
  try { return await show(store, await board(store, Date.now()), { request, id: request.headers.get('x-id') || '', admin: await allowed({ request, env }) }); } catch (e) { return failed(e); }
}

export async function onRequestPost({ request, env }) {
  const store = ready(env); if (!store) return json({ error: 'not_ready' }, 503);
  if (!/^application\/json/.test(request.headers.get('content-type') || '') || request.headers.get('sec-fetch-site') === 'cross-site') return json({ error: 'refused' }, 403);
  let d; try { const raw = await request.text(); if (raw.length > 1000) return json({ error: 'too_long' }, 413); d = JSON.parse(raw); } catch (e) { return json({ error: 'bad' }, 400); }
  if (!isId(d?.id)) return json({ error: 'bad' }, 400); const name = nameOf(d.name); if (!/[\p{L}\p{N}\p{Extended_Pictographic}]/u.test(name)) return json({ error: 'name' }, 400); if (refused(name, env)) return json({ error: 'name' }, 400);
  const flag = /^[A-Z]{2}$/.test(d.flag) ? d.flag : '', tag = `${flag}|${name}`, fresh = d.jumps != null, score = fresh ? scoreOf(d.jumps) : 0, height = Math.min(70, Math.max(0, Math.round(+d.height) || 0)); if (fresh && score <= 0) return json({ error: 'bad' }, 400); // 不带 jumps 就是只改名字
  try {
    const now = Date.now(), w = weekOf(now), keys = async prefix => (await store.list({ prefix })).blobs.map(b => b.key), [was, a, k, out] = await Promise.all([store.get('n_' + d.id), keys(`a_${d.id}.`), keys(`w${w}_${d.id}.`), store.get('x_' + d.id)]);
    if (out) return json({ error: 'refused' }, 403); if (!fresh && was == null) return json({ error: 'bad' }, 400);
    if (was == null) { const day = Math.floor(now / 864e5), ip = request.eo?.clientIp; if (ip) { const mark = 'l_' + (await digest(env.FEEDBACK_KEY + ip)).slice(0, 32), [d0, n0] = (await store.get(mark) || '').split(':').map(Number), used = d0 === day ? n0 : 0; if (used >= DAILY) return json({ error: 'too_many' }, 429); await store.set(mark, `${day}:${used + 1}`); } }
    if (was !== tag) await store.set('n_' + d.id, tag);
    const keep = async (pre, had) => { const top = rank(had.map(read))[0]; if (!fresh || top && top[1] >= score) return top ? top.slice(1) : null; await store.set(`${pre}${d.id}.${score}.${height}`, '1'); await Promise.all(had.map(x => store.delete(x))); return [score, height]; };
    const [all, week] = await Promise.all([keep('a_', a), keep(`w${w}_`, k)]); return await show(store, await board(store, now, { id: d.id, tag, all, week }), { request, id: d.id });
  } catch (e) { return failed(e); }
}

export async function onRequestDelete({ request, env }) {
  const store = ready(env); if (!store) return json({ error: 'not_ready' }, 503); if (!await allowed({ request, env })) return json({ error: 'key' }, 401);
  const id = new URL(request.url).searchParams.get('id'); if (!isId(id)) return json({ error: 'bad' }, 400);
  try { await store.set('x_' + id, '1'); const w = weekOf(Date.now()), old = (await Promise.all([`a_${id}.`, `w${w}_${id}.`].map(async prefix => (await store.list({ prefix })).blobs))).flat(); await Promise.all([...old.map(b => store.delete(b.key)), store.delete('n_' + id), store.delete('top')]); return json({ ok: true }); } catch (e) { return failed(e); }
}
