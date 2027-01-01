// 打开测试页走一遍：手机中文、手机英文、电脑中文。答完八题要出结果图，链接要能带出朋友的结果，再从结果进到 3D 里的同一个错误
import { chromium } from 'playwright-core'; import http from 'http'; import fs from 'fs'; import path from 'path';
const D = path.resolve('dist'), SHOTS = process.env.SHOTS, T = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.jpg': 'image/jpeg', '.png': 'image/png' };
const server = http.createServer((q, r) => { const u = q.url.split('?')[0], f = path.join(D, path.extname(u) ? u : u + '/index.html'); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': T[path.extname(f)] || 'application/octet-stream' }); r.end(fs.readFileSync(f)); });
await new Promise(ok => server.listen(0, '127.0.0.1', ok)); const base = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const errors = [];
await Promise.all([['手机中文', 393, 590, 'zh-CN', true], ['小手机英文', 360, 560, 'en-US', true], ['电脑中文', 1280, 800, 'zh-CN', false]].map(async ([name, width, height, locale, mobile]) => {
  const fail = m => errors.push(`测试页 ${name}：${m}`), cx = await browser.newContext({ viewport: { width, height }, locale, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: SHOTS ? 2 : 1 }), page = await cx.newPage();
  page.on('request', r => { if (!r.url().startsWith(base) && !/^(data|blob):/.test(r.url())) fail(`请求了外部地址 ${r.url()}`); }); page.on('response', r => { if (r.status() >= 400) fail(`${r.status()} ${r.url()}`); }); page.on('pageerror', e => fail(`脚本报错 ${e.message}`));
  const shot = async n => { if (SHOTS) { await page.waitForTimeout(700); await page.screenshot({ path: path.join(SHOTS, `quiz-${width}-${n}.png`) }); } };
  const wide = async n => { if (await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)) fail(`${n}横向超出`); };
  try {
    await page.goto(base + '/test/'); await page.evaluate(() => document.fonts.ready); await wide('开头'); await shot('0');
    const low = await page.locator('#start').boundingBox(); if (low.y + low.height > height) fail('开始按钮在屏幕外');
    await page.click('#start');
    await page.evaluate(() => { document.querySelector('#opts button').click(); document.getElementById('back').click(); }); await page.waitForTimeout(400);
    if (await page.isHidden('#intro')) fail('选完马上点上一题，又跳回了下一题'); await page.click('#start');
    for (let i = 0; i < 8; i++) {
      await page.waitForFunction(n => document.getElementById('num').textContent.startsWith(n + ' '), i + 1); await wide(`第 ${i + 1} 题`);
      const b = await page.locator('#opts button').last().boundingBox(); if (b.y + b.height > height) fail(`第 ${i + 1} 题要滚动才能看全`); if (i === 2 || i === 6) await shot('q' + i);
      if (i === 4) { await page.click('#back'); await page.waitForFunction(() => document.getElementById('num').textContent.startsWith('4 ')); await page.click('#opts button >> nth=0'); await page.waitForFunction(() => document.getElementById('num').textContent.startsWith('5 ')); }
      await page.click(`#opts button >> nth=${[1, 0, 1, 0, 1, 0, 1, 0][i]}`);
    }
    await page.waitForFunction(() => document.getElementById('card').naturalWidth === 1080); await wide('结果'); await shot('end');
    if (!page.url().endsWith('?t=aframe')) fail(`结果不对：${page.url()}`);
    if (await page.evaluate(() => document.getElementById('card').naturalHeight) !== 1640) fail('结果图尺寸不对');
    await page.click('.pick [data-k=sq]'); await page.waitForFunction(() => document.getElementById('card').naturalHeight === 1440);
    const url = page.url(), see = await page.getAttribute('#see', 'href'); await page.goto(url); if (await page.isHidden('#from')) fail('从朋友的链接进来，没有显示朋友的结果'); await shot('friend');
    if (name !== '小手机英文') {
      await page.goto(new URL(see, base + '/test/').href); await page.waitForFunction(() => window.__app?.S.lv === 2 && LEVELS[2].c[__app.S.ch].faults?.[__app.S.fi].k === 'aframe', null, { timeout: 60000 }).catch(() => fail('没有打开 3D 里的同一个错误')); await shot('3d');
    }
    // 复制和保存都要看得见结果；复制不了就弹出链接，存不了就弹出大图
    const seen = async (sel, m) => { if (!await page.evaluate(s => { const e = document.querySelector(s), r = e.getBoundingClientRect(), x = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return r.width > 40 && r.height > 20 && (x === e || e.contains(x)); }, sel)) fail(m); };
    await page.goto(base + '/test/'); await page.evaluate(() => { document.execCommand = () => true; __quiz.result('back'); }); await page.waitForFunction(() => document.getElementById('card').naturalWidth); await page.click('#copy'); if (!/已复制|Copied/.test(await page.textContent('#copy'))) fail('复制后按钮上没有提示'); await seen('#copy', '复制按钮被挡住');
    await page.evaluate(() => { document.execCommand = () => false; Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: () => new Promise(() => { }) } }); }); await page.click('#copy'); await page.waitForSelector('#url', { state: 'visible', timeout: 3000 }); if (!(await page.textContent('#url')).endsWith('?t=back')) fail('复制失败时没有给出链接'); await seen('#url', '链接被挡住'); await shot('copyfail'); await page.click('#close');
    if (mobile) { await page.evaluate(() => { navigator.canShare = () => true; navigator.share = () => Promise.reject(new DOMException('', 'NotAllowedError')); }); await page.click('#save'); await page.waitForSelector('#big', { state: 'visible', timeout: 3000 }); await seen('#big', '大图被挡住'); await shot('savefail'); const c = await page.locator('#close').boundingBox(); if (c.y + c.height > height) fail('大图的关闭按钮在屏幕外'); await page.click('#close'); }
    // 高手：每题都选会滑的答案
    await page.goto(base + '/test/'); await page.click('#start');
    for (let i = 0; i < 8; i++) { await page.waitForFunction(n => document.getElementById('num').textContent.startsWith(n + ' '), i + 1); await page.click(`#opts button >> nth=${await page.evaluate(n => QUIZ[n].a.findIndex(a => a[1].good), i)}`); }
    await page.waitForFunction(() => document.getElementById('card').naturalWidth === 1080); if (!page.url().endsWith('?t=legend') || await page.getAttribute('#see', 'href') !== (locale === 'en-US' ? '/en' : '') + '/moguls') fail(`高手的结果不对：${page.url()}`); await wide('高手结果'); await shot('legend');
  } catch (e) { fail(e.message.split('\n')[0]); }
  await cx.close();
}));
// 首页在各种窗口里，字和按钮都不能压到人。横屏的图里，人从宽度的 38% 处开始
await Promise.all([[393, 590], [360, 560], [820, 1180], [800, 790], [901, 657], [1024, 768], [1440, 900], [844, 390], [2560, 1080]].flatMap(v => ['zh-CN', 'en-US'].map(async locale => {
  const page = await browser.newPage({ viewport: { width: v[0], height: v[1] }, locale }); await page.goto(base + '/test/?t=torpedo'); await page.evaluate(() => document.fonts.ready); await page.evaluate(() => document.getAnimations().forEach(a => a.finish())); // 入场动画会让字往下偏一点，走完再量
  const hit = await page.evaluate(() => { const r = e => { const g = document.createRange(); g.selectNodeContents(e); return g.getBoundingClientRect(); }, img = document.getElementById('hero').getBoundingClientRect(), side = innerWidth / innerHeight >= 1.25, go = document.getElementById('start').getBoundingClientRect(), say = ['from', 'title', 'sub'].map(i => r(document.getElementById(i))); return go.bottom > innerHeight + 1 ? '按钮在屏幕外' : side ? [...say, go].some(b => b.right > img.left + img.width * .38) && '字压到人' : (say[2].bottom > img.top + 1 || go.top < img.bottom - 1) && '字压到图'; });
  if (hit) errors.push(`测试页首页 ${v.join('×')} ${locale}：${hit}`); await page.close();
})));
await browser.close(); server.close();
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
console.log('测试页检查通过');
