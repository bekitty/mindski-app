// 真正打开 dist/：手机中文、手机英文、电脑中文各一次。有报错、缺文件、外部请求或字体没加载就失败
import { chromium } from 'playwright-core';
import http from 'http';
import fs from 'fs';
import path from 'path';

const D = path.resolve('dist'), SHOTS = process.env.SHOTS;
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.jpg': 'image/jpeg', '.mp4': 'video/mp4' };
const server = http.createServer((q, r) => {
  if (q.url === '/api/learned') { r.writeHead(200, { 'content-type': 'application/json' }); return r.end('{"people":0,"counts":[]}'); }
  const u = q.url.split('?')[0], f = path.join(D, path.extname(u) ? u : u + '/index.html');
  if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' });
  r.end(fs.readFileSync(f));
});
await new Promise(ok => server.listen(0, '127.0.0.1', ok));
const base = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch({
  executablePath: process.env.CHROME || '/usr/bin/google-chrome',
  args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
});

const errors = [];
// 手机：用真实触摸检查双指不放大网页、常见错误能左右滑动、设置里能换语言
async function phone(page, context, fail, locale) {
  await page.evaluate(() => { window.__stop = 1; }); // 停掉 3D 重画，没有显卡的机器上触摸才跟得上
  const cdp = await context.newCDPSession(page);
  const touch = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y], id) => ({ x, y, id })) });
  // 第二根手指要后放下，浏览器才会当成双指缩放
  const spread = async y => { await touch('touchStart', [[150, y]]); await touch('touchStart', [[150, y], [240, y]]); for (let i = 1; i <= 8; i++) { await touch('touchMove', [[150 - i * 14, y], [240 + i * 14, y]]); await page.waitForTimeout(16); } await touch('touchEnd', []); await page.waitForTimeout(150); };
  const zoom = () => page.evaluate(() => visualViewport.scale), mid = async s => { const b = await page.locator(s).boundingBox(); return b.y + b.height / 2; };
  for (const [name, s] of [['标题', '#mtop'], ['文字', '#mtext'], ['时间轴', '#mrow'], ['主按钮', '#mnav']]) { await spread(await mid(s)); if (await zoom() > 1.01) { fail(`在${name}上双指张开，网页放大到 ${(await zoom()).toFixed(1)} 倍`); await cdp.send('Emulation.setPageScaleFactor', { pageScaleFactor: 1 }); } }
  const r0 = await page.evaluate(() => __app.eye.r); await spread(230);
  if (await zoom() > 1.01) fail('在画面上双指张开，网页跟着放大');
  if (await page.evaluate(() => __app.eye.r) >= r0) fail('在画面上双指张开，人物没有拉近');
  const at = () => page.evaluate(() => [__app.S.ch, __app.S.fi, document.querySelectorAll('.pane:not(.off)').length, document.querySelector('.chips .on')?.textContent, document.querySelector('.pane h2')?.textContent]);
  const swipe = async (dx, dy = 0) => { await page.waitForTimeout(450); const b = await page.locator('#mtext').boundingBox(), y = b.y + b.height - 30; await touch('touchStart', [[196, y]]); for (let i = 1; i <= 8; i++) await touch('touchMove', [[196 + dx * i / 8, y + dy * i / 8]]); await touch('touchEnd', []); await page.waitForFunction(() => !document.querySelector('.pane.off')); };
  await page.evaluate(() => __app.go(3, 5));
  const expect = async (what, ch, fi) => { const a = await at(); if (a[0] !== ch || a[1] !== fi || (ch === 5 && a[2] !== 1)) fail(`${what}：应到步骤 ${ch} 错误 ${fi}，实际 ${a}`); return a; };
  const a = await expect('打开常见错误', 5, 0); await swipe(-130); const b = await expect('左滑', 5, 1); if (a[3] === b[3] || a[4] === b[4]) fail('左滑后标签或文字没有变');
  await swipe(-15); await expect('只滑一点点', 5, 1); await swipe(130); await expect('右滑', 5, 0);
  const n = await page.evaluate(() => document.querySelectorAll('.chips button').length); for (let i = 1; i < n; i++) await swipe(-130); await expect('滑到最后一个', 5, n - 1);
  if (!await page.evaluate(() => document.querySelector('#mtext .fix')?.offsetHeight > 0)) fail('错误页里看不到怎么改');
  await swipe(-130); await expect('滑过最后一个', 6, 0); await swipe(-130); await expect('练习里左滑', 6, 1); await swipe(130); await swipe(130); await expect('从练习滑回来', 5, n - 1);
  // 编号：主按钮每点一次换一个编号，从 1 走到 7，中间只有“从哪开始”分小步；错误和练习直接去下一节
  await page.waitForTimeout(700); await page.evaluate(() => __app.go(2, 0)); const no = () => page.evaluate(() => document.querySelector('#mname span b').textContent), nos = [await no()];
  for (let i = 0; i < 9; i++) { await page.tap('#mgo'); nos.push(await no()); } if (nos.join() !== '1,2.1,2.2,2.3,2.4,3,4,5,6.1,7.1') fail(`点下一步的编号是 ${nos}`);
  await page.tap('#mback'); if (await no() !== '6.1') fail('从练习返回没有到常见错误'); await page.evaluate(() => __app.go(2, 2)); await page.tap('#mback'); if (await no() !== '2.4') fail('从第 3 节返回没有到 2.4');
  // 看完一个动作：金色按钮，点了停下来选。继续练去下一个练习；看下一个先亮出下一个动作，再点一下就进去
  await page.evaluate(() => __app.go(3, 6)); if (!await page.evaluate(() => mgo.classList.contains('up'))) fail('第 7 节的按钮没有变色'); await page.waitForTimeout(500); await page.tap('#mgo'); await page.waitForTimeout(700);
  if (!await page.evaluate(() => document.querySelectorAll('#pass button').length === 3 && __app.S.lv === 3 && !__app.S.play && [...document.querySelectorAll('#pass button')].every(b => { const r = b.getBoundingClientRect(); return r.height >= 44 && r.top >= 0 && r.bottom <= innerHeight; }))) fail('看完后没有停下来让人选，或按钮放不下');
  await page.tap('#pass .own'); await page.waitForFunction(() => document.getElementById('pass').hidden && __app.S.play); { const a = await page.evaluate(() => [__app.S.lv, __app.S.ch, __app.S.fi]); if (a.join() !== '3,6,1') fail(`继续练应到第二个练习，实际 ${a}`); } await page.waitForTimeout(400); await page.tap('#mgo'); await page.waitForTimeout(400); await page.tap('#pass .start');
  if (!await page.evaluate(() => !document.getElementById('pass').hidden && document.querySelector('#passname').textContent === LEVELS[8].name && __app.S.lv === 8 && !__app.S.play)) fail('没有出现进入下一个动作的切换');
  await page.keyboard.press('Shift+Tab'); if (await page.evaluate(() => !!document.activeElement.closest('#m'))) fail('切换时键盘还能点到下面的按钮');
  await page.waitForTimeout(1800); await page.tap('#pass .start'); await page.waitForFunction(() => document.getElementById('pass').hidden && __app.S.play, null, { timeout: 5000 }).catch(() => fail('切换点了没有收起'));
  if (await no() !== '1' || await page.evaluate(() => mgo.classList.contains('up'))) fail('新动作没有从第 1 节开始'); if (await page.evaluate(() => localStorage.getItem('mindski-done')) !== '[3]') fail('看完的动作没有记下来'); if (await page.evaluate(() => LEARNED.among(ORDER))) fail('只是看完，不该算练会了');
  await page.waitForTimeout(500); await page.tap('#mset'); const other = locale === 'zh-CN' ? 'en' : 'zh'; await page.tap(`.slang [data-v="${other}"]`);
  await page.waitForFunction(o => document.documentElement.lang.startsWith(o), other, { timeout: 5000 }).catch(() => { }); // 点按事件会晚一点到
  if (!(await page.evaluate(() => document.documentElement.lang)).startsWith(other) || await page.getAttribute(`.slang [data-v="${other}"]`, 'aria-pressed') !== 'true') fail('设置里换语言没有生效');
  await page.tap('.slang [data-v=""]'); await page.tap('#mgo');
  if (await page.evaluate(() => document.documentElement.lang) !== (locale === 'zh-CN' ? 'zh-CN' : 'en')) fail('跟随浏览器没有恢复');
}
// 网址跟着课程走，直接打开也到同一处；旧链接、后退键照样能用
async function address(page, fail, mobile, locale) {
  const at = () => page.evaluate(() => [location.pathname + location.hash, __app.S.lv, __app.S.ch, __app.S.fi]), want = async (what, v) => { if (locale !== 'zh-CN') v[0] = '/en' + v[0]; const g = await at(); if (g.join() !== v.join()) fail(`${what}：应为 ${v}，实际 ${g}`); };
  const open = async u => { await page.goto('about:blank'); await page.goto(base + u); await page.waitForFunction(() => window.__app && !location.hash.startsWith('#see') && document.title.includes('·'), null, { timeout: 90000 }); await page.evaluate(() => { __app.R3.render = () => { }; }); };
  await page.evaluate(() => __app.go(3, 1)); await want('翻到第 2 节', ['/carving/start', 3, 1, 0]);
  await page.evaluate(() => __app.go(10, 0)); await want('换到陡坡', ['/steeps', 10, 0, 0]);
  if (!mobile) { await page.goBack(); await page.waitForTimeout(200); await want('后退', ['/carving/start', 3, 1, 0]); await page.goForward(); await page.waitForTimeout(200); await want('前进', ['/steeps', 10, 0, 0]); }
  await open('/carving/mistakes/banking'); await want('直接打开错误', ['/carving/mistakes/banking', 3, 5, 3]);
  const t = locale === 'zh-CN' ? '内倾 · 卡宾大弯 · MindSki' : ' · Carved long turns · MindSki'; if (!(await page.title()).endsWith(t)) fail(`错误页的标题是“${await page.title()}”`);
  await page.evaluate(() => document.querySelector('.chips [data-v="0"]').click()); await want('换一个错误', ['/carving/mistakes/twisting', 3, 5, 0]);
  await open('/#see=2,aframe'); await want('旧链接', ['/parallel/mistakes/a-frame', 2, 5, 5]);
  if (!mobile) { await open('/#see=10'); await want('旧链接，只有阶段', ['/steeps', 10, 0, 0]); await open('/steeps/advanced/'); await want('陡坡第三档', ['/steeps/advanced', 10, 0, 2]); await open('/moguls/drills/dolphin-turns'); await want('练习', ['/moguls/drills/dolphin-turns', 11, 6, 3]); }
  await page.goto('about:blank'); await page.goto(base + '/#feedback'); await page.waitForFunction(() => document.querySelector('dialog')?.open, null, { timeout: 30000 }).catch(() => fail('/#feedback 没有打开反馈框'));
}
// 从多层的课程网址打开，再进入下一个动作：图片地址从根目录算起，而且真的显示出来
async function deep(page, fail, mobile) {
  await page.goto(base + '/carving/drills/touch-the-outside-boot'); await page.waitForFunction(() => window.__app, null, { timeout: 90000 }); await page.evaluate(() => { __app.R3.render = () => { }; });
  await page.waitForFunction(() => document.getElementById('load').hidden && __app.S.lv === 3 && __app.S.ch === 6, null, { timeout: 90000 }); await page.waitForTimeout(500); await page.evaluate(() => { mgo.click(); document.querySelector('#pass .start').click(); });
  const pics = () => page.evaluate(() => [...document.querySelectorAll('#pass img')].map(i => [i.getAttribute('src').split('?')[0], i.naturalWidth > 0])); await page.waitForFunction(() => [...document.querySelectorAll('#pass img')].every(i => i.complete), null, { timeout: 8000 }).catch(() => { });
  const got = JSON.stringify(await pics()); if (got !== '[["/stage/3.webp",true],["/stage/8.webp",true]]') fail(`多层网址下切换页的图片不对：${got}`);
  if (!mobile) { await page.goBack(); await page.waitForTimeout(800); if (await page.evaluate(() => !document.getElementById('pass').hidden || __app.S.lv !== 3)) fail('切换时按后退，切换页没有关掉'); }
}

for (const [name, width, height, locale, mobile, title] of [
  ['手机中文', 393, 590, 'zh-CN', true, 'MindSki 滑雪：意在板先，板随心动'],
  ['手机英文', 393, 590, 'en-US', true, 'MindSki: Ski it in your mind first'],
  ['电脑中文', 1280, 800, 'zh-CN', false, 'MindSki 滑雪：意在板先，板随心动'],
]) {
  const fail = m => errors.push(`${name}：${m}`);
  const context = await browser.newContext({ viewport: { width, height }, locale, isMobile: mobile, hasTouch: mobile });
  const page = await context.newPage();
  page.on('request', r => { if (!r.url().startsWith(base) && !/^(data|blob):/.test(r.url())) fail(`请求了外部地址 ${r.url()}`); });
  page.on('response', r => { if (r.status() >= 400) fail(`${r.status()} ${r.url()}`); });
  page.on('pageerror', e => fail(`脚本报错 ${e.message}`));
  // 电脑画面大，没有显卡的机器光是画就要一分多钟。真正的绘制由两个手机页面检查，电脑页面只查脚本、布局和播放
  if (!mobile && !SHOTS) await page.addInitScript(() => { for (const G of [WebGL2RenderingContext, WebGLRenderingContext]) for (const k of Object.getOwnPropertyNames(G.prototype)) if (/^draw(Arrays|Elements)/.test(k)) G.prototype[k] = () => { }; });
  try {
    await page.goto(base + '/');
    if (!SHOTS) { await page.waitForFunction(() => window.__app, null, { timeout: 90000 }); await page.evaluate(() => { const r = __app.R3, f = r.render; let n = 0; r.render = (...a) => { if (n++ < 2) f.apply(r, a); }; window.__real = f; }); } // 头两帧真画，之后不画 3D：没有显卡的机器画一帧要几秒，加载画面收不完
    await page.waitForFunction(() => window.__app && document.getElementById('load').hidden, null, { timeout: 90000 });
    await page.evaluate(() => document.fonts.ready);
    if (await page.title() !== title) fail(`标题是“${await page.title()}”，应为“${title}”`);
    const fonts = await page.evaluate(() => [...document.fonts].filter(f => f.status === 'error').map(f => f.family));
    if (fonts.length) fail(`字体没加载：${fonts}`);
    const wide = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    if (wide > 0) fail(`页面横向超出 ${wide} 像素`);
    if (!await page.evaluate(() => !document.getElementById('map').hidden && PAGES.home(location.pathname))) fail('第一次打开首页，没有先看到路线图'); await page.click('.nd[data-l="3"]'); // 细节在 tests/home.mjs
    if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `${width}-${locale}.png`), timeout: 90000 });
    if (!mobile) { // 分步：从第一步的起点开始，每步放完自己停住，最后一页连着循环
      const S = f => page.evaluate(f), stop = () => page.waitForFunction(() => !__app.S.play, null, { timeout: 60000 }); await S(() => { __app.R3.render = () => { }; __app.go(2, 1); });
      for (let i = 0; i < 3; i++) { await stop(); const q = await S(() => [__app.S.pg, __app.S.phase / Math.PI % 2]), want = [.157, .304, .5][i]; if (q[0] !== i || Math.abs(q[1] - want) > .01) fail(`第 ${i + 1} 步停在 ${q}，应为 ${want}`); await page.click('#mgo'); }
      await page.waitForTimeout(500); if (!await S(() => __app.S.pg === 3 && __app.S.play && !__app.S.seg)) fail('最后一页没有连起来播放');
    }
    if (!mobile) { // 阶段面板、设置面板、方向键、窗口变窄再变宽
      const S = f => page.evaluate(f), want = async (what, f, v) => { const g = await S(f); if (JSON.stringify(g) !== JSON.stringify(v)) fail(`${what}：应为 ${JSON.stringify(v)}，实际 ${JSON.stringify(g)}`); };
      await S(() => { __app.R3.render = () => { }; }); // 不画 3D，没有显卡的机器上点按才跟得上
      await page.click('#mname'); await page.click('#pop [data-a=stage][data-v="2"]'); await want('从面板选阶段', () => [__app.S.lv, __app.S.ch, document.getElementById('pop').offsetHeight], [2, 0, 0]);
      await page.keyboard.press('ArrowRight'); await want('右方向键', () => [__app.S.ch, __app.S.pg], [1, 0]); await page.keyboard.press('ArrowLeft'); await want('左方向键', () => __app.S.ch, 0);
      await page.click('#mlay [data-v=bone]'); await want('切到骨骼', () => [__app.S.layers.bone, document.querySelector('#mlay [data-v=bone]').getAttribute('aria-pressed')], [1, 'true']);
      await page.click('#mseg button:nth-child(6)'); await page.click('.chips button:nth-child(3)'); await want('选第三个错误', () => [__app.S.ch, __app.S.fi], [5, 2]); await want('选第三个错误，编号跟着变', () => document.querySelector('#mtext .sn').textContent.replace(/\s/g, '').replace('常见错误', '|'), '6.3|3/7');
      const hover = async (what, sel) => { await page.hover(sel); await page.waitForTimeout(700); await page.waitForFunction(q => !document.querySelector(q).getAnimations().length && document.body.classList.contains('deep') === !!(__app.S.layers.mus || __app.S.layers.bone), sel, { timeout: 8000 }).catch(() => fail(`${what}：颜色一直没变完`)); const r = await page.evaluate(q => { const c = getComputedStyle(document.querySelector(q)), L = x => x.match(/[\d.]+/g).slice(0, 3).map(v => (v /= 255) <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4).reduce((t, v, i) => t + v * [.2126, .7152, .0722][i], 0), a = L(c.color), b = L(c.backgroundColor); return (Math.max(a, b) + .05) / (Math.min(a, b) + .05); }, sel); if (r < 4.5) fail(`${what}：鼠标移上去文字看不清，对比度 ${r.toFixed(1)}`); };
      await hover('浅色画面主按钮', '#mgo'); await page.click('#mlay [data-v=bone]'); await hover('深色画面主按钮', '#mgo');
      await page.click('#mname'); await hover('当前阶段', '#pop .on'); await page.keyboard.press('Escape'); await page.click('#mset'); await hover('当前设置', '#pop .c-view [aria-pressed=true]'); await page.keyboard.press('Escape');
      await page.click('#mset'); await page.click('#pop [data-a=mode][data-v=bad]'); await want('只看错误', () => __app.S.mode, 'bad'); await page.mouse.click(300, 400); await want('点空白处收起面板', () => document.getElementById('pop').offsetHeight, 0);
      for (const [k, how, act] of [['#mname', '点', () => page.click('#mgo span')], ['#mname', '键盘按', () => page.press('#mgo', 'Enter')], ['#mset', '点', () => page.click('#mgo span')], ['#mset', '键盘按', () => page.press('#mgo', 'Enter')]]) { await S(() => __app.go(2, 2)); await page.click(k); await act(); await want(`${k} 面板开着时${how}主按钮`, () => [__app.S.ch, document.getElementById('pop').offsetHeight, document.getElementById('map').hidden], [3, 0, true]); }
      await S(() => __app.go(3, 6)); await hover('金色按钮', '#mgo'); await want('最后一节的按钮是金色', () => getComputedStyle(mgo).backgroundColor, 'rgb(255, 216, 119)'); await page.click('#mgo'); await want('电脑上停下来选', () => [document.querySelectorAll('#pass button').length, __app.S.lv], [3, 3]); await page.keyboard.press('Escape'); await page.waitForFunction(() => document.getElementById('pass').hidden); await want('按 Esc 回到练习', () => [__app.S.lv, __app.S.ch], [3, 6]); await page.click('#mgo'); await page.click('#pass .start'); await want('电脑上出现切换', () => [document.getElementById('pass').offsetWidth, document.getElementById('pass').offsetHeight, __app.S.lv], [1280, 800, 8]);
      await page.keyboard.press('ArrowRight'); await want('切换时方向键不翻页', () => __app.S.ch, 0); await page.keyboard.press('Escape'); await page.waitForFunction(() => document.getElementById('pass').hidden && document.activeElement.id === 'mgo', null, { timeout: 8000 }).catch(() => fail('电脑上切换没有收起'));
      await S(() => __app.go(4, 6)); await page.waitForTimeout(400); await page.click('#mgo'); await page.click('#pass .start'); await page.waitForTimeout(500); await want('第二次切换仍有深色底', () => getComputedStyle(document.getElementById('pass')).backgroundColor, 'rgb(10, 18, 34)'); await page.keyboard.press('Escape'); await page.waitForFunction(() => document.getElementById('pass').hidden, null, { timeout: 8000 }).catch(() => fail('第二次切换没有收起'));
      await page.setViewportSize({ width: 393, height: 700 }); await page.waitForTimeout(300); await want('变窄换成手机布局', () => [document.body.classList.contains('desk'), document.getElementById('mrow').parentNode.id], [false, 'card']);
      if (!SHOTS) { // 拉动窗口：每次变宽窄，当帧就要有画面，人物停住；停下后接着滑
        await page.setViewportSize({ width: 900, height: 600 }); await page.waitForTimeout(400); await S(() => { __app.go(3, 0); window.__off = __app.R3.render; __app.R3.render = __real; window.__seen = []; const c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true }); c.width = c.height = 8; new ResizeObserver(() => { x.clearRect(0, 0, 8, 8); x.drawImage(document.getElementById('gl'), 0, 0, 8, 8); const d = x.getImageData(0, 0, 8, 8).data; let n = 0; for (let i = 3; i < 256; i += 4) n += d[i] > 200; __seen.push([n, __app.S.phase]); }).observe(document.getElementById('gl')); });
        for (const w of [880, 860, 840]) { await page.setViewportSize({ width: w, height: 600 }); await page.waitForTimeout(80); }
        const seen = (await S(() => __seen)).slice(1), at = seen.at(-1)?.[1]; await S(() => { __app.R3.render = __off; }); if (!seen.length || seen.some(x => x[0] < 60)) fail(`拉动窗口时画面空白：${JSON.stringify(seen)}`); await page.waitForTimeout(1200); if (await S(() => __app.S.phase) === at) fail('拉动窗口后动作没有接着放');
      }
      for (const w of [820, 1000, 1160, 1200, 1279, 1280, 1319, 1320, 1376, 1500, 1600]) { // 每一课的课程名、七步、右边的按钮之间都要留空
        await page.setViewportSize({ width: w, height: 750 }); const bad = await page.evaluate(() => { const box = e => e.getBoundingClientRect(), $ = i => document.getElementById(i), out = [], was = __app.S.lv; for (let l = 0; l < 13; l++) { __app.go(l, 0); __app.render(); const n = box($('mname')), b = [...$('mseg').children], right = Math.min(...['fbo', 'mshare', 'mset'].map($).filter(e => e && e.offsetWidth).map(e => box(e).left)), gap = Math.min(box(b[0]).left - n.right, right - box(b.at(-1)).right); if (!(gap >= 10) || b.some(e => e.scrollWidth > e.clientWidth + 1)) out.push([l, Math.round(gap)]); } __app.go(was, 0); __app.render(); return out; });
        if (bad.length) fail(`${w} 宽：顶上的字挤在一起 ${JSON.stringify(bad)}`);
      }
      for (const l of ['zh-CN', 'en']) for (const w of [840, 1000, 1150, 1170, 1300, 1376, 1490, 1510, 1700]) { // 任何宽度下，顶上七步都要看得到字或横条
        await page.setViewportSize({ width: w, height: 895 }); const n = await page.evaluate(l => { const d = document.documentElement, was = d.lang; d.lang = l; const n = [...document.querySelectorAll('#mseg button')].filter(b => { const c = getComputedStyle(b, '::after'); return b.querySelector('em').offsetWidth > 0 || c.display !== 'none' && parseFloat(c.width) > 10; }).length; d.lang = was; return n; }, l); if (n !== 7) fail(`${l} ${w} 宽：顶上七步只看得到 ${n} 个`);
      }
      await page.setViewportSize({ width: 1080, height: 1759 }); await page.evaluate(() => __app.go(3, 4)); await page.waitForTimeout(500); // 竖着的显示器
      await want('竖屏：文字不压到人物区，标题不拆开词', () => { const c = document.getElementById('card').getBoundingClientRect(), f = parseFloat(getComputedStyle(document.getElementById('app')).getPropertyValue('--floor')), h = document.querySelector('#mtext h2'); return [document.body.classList.contains('desk'), c.top >= innerHeight - f, getComputedStyle(h).wordBreak]; }, [true, true, 'keep-all']);
      await page.setViewportSize({ width: 900, height: 655 }); await page.waitForTimeout(300); await want('变宽换回电脑布局', () => [document.body.classList.contains('desk'), document.getElementById('mrow').parentNode.id], [true, 'm']);
      for (const [l, c] of [[3, 0], [3, 2], [3, 5], [3, 6]]) { await page.evaluate(([l, c]) => __app.go(l, c), [l, c]); await page.waitForTimeout(500); await want(`小窗口 ${l}.${c} 文字放得下`, () => { const t = document.getElementById('mtext'); return t.scrollHeight <= t.clientHeight + 1; }, true); }
    }
    if (mobile) await phone(page, context, fail, locale);
    await address(page, fail, mobile, locale);
    await deep(page, fail, mobile);
    await page.evaluate(() => { __app.go(4, 0); if (!document.getElementById('map').hidden) document.getElementById('close').click(); }); await page.click('#mname'); // 手机和电脑一样：点课程名，第一行就是路线图，而且不用滚动
    if (!await page.evaluate(() => { const b = document.querySelector('.tomap'), box = b.parentNode, r = b.getBoundingClientRect(); return b === box.firstElementChild && r.height >= 44 && r.top >= 0 && r.bottom <= innerHeight && box.scrollHeight <= box.clientHeight + 1; })) fail('点课程名后第一行不是路线图，或面板放不下');
    await page.hover('.tomap'); await page.waitForTimeout(700); // 窄窗口用的是手机布局，但一样有鼠标
    { const bad = await page.evaluate(() => { const L = x => x.match(/[\d.]+/g).slice(0, 3).map(v => (v /= 255) <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4).reduce((t, v, i) => t + v * [.2126, .7152, .0722][i], 0), t = document.querySelector('.tomap'), b = L(getComputedStyle(t).backgroundColor); return [...t.querySelectorAll('b,small,svg')].filter(e => { const a = L(getComputedStyle(e).color); return (Math.max(a, b) + .05) / (Math.min(a, b) + .05) < 4.5; }).length; }); if (bad) fail('路线图按钮：鼠标移上去文字看不清'); }
    await page.click('.tomap');
    if (await page.evaluate(() => document.getElementById('map').hidden)) fail('路线图打不开');
    // 看到一半进路线图再回来：点返回、点刚才那一格、按 Esc，都回到原来那一步，层和视角也不变；点别的动作才从头开始
    for (const [lv, ch, fi] of [[10, 5, 2], [3, 1, 0], [12, 6, 1]]) for (const how of ['#close', '.nd[aria-current]', 'Escape']) {
      await page.evaluate(([lv, ch, fi]) => { document.getElementById('map').hidden || document.getElementById('close').click(); __app.go(lv, ch); if (fi) document.querySelector(`#mtext .chips [data-v="${fi}"]`).click(); }, [lv, ch, fi]);
      const now = () => page.evaluate(() => { const S = __app.S; return JSON.stringify([S.lv, S.ch, S.fi, S.pg, S.view, S.play, S.layers, location.pathname]); }), was = await now(); await page.evaluate(() => document.getElementById('home').click());
      const said = await page.evaluate(() => [document.querySelectorAll('.here').length, document.querySelector('.nd[aria-current] .here')?.textContent, document.getElementById('close').scrollWidth <= document.getElementById('close').clientWidth + 1 && (!document.querySelector('#map h2').offsetWidth || document.querySelector('#map h2').getBoundingClientRect().left - document.getElementById('close').getBoundingClientRect().right >= 8) && document.querySelector('#map h2').offsetHeight < 60]);
      if (await page.evaluate(() => { const r = document.createRange(), g = document.querySelector('.nd[aria-current]').nextElementSibling.getBoundingClientRect(); r.selectNodeContents(document.querySelector('.here')); return [...r.getClientRects()].some(t => t.right > g.left && t.left < g.right && t.bottom > g.top + 10 && t.top < g.bottom - 10); })) fail('刚才看到哪里和“练会了”压在一起');
      if (said[0] !== 1 || !said[1].includes(` ${ch + 1}`) || !said[2]) fail(`路线图上没写清刚才看到哪里 ${JSON.stringify(said)}`);
      if (how === 'Escape') await page.keyboard.press(how); else await page.click(how); const got = await now(); if (got !== was || await page.evaluate(() => !document.getElementById('map').hidden)) fail(`从路线图回来（${how}）不在原来的地方：${was} 变成 ${got}`);
    }
    await page.evaluate(() => { document.getElementById('home').click(); document.querySelector('[data-l="1"]').click(); }); if (await page.evaluate(() => __app.S.lv !== 1 || __app.S.ch !== 0)) fail('路线图上选别的动作没有从头开始');
  } catch (e) { fail(e.message.split('\n').slice(0, 4).join(' ')); }
  await context.close();
  console.log('已检查', name);
}
await browser.close();
server.close();
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
console.log('浏览器检查通过');
