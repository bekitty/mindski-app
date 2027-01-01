// “练会了”从头走一遍：运行真正的边缘函数，存储用内存代替。查人数、取消、重发、同时来的人，再用浏览器在手机和电脑上点
import { chromium } from 'playwright-core'; import http from 'http'; import fs from 'fs'; import path from 'path'; import { registerHooks } from 'module';
const D = path.resolve('dist'), KEY = 'test-key-0123456789', data = new Map(), errors = [], ok = (c, m) => { if (!c) errors.push('练会了：' + m); };
globalThis.__store = { get: async k => data.get(k) ?? null, set: async (k, v) => { data.set(k, v); }, delete: async k => { data.delete(k); }, list: async ({ prefix = '' }) => ({ blobs: [...data.keys()].filter(k => k.startsWith(prefix)).sort().map(key => ({ key })), directories: [] }) };
registerHooks({ resolve: (name, at, next) => name === '@edgeone/pages-blob' ? { url: 'data:text/javascript,export const getStore = () => globalThis.__store', shortCircuit: true } : next(name, at) });
const api = await import('../edge-functions/api/learned.js'), env = { FEEDBACK_KEY: KEY }, J = { 'content-type': 'application/json' }; let ip = '1.1.1.1';
const call = (method, body, headers = J) => { const request = new Request('https://mindski.pro/api/learned', { method, body, headers }); request.eo = { clientIp: ip }; return api[method === 'GET' ? 'onRequestGet' : 'onRequestPost']({ request, env }); };
const id = i => i.toString(16).padStart(20, '0'), mark = (i, seq, mask) => call('POST', JSON.stringify({ id: id(i), seq, mask }));
const same = async (p, c, m) => { data.delete('total'); const d = await (await call('GET')).json(); ok(d.people === p && d.counts.slice(0, 3).join() === c.join(), `${m}：应为 ${p} 人 ${c}，实际 ${JSON.stringify(d)}`); };
await same(0, [0, 0, 0], '没人点'); await mark(1, 1, 0b101); await same(1, [1, 0, 1], '第一个人'); await mark(1, 1, 0b111); await same(1, [1, 0, 1], '重发'); await mark(1, 3, 0b010); await mark(1, 2, 0b111); await same(1, [0, 1, 0], '改过以后，晚到的旧消息不算');
{ const d = await (await mark(2, 1, 0b010)).json(); ok(d.people === 2 && d.counts[1] === 2, '新来的人没有马上看到自己'); const e = await (await mark(2, 2, 0)).json(); ok(e.people === 1 && e.counts[1] === 1, '取消后人数不对'); } await same(1, [0, 1, 0], '取消');
data.set(`p_${id(1)}.2.7`, '1'); await same(1, [0, 1, 0], '旧记录没删掉也不多算'); await Promise.all(Array.from({ length: 20 }, (_, i) => mark(100 + i, 1, 1))); await same(21, [20, 1, 0], '20 个人同时点');
for (const b of ['{', 'null', JSON.stringify({ id: '../x', seq: 1, mask: 1 }), JSON.stringify({ id: id(1), seq: 9, mask: -1 }), JSON.stringify({ id: id(1), seq: 9, mask: 2 ** 31 }), JSON.stringify({ id: id(1), seq: 0, mask: 1 })]) ok((await call('POST', b)).status === 400, '坏数据不该收 ' + b); ok((await call('POST', '{}', { 'content-type': 'text/plain' })).status === 403, '别的网站发来的不该收');
ip = '2.2.2.2'; let last; for (let i = 0; i < 101; i++) last = await mark(1000 + i, 1, 1); ok(last.status === 429, '同一个网络地址刷人数没有挡住'); ok((await mark(1000, 2, 3)).status === 200, '已经算过的人应该还能改'); ok(![...data].flat().join().includes('2.2.2.2'), '不该存网络地址'); data.clear();
for (let i = 0; i < 60; i++) data.set(`p_${id(5000 + i)}.1.8`, '1'); ip = '3.3.3.3'; // 60 人练会了卡宾大弯

const T = { '.html': 'text/html', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.jpg': 'image/jpeg' };
const server = http.createServer(async (q, r) => {
  const u = q.url.split('?')[0], f = path.join(D, path.extname(u) ? u : u + '/index.html');
  if (u === '/api/learned') { let body = ''; for await (const c of q) body += c; const a = await call(q.method, body || undefined, { 'content-type': q.headers['content-type'] || '' }); r.writeHead(a.status, Object.fromEntries(a.headers)); return r.end(await a.text()); }
  if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': T[path.extname(f)] || 'application/octet-stream' }); r.end(fs.readFileSync(f));
});
await new Promise(go => server.listen(0, '127.0.0.1', go)); const base = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
await Promise.all([['手机中文', 393, 590, 'zh-CN', true], ['小手机英文', 360, 560, 'en-US', true], ['电脑中文', 1440, 790, 'zh-CN', false], ['小窗口英文', 820, 560, 'en-US', false]].map(async ([name, width, height, locale, mobile], k) => {
  const cx = await browser.newContext({ viewport: { width, height }, locale, isMobile: mobile, hasTouch: mobile }), page = await cx.newPage(); page.setDefaultTimeout(60000); page.on('pageerror', e => ok(false, `${name} 脚本报错 ${e.message}`));
  try {
    await page.addInitScript(() => { for (const G of [WebGL2RenderingContext, WebGLRenderingContext]) for (const k of Object.getOwnPropertyNames(G.prototype)) if (/^draw(Arrays|Elements)/.test(k)) G.prototype[k] = () => { }; });
    const open = async () => { await page.goto(base + '/carving'); await page.waitForFunction(() => window.__app && document.getElementById('load').hidden); }, S = f => page.evaluate(f); await open();
    // 四个浏览器共用一份人数，慢的那个打开时，别的可能已经点过，所以是 60 到 63
    await S(() => __app.go(3, 6)); await page.waitForTimeout(400); await page.click('#mgo'); await page.waitForFunction(() => /6[0-3]/.test(document.querySelector('#pass .many').textContent)).catch(() => ok(false, `${name} 满 50 人没有显示人数`));
    await page.click('#pass .got'); ok(await S(() => LEARNED.has(3) && LEARNED.among(ORDER) === 1 && document.querySelector('#pass .got').getAttribute('aria-pressed') === 'true' && !document.getElementById('pass').hidden), `${name} 点了没有打上卡，或直接跳走了`);
    await page.waitForFunction(() => { const m = JSON.parse(localStorage.getItem('mindski-learned')); return m.sent === m.seq; }); await page.click('#pass .own'); await page.waitForFunction(() => document.getElementById('pass').hidden);
    await S(() => document.getElementById('home').click()); await page.waitForTimeout(300); ok(await S(() => document.querySelectorAll('.cell.on').length === 1 && document.querySelectorAll('#tracks .lit').length === (!PHONE.matches && innerWidth <= 1180 ? 0 : 1) && document.querySelector('#mine b').textContent === '1'), `${name} 路线图没有亮起来`);
    ok(await S(() => [...document.querySelectorAll('.cell')].every(c => { const g = c.querySelector('.got').getBoundingClientRect(), s = document.createRange(); s.selectNodeContents(c.querySelector('small')); const t = s.getBoundingClientRect(), m = document.getElementById('map'); return g.height >= 40 && g.right <= innerWidth && (g.left >= t.right || g.top + 8 >= t.bottom) && m.scrollWidth <= m.clientWidth; })), `${name} 路线图上的“练会了”压到字或超出屏幕`);
    await page.click('[data-got="5"]'); await page.click('[data-got="3"]'); ok(await S(() => !document.getElementById('map').hidden && LEARNED.has(5) && !LEARNED.has(3)), `${name} 路线图上打卡或取消不对`); await page.waitForFunction(() => { const m = JSON.parse(localStorage.getItem('mindski-learned')); return m.sent === m.seq; });
    if (k === 0) { await page.route('**/api/learned', r => r.abort()); await page.click('[data-got="0"]'); await page.waitForTimeout(1500); await page.unroute('**/api/learned'); await open(); ok(await S(() => LEARNED.has(0) && LEARNED.has(5)), '重新打开后打卡不见了'); await page.waitForFunction(() => { const m = JSON.parse(localStorage.getItem('mindski-learned')); return m.sent === m.seq; }, null, { timeout: 15000 }).catch(() => ok(false, '没发出去的没有补上')); }
    if (k === 2) { const n = data.size; await S(() => localStorage.setItem('mindski-me', '1')); await open(); await S(() => { document.getElementById('home').click(); document.querySelector('[data-got="1"]').click(); }); await page.waitForTimeout(1500); ok(![...data.keys()].some(k => +k.split('.')[2] === 34), '自己的设备不该算进去'); }
  } catch (e) { ok(false, `${name} ${e.message.split('\n')[0]} ${e.stack.match(/learned\.mjs:\d+:\d+/)?.[0]}`); } await cx.close();
}));
data.delete('total'); { const d = await (await call('GET')).json(); ok(d.people === 64 && d.counts[5] === 4 && d.counts[3] === 60 && d.counts[0] === 1, '四个人点完，总数不对 ' + JSON.stringify(d)); }
{ const page = await browser.newPage(); await page.goto(base + '/inbox/'); await page.waitForFunction(() => /64 人。卡宾大弯 60，直滑降 4/.test(document.getElementById('learned').textContent), null, { timeout: 8000 }).catch(() => ok(false, '反馈列表上面的人数不对')); }
await browser.close(); server.close(); if (errors.length) { console.error(errors.join('\n')); process.exit(1); } console.log('“练会了”检查通过');
