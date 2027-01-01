// 统计从头走一遍：真正运行统计脚本和边缘函数，PostHog 用本地的假服务代替。查记了哪些事、真实网络地址有没有传过去、反馈内容有没有漏进去，以及统计服务断开时网站照常能用
import { chromium } from 'playwright-core'; import http from 'http'; import fs from 'fs'; import path from 'path'; import zlib from 'zlib';
const D = path.resolve('dist'), errors = [], ok = (c, m) => { if (!c) errors.push('统计：' + m); }, KEY = 'phc_test';
const api = await import('../edge-functions/api/m/[[default]].js'), real = globalThis.fetch; const runs = {}, runOf = ua => runs[/run-(\w+)/.exec(ua || '')?.[1]] || { events: [], asked: [], raw: '' }; // 几个页面同时跑，靠浏览器名字分清是谁的数据
globalThis.fetch = async (url, o) => {
  const u = new URL(url), run = runOf(o.headers.get('user-agent')); run.asked.push({ url: String(url), headers: Object.fromEntries(o.headers) }); if (run.down) throw Error('断开');
  if (u.host === 'us-assets.i.posthog.com') { const f = path.resolve('node_modules/posthog-js/dist', path.basename(u.pathname)); return u.pathname.startsWith('/static/') && fs.existsSync(f) ? new Response(fs.readFileSync(f), { headers: { 'content-type': 'text/javascript', 'cache-control': 'public, max-age=60' } }) : u.pathname.endsWith('.js') ? new Response('', { status: 404 }) : Response.json({ supportedCompression: ['gzip', 'gzip-js'], heatmaps: true, autocapture_opt_out: false, capturePerformance: { web_vitals: true } }); }
  if (u.pathname.startsWith('/flags')) return Response.json({ featureFlags: {}, supportedCompression: ['gzip', 'gzip-js'], heatmaps: true, autocapture_opt_out: false });
  let b = Buffer.from(o.body); if (b[0] === 0x1f) b = zlib.gunzipSync(b); let s = b.toString(); if (s.startsWith('data=')) s = decodeURIComponent(s.slice(5)); if (!/^[[{]/.test(s)) s = Buffer.from(s, 'base64').toString(); run.raw += s; const d = JSON.parse(s); run.events.push(...(Array.isArray(d) ? d : d.batch || [d])); return Response.json({ status: 1 });
};
const call = (p, o = {}) => { const request = new Request('https://mindski.pro/api/m' + p, o); request.eo = { clientIp: '203.0.113.7' }; return api.onRequest({ request }); };
for (const p of ['/', '/api/projects', '/https://example.com', '/s/']) ok((await call(p)).status === 404, `不该转发 ${p}`);
ok((await call('/e/', { method: 'POST', body: '{}', headers: { 'sec-fetch-site': 'cross-site' } })).status === 403, '别的网站不该能用这个中转');

const T = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.jpg': 'image/jpeg', '.png': 'image/png', '.mp4': 'video/mp4' };
const server = http.createServer(async (q, r) => {
  const u = q.url.split('?')[0], f = path.join(D, path.extname(u) ? u : u + '/index.html'), body = []; for await (const c of q) body.push(c);
  if (u.startsWith('/api/m/')) { const a = await call(q.url.slice(6), { method: q.method, headers: Object.fromEntries(Object.entries(q.headers).filter(([h]) => !['host', 'connection', 'content-length', 'transfer-encoding'].includes(h))), body: body.length ? Buffer.concat(body) : undefined }); r.writeHead(a.status, Object.fromEntries(a.headers)); return r.end(Buffer.from(await a.arrayBuffer())); }
  if (u === '/api/feedback') { r.writeHead(200, { 'content-type': 'application/json' }); return r.end('{"ok":true}'); }
  if (u === '/body.json' && runOf(q.headers['user-agent']).slow) return; // 一直载入不完
  if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': T[path.extname(f)] || 'application/octet-stream' }); r.end(fs.readFileSync(f));
});
await new Promise(go => server.listen(0, '127.0.0.1', go)); const base = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-blink-features=AutomationControlled'] });
const UA = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36 run-'; // 默认的 HeadlessChrome 会被当成爬虫跳过
async function open(url, name, set = {}) {
  const run = runs[name] = { events: [], asked: [], raw: '', ...set }, named = n => run.events.filter(e => e.event === n);
  const cx = await browser.newContext({ viewport: { width: 393, height: 700 }, locale: 'en-US', userAgent: UA + name, isMobile: true, hasTouch: true }), page = await cx.newPage(); page.setDefaultTimeout(60000);
  page.on('pageerror', e => ok(false, `脚本报错 ${e.message}`)); page.on('request', r => { if (!r.url().startsWith(base) && !/^(data|blob):/.test(r.url())) ok(false, `请求了外部地址 ${r.url()}`); });
  await page.addInitScript(key => { window.__stats = { key }; for (const G of [WebGL2RenderingContext, WebGLRenderingContext]) for (const k of Object.getOwnPropertyNames(G.prototype)) if (/^draw(Arrays|Elements)/.test(k)) G.prototype[k] = () => { }; }, KEY);
  await page.goto(base + url); return { cx, page, run, named };
}
const hide = page => page.evaluate(() => { Object.defineProperty(document, 'hidden', { get: () => true, configurable: true }); Object.defineProperty(document, 'visibilityState', { get: () => 'hidden', configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });
const until = async (f, ms = 20000) => { for (let t = 0; t < ms && !f(); t += 100) await new Promise(go => setTimeout(go, 100)); return f(); };
const jobs = [
  async () => { // 课程页，网页是英文，记下来的仍是中文名
    const { cx, page, run, named } = await open('/', 'lesson'), { events, asked } = run; await page.waitForFunction(() => window.__app && document.getElementById('load').hidden); await page.waitForFunction(() => window.posthog?.__loaded);
    await page.waitForTimeout(3500); await page.tap('.nd[data-l="3"]'); await page.waitForTimeout(2500); await page.evaluate(() => __app.go(2, 5)); await page.waitForTimeout(3500); await page.tap('#mgo'); await page.waitForTimeout(3500);
    await page.evaluate(() => { location.hash = 'feedback'; }); await page.waitForSelector('#fb[open]'); await page.tap('#fb [data-kind=wrong]'); await page.fill('#fb textarea', 'SECRET-TEXT'); await page.fill('#fb input', 'SECRET-CONTACT'); await page.tap('#fb form .send'); await page.waitForSelector('#fb .end:not([hidden])');
    await hide(page); await until(() => named('lesson_time').length > 2 && named('feedback_sent').length && run.raw.includes('$heatmap_data'));
    const seen = named('lesson_viewed').map(e => [e.properties.lesson, e.properties.part, e.properties.topic].join('/')); ok(seen.some(s => /^基础平行\/常见错误\/./.test(s)) && seen.some(s => /^基础平行\/上雪练习\/./.test(s)), `看过的课程不对：${seen}`);
    ok(seen[0] === '首页（路线图）/进阶路线图/' && seen[1] === '卡宾大弯/整体动作/', `首页没有和课程分开：${seen.slice(0, 2)}`); ok(new Set(named('$pageview').map(e => new URL(e.properties.$current_url).pathname)).size >= 3, '换到别的网址没有记下来'); ok(named('$pageview').length >= 1 && named('site_loaded')[0]?.properties.seconds > 0, '没有记到打开网页或加载时间'); ok(named('lesson_time').every(e => e.properties.seconds >= 1), '停留时间不对'); ok(named('feedback_sent')[0]?.properties.kind === 'wrong', '没有记到提交反馈'); ok(events.some(e => e.event === '$autocapture'), '没有记到点击'); ok(run.raw.includes('$heatmap_data'), '没有热力图数据');
    ok(!/SECRET/.test(run.raw), '反馈的内容或联系方式进了统计'); ok(new Set(events.map(e => e.properties.distinct_id)).size === 1, '同一个人被算成了几个'); ok(!asked.some(a => /recorder/.test(a.url)), '不该加载录屏'); ok(asked.every(a => a.headers['x-forwarded-for'] === '203.0.113.7' && !a.headers.cookie), '没有传真实网络地址，或带上了 cookie');
    if (process.env.SHOW) console.log(asked.map(a => a.url).join('\n')); if (process.env.SHOW) console.log(events.map(e => e.event + ' ' + (e.event === '$set' ? JSON.stringify(e) : '') + JSON.stringify([e.properties.lesson, e.properties.part, e.properties.topic, e.properties.seconds])).join('\n'));
    await cx.close();
  },
  async () => { const { cx, page, run, named } = await open('/', 'slow', { slow: true }); await page.waitForTimeout(1500); await hide(page); await until(() => named('left_while_loading').length); ok(named('$pageview').length === 1 && named('left_while_loading').length === 1, '画面没出来就走的人没有记到'); await cx.close(); },
  async () => { const { cx, page, run, named } = await open('/test/', 'quiz'); await page.waitForFunction(() => window.posthog?.__loaded); await page.tap('#start'); for (let i = 0; i < 8; i++) { await page.waitForFunction(n => document.getElementById('num').textContent.startsWith(n + ' '), i + 1); await page.tap('#opts button'); } await page.waitForSelector('#end:not([hidden])'); await page.waitForTimeout(300); await hide(page); await until(() => named('quiz_finished').length); ok(named('quiz_started').length === 1 && named('quiz_answered').length === 8 && /[\u4e00-\u9fff]/.test(named('quiz_finished')[0]?.properties.result), '小测试没有记全'); await cx.close(); },
  async () => { const { cx, page, run, named } = await open('/', 'brief'); await page.waitForFunction(() => window.posthog?.__loaded, null, { polling: 50 }); await page.waitForTimeout(600); await page.goto('about:blank'); await until(() => named('site_loaded').length, 4000); ok(named('$pageview').length === 1 && named('site_loaded').length === 1, '画面刚出来就走的人没有记到'); await cx.close(); },
  async () => { const { cx, page, run, named } = await open('/#me', 'me'); await page.waitForFunction(() => window.__app && document.getElementById('load').hidden); await page.goto(base + '/test/'); await page.waitForTimeout(3000); await hide(page); await page.waitForTimeout(500); ok(!run.events.length && !await page.evaluate(() => window.posthog), '标成自己的设备还在统计'); await cx.close(); },
  async () => { const { cx, page, run, named } = await open('/carving', 'down', { down: true }); await page.waitForFunction(() => window.__app && document.getElementById('load').hidden); await page.waitForTimeout(3000); await page.tap('#mgo'); ok(await page.evaluate(() => __app.S.ch === 1), '统计服务断开时，网站不能用'); await cx.close(); },
];
ok(!fs.readFileSync(path.join(D, 'inbox/index.html'), 'utf8').includes('stats'), '反馈列表页不该加载统计');
await Promise.all(jobs.map(j => j().catch(e => ok(false, e.message.split('\n')[0]))));
globalThis.fetch = real; await browser.close(); server.close();
if (errors.length) { console.error([...new Set(errors)].join('\n')); process.exit(1); }
console.log('统计检查通过');
