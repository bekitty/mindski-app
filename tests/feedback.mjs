// 反馈从头走一遍：真正运行边缘函数的代码，存储用内存代替。查提交、连续提交限制、口令、列表、删除，再用浏览器从课程页和小测试提交，在反馈列表里看到
import { chromium } from 'playwright-core'; import http from 'http'; import fs from 'fs'; import path from 'path'; import { registerHooks } from 'module';
const D = path.resolve('dist'), SHOTS = process.env.SHOTS, KEY = 'test-key-0123456789', data = new Map(), errors = [], ok = (c, m) => { if (!c) errors.push('反馈：' + m); };
globalThis.__store = { get: async k => data.get(k) ?? null, set: async (k, v) => { data.set(k, v); }, delete: async k => { data.delete(k); }, list: async ({ prefix = '', limit = Infinity, cursor }) => { const all = [...data.keys()].filter(k => k.startsWith(prefix) && (!cursor || k > cursor)).sort(), part = all.slice(0, limit); return { blobs: part.map(key => ({ key, etag: '' })), directories: [], ...(all.length > part.length && { cursor: part.at(-1) }) }; } };
registerHooks({ resolve: (name, at, next) => name === '@edgeone/pages-blob' ? { url: 'data:text/javascript,export const getStore = () => globalThis.__store', shortCircuit: true } : next(name, at) });
const api = await import('../edge-functions/api/feedback.js');
let ip = '1.1.1.1', down = false; const env = {};
const call = (method, { query = '', body, headers = {} } = {}) => { const request = new Request('https://mindski.pro/api/feedback' + query, { method, body, headers }); request.eo = { clientIp: ip, geo: { countryCodeAlpha2: 'SA' } }; return api['onRequest' + method[0] + method.slice(1).toLowerCase()]({ request, env }); };
const J = { 'content-type': 'application/json' }, A = { authorization: 'Bearer ' + KEY }, post = (o, h = J) => call('POST', { body: typeof o === 'string' ? o : JSON.stringify(o), headers: h });

ok((await post({ text: 'x' })).status === 503, '没设口令时应该报没准备好'); env.FEEDBACK_KEY = KEY;
ok((await post({ text: '  ' })).status === 400, '空的不该收'); ok((await post('null')).status === 400, '坏数据不该收'); ok((await post('{')).status === 400, '坏数据不该收'); ok((await post({ text: 'x' }, { 'content-type': 'text/plain' })).status === 403, '别的网站发来的不该收'); ok((await post({ text: 'x'.repeat(9000) })).status === 413, '太长的不该收');
for (let i = 0; i < 10; i++) ok((await post({ text: '第' + i, contact: 'a'.repeat(500) })).status === 200, `第 ${i} 条没收下`); ok((await post({ text: 'x' })).status === 429, '同一个人第 11 条应该挡住'); ip = '2.2.2.2'; ok((await post({ text: 'x' })).status === 200, '换一个人应该能发'); ok(![...data].flat().join().includes('1.1.1.1'), '不该存网络地址');
ip = '3.3.3.3'; { const n = data.size, one = { text: '重发', since: Date.now() - 5000, id: 'abcd1234' }; await post(one); await post(one); ok(data.size === n + 2, '同一条反馈重发，存成了两条'); [...data.keys()].filter(k => k.endsWith('abcd1234')).forEach(k => data.delete(k)); await post({ text: '乱时间', since: 5, id: '../x' }); const k = [...data.keys()].at(-1); ok(/^f_\d{14}_\w{8}$/.test(k), '乱填的编号不该直接用 ' + k); data.delete(k); }
ok((await call('GET')).status === 401 && (await call('GET', { headers: { authorization: 'Bearer x' } })).status === 401, '没口令不该看到'); ok((await call('DELETE', { query: '?id=f_1_a' })).status === 401, '没口令不该能删');
env.FEEDBACK_KEY = 'short'; ok((await call('GET', { headers: { authorization: 'Bearer short' } })).status === 503 && (await post({ text: 'x' })).status === 503, '口令太短时，提交和查看都应该报没准备好'); env.FEEDBACK_KEY = KEY;
for (let i = 0; i < 60; i++) data.set(`f_${1e14 - 1e12 - i}_old${i}`, JSON.stringify({ at: 1e12 + i, text: '旧' + i }));
let seen = [], cur = null; do { const d = await (await call('GET', { headers: A, query: cur ? '?cursor=' + cur : '' })).json(); seen.push(...d.rows); cur = d.cursor; } while (cur); ok(seen.length === 71 && new Set(seen.map(r => r.id)).size === 71, `翻页后应有 71 条，实际 ${seen.length}`); ok(seen.every((r, i) => !i || r.at <= seen[i - 1].at), '应该新的在前'); ok((seen.find(r => r.contact)?.contact.length) === 120, '联系方式没有截短'); data.clear();

const T = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.jpg': 'image/jpeg', '.png': 'image/png' };
const server = http.createServer(async (q, r) => {
  const u = q.url.split('?')[0], f = path.join(D, u.endsWith('/') ? u + 'index.html' : u);
  if (u === '/api/feedback') { let body = ''; for await (const c of q) body += c; if (down && body.includes('手机中文')) { await call('POST', { body, headers: J });  r.writeHead(500); return r.end(); } const a = await call(q.method, { query: q.url.slice(u.length), body: body || undefined, headers: Object.fromEntries(['content-type', 'authorization', 'sec-fetch-site'].filter(h => q.headers[h]).map(h => [h, q.headers[h]])) }); r.writeHead(a.status, Object.fromEntries(a.headers)); return r.end(await a.text()); }
  if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': T[path.extname(f)] || 'application/octet-stream' }); r.end(fs.readFileSync(f));
});
await new Promise(go => server.listen(0, '127.0.0.1', go)); const base = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
await Promise.all([['手机中文', 393, 590, 'zh-CN', true], ['小手机英文', 360, 560, 'en-US', true], ['电脑中文', 1280, 800, 'zh-CN', false], ['电脑英文', 1280, 800, 'en-US', false], ['小测试', 393, 590, 'zh-CN', true]].map(async ([name, width, height, locale, mobile], n) => {
  const cx = await browser.newContext({ viewport: { width, height }, locale, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: SHOTS ? 2 : 1 }), page = await cx.newPage(), say = `${name}的反馈`;
  const shot = async s => { if (SHOTS) { await page.waitForTimeout(500); await page.screenshot({ path: path.join(SHOTS, `fb-${n}-${s}.png`) }); } };
  page.setDefaultTimeout(60000); /* 没有显卡的机器上，几个页面同时载入人体模型会卡十几秒 */  page.on('pageerror', e => ok(false, `${name} 脚本报错 ${e.message}`));
  try {
    if (name === '小测试') { await page.goto(base + '/test/'); await page.evaluate(() => __quiz.result('aframe')); await page.locator('#fbq').scrollIntoViewIfNeeded(); await shot('entry'); await page.click('#fbq'); }
    else { if (!SHOTS) await page.addInitScript(() => { window.__stop = 1; for (const G of [WebGL2RenderingContext, WebGLRenderingContext]) for (const k of Object.getOwnPropertyNames(G.prototype)) if (/^draw(Arrays|Elements)/.test(k)) G.prototype[k] = () => { }; }); /* 这里不查 3D，不画它，没有显卡的机器才跟得上 */ await page.goto(base + '/#see=3'); await page.waitForFunction(shots => window.__app && (!shots || document.getElementById('load').hidden), !!SHOTS, { timeout: 60000 }); await page.evaluate(() => { __app.go(3, 5); window.__stop = 1; }); if (mobile) { await page.waitForTimeout(500); await page.evaluate(() => document.getElementById('mset').click()); await page.waitForSelector('.fbm'); await shot('entry'); await page.evaluate(() => document.querySelector('.fbm').click()); } else { await shot('entry'); await page.click('#fbo'); } }
    await page.waitForSelector('#fb[open]'); await page.evaluate(() => Promise.all(fb.getAnimations().map(a => a.finished))); const b = await page.locator('#fb').boundingBox(); ok(b.y >= 0 && b.y + b.height <= height + 1 && b.x >= 0 && b.x + b.width <= width, `${name} 反馈框超出屏幕`); ok(await page.evaluate(() => fb.scrollHeight <= fb.clientHeight + 1), `${name} 反馈框要滚动才能看全`);
    ok(await page.evaluate(() => [...fb.querySelectorAll('.kinds button')].every(b => b.scrollWidth <= b.clientWidth && b.clientWidth > 60)), `${name} 分类按钮的字超出按钮`);
    await shot('open'); await page.click('#fb form .send'); ok(await page.textContent('#fb .er'), `${name} 空着发没有提示`);
    await page.click('#fb [data-kind=wrong]'); await page.fill('#fb textarea', say); await page.fill('#fb input', '<b>x</b>');
    if (n === 0) { down = true; await page.click('#fb form .send'); await page.waitForFunction(() => /没发出去/.test(document.querySelector('#fb .er').textContent)); ok(await page.inputValue('#fb textarea') === say, '没发出去时，写的内容丢了'); await shot('fail'); down = false; }
    await page.click('#fb form .send'); await page.waitForSelector('#fb .end:not([hidden])'); await shot('done'); await page.click('#fb .ok'); ok(await page.isHidden('#fb'), `${name} 关不掉`);
    const r = [...data.values()].filter(v => v[0] === '{').map(v => JSON.parse(v)).find(v => v.text === say); ok(r?.kind === 'wrong' && r.where.length > 6, `${name} 没存对 ${JSON.stringify(r)}`); if (n === 0) console.log(r.where);
    if (n === 0) { await page.goto(base + '/#feedback'); await page.reload(); await page.waitForSelector('#fb[open]').catch(() => ok(false, '#feedback 没有直接打开')); }
  } catch (e) { ok(false, `${name} ${e.message.split('\n')[0]}`); } await cx.close();
}));
const page = await browser.newPage({ viewport: { width: 393, height: 700 } });
try {
  await page.goto(base + '/inbox/'); await page.fill('#key', 'wrong'); await page.click('.go'); await page.waitForFunction(() => msg.textContent === '口令不对'); ok(await page.isVisible('#in'), '口令错了应该能重输');
  await page.fill('#key', KEY); await page.click('.go'); await page.waitForSelector('article'); ok(await page.locator('article').count() === 5 && await page.locator('article .c b').count() === 0, '列表条数不对，或把别人写的内容当网页显示了'); if (SHOTS) await page.screenshot({ path: path.join(SHOTS, 'fb-inbox.png') });
  await page.click('article button >> nth=0'); await page.click('article button >> nth=0'); await page.waitForFunction(() => document.querySelectorAll('article').length === 4); ok([...data.keys()].filter(k => k.startsWith('f_')).length === 4, '没有真的删掉');
} catch (e) { ok(false, '反馈列表 ' + e.message.split('\n')[0]); }
await browser.close(); server.close(); if (errors.length) { console.error(errors.join('\n')); process.exit(1); } console.log('反馈检查通过');
