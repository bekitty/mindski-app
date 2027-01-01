// 老浏览器只有 WebGL1：雪面、蘑菇、粉雪都要画得出来，着色器不能报错（没有雪痕是正常的）
import { chromium } from 'playwright-core'; import http from 'http'; import fs from 'fs'; import path from 'path';
const D = path.resolve('dist'), T = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json' }, errors = [];
const server = http.createServer((q, r) => { const u = q.url.split('?')[0], f = path.join(D, u.endsWith('/') ? u + 'index.html' : u); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': T[path.extname(f)] || 'application/octet-stream' }); r.end(fs.readFileSync(f)); });
await new Promise(go => server.listen(0, '127.0.0.1', go));
const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 700, height: 500 } });
page.on('pageerror', e => errors.push(e.message)); page.on('console', m => { if (/Shader Error|WebGLProgram/.test(m.text())) errors.push(m.text().slice(0, 600)); });
await page.addInitScript(() => { window.__stop = 1; const get = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, ...a) { return t === 'webgl2' ? null : get.call(this, t, ...a); }; });
await page.goto(`http://127.0.0.1:${server.address().port}/#see=3`); await page.waitForFunction(() => window.__app && document.getElementById('load').hidden, null, { timeout: 90000 });
if (!await page.evaluate(() => document.getElementById('gl').getContext('webgl') instanceof WebGLRenderingContext)) errors.push('没有真的用上 WebGL1');
for (const l of [3, 11, 12]) await page.evaluate(l => { __app.go(l, 0); __app.settle(); __app.render(); }, l);
await browser.close(); server.close(); if (errors.length) { console.error('WebGL1：\n' + errors.join('\n')); process.exit(1); } console.log('WebGL1 检查通过');
