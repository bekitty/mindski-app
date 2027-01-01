// 脚本取不到时会不会自己重试：前两次取不到，第三次要能打开；一直取不到，要出现按钮
import { chromium } from 'playwright-core';
import http from 'http';
import fs from 'fs';
import path from 'path';

const D = path.resolve('dist'), T = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2' }, errors = [];
let bad = 0, kind = /./, asked = [];
const server = http.createServer((q, r) => {
  const u = q.url.split('?')[0], f = path.join(D, path.extname(u) ? u : u + '/index.html'); if (!path.extname(u)) asked.push(q.url);
  if (kind.test(u) && bad-- > 0 || !fs.existsSync(f)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': T[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' }); r.end(fs.readFileSync(f));
});
await new Promise(ok => server.listen(0, '127.0.0.1', ok));
const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
for (const [name, what, times, opens] of [['脚本取不到两次', /\/a\/site\./, 2, true], ['人体模型取不到一次', /\/a\/body\./, 2, true], ['3D 库取不到一次', /\/a\/three/, 1, true], ['一直取不到', /\/a\/site\./, 99, false]]) {
  bad = times; kind = what; asked = [];
  const page = await (await browser.newContext({ viewport: { width: 393, height: 590 }, locale: 'zh-CN' })).newPage();
  await page.addInitScript(() => { for (const G of [WebGL2RenderingContext, WebGLRenderingContext]) for (const k of Object.getOwnPropertyNames(G.prototype)) if (/^draw(Arrays|Elements)/.test(k)) G.prototype[k] = () => { }; });
  await page.goto(`http://127.0.0.1:${server.address().port}/carving/start#x`);
  await page.waitForFunction(() => window.__app && document.getElementById('load').hidden || document.querySelector('#wait button'), null, { timeout: 40000 }).catch(() => { });
  const got = await page.evaluate(() => ({ open: !!window.__app && document.getElementById('load').hidden, button: !!document.querySelector('#wait button'), tries: __boot.tries, why: __boot.why, url: location.pathname + location.search }));
  if (got.open !== opens || got.button === opens || !got.tries || !got.why || got.url !== '/carving/start') errors.push(`${name}：${JSON.stringify(got)}，打开过 ${asked}`);
  if (!opens) { bad = 0; await page.click('#wait button'); await page.waitForFunction(() => window.__app && document.getElementById('load').hidden, null, { timeout: 40000 }).catch(() => errors.push('点重新加载后没有打开')); }
  console.log(name, JSON.stringify(got)); await page.context().close();
}
await browser.close(); server.close();
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
console.log('重试检查通过');
