// 分享按钮：手机系统分享、取消、微信里的提示、电脑复制、复制不了时给出网址；中英文都查位置、不挤标题、分享的是正在看的那一页
import { chromium } from 'playwright-core'; import http from 'http'; import fs from 'fs'; import path from 'path';
const D = path.resolve('dist'), SHOTS = process.env.SHOTS, errors = [], ok = (c, m) => { if (!c) errors.push('分享：' + m); };
const T = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.jpg': 'image/jpeg', '.mp4': 'video/mp4' };
const server = http.createServer((q, r) => { const u = q.url.split('?')[0], f = path.join(D, path.extname(u) ? u : u + '/index.html'); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': T[path.extname(f)] || 'application/octet-stream' }); r.end(fs.readFileSync(f)); });
await new Promise(go => server.listen(0, '127.0.0.1', go)); const base = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const WX = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 MicroMessenger/8.0.50', at = '/carving/mistakes/banking', ZH_URL = 'https://mindski.pro' + at;
const cases = [['手机', 393, 590, 'zh-CN', true], ['小手机英文', 360, 560, 'en-US', true], ['微信', 393, 590, 'zh-CN', true, WX], ['微信英文', 360, 560, 'en-US', true, WX], ['电脑', 1440, 790, 'zh-CN', false], ['窄窗口英文', 900, 655, 'en-US', false], ['复制不了', 393, 590, 'zh-CN', true]];
const run = async ([name, width, height, locale, mobile, userAgent]) => {
  const cx = await browser.newContext({ viewport: { width, height }, locale, isMobile: mobile, hasTouch: mobile, userAgent, deviceScaleFactor: SHOTS ? 2 : 1 }), page = await cx.newPage(), en = locale === 'en-US', URL_ = en ? ZH_URL.replace('.pro/', '.pro/en/') : ZH_URL; page.setDefaultTimeout(60000); page.on('pageerror', e => ok(false, `${name} 脚本报错 ${e.message}`));
  const shot = async s => { if (SHOTS) { if (s === 'page') await page.evaluate(() => { __app.settle(); __app.render(); }); await page.waitForTimeout(900); if (s === 'page') { await page.evaluate(() => { __app.settle(); __app.render(); }); await page.waitForTimeout(300); } await page.screenshot({ path: path.join(SHOTS, `share-${cases.findIndex(c => c[0] === name)}-${s}.png`) }); } };
  try {
    await page.addInitScript(([broken, shots]) => {
      window.__got = []; window.__count = []; Object.defineProperty(window, 'track', { get: () => (n, p) => n === 'lesson_shared' && window.__count.push(p.how), set() { } });
      Object.defineProperty(navigator, 'clipboard', { value: { writeText: async s => { if (broken) throw 0; window.__copied = s; } } }); if (broken) document.execCommand = () => false;
      navigator.share = broken ? undefined : async d => { window.__got.push(d); if (window.__cancel) throw new DOMException('', 'AbortError'); };
      window.__stop = 1; if (!shots) { for (const G of [WebGL2RenderingContext, WebGLRenderingContext]) for (const k of Object.getOwnPropertyNames(G.prototype)) if (/^draw(Arrays|Elements)/.test(k)) G.prototype[k] = () => { }; }
    }, [name === '复制不了', !!SHOTS]);
    await page.goto(base + '/steeps'); await page.waitForFunction(() => window.__app && document.getElementById('load').hidden); await page.evaluate(() => __app.go(__app.S.lv, 0));
    await page.evaluate(p => { history.pushState(null, '', p); dispatchEvent(new PopStateEvent('popstate')); }, at); await page.waitForFunction(() => /MindSki/.test(document.title) && __app.S.ch === 5); await shot('page');
    const box = await page.evaluate(() => { const r = q => document.querySelector(q).getBoundingClientRect(), s = r('#mshare'), m = r('#mset'), n = r('#mname'); return { w: s.width, h: s.height, gap: m.left - s.right, name: s.left - n.right, right: innerWidth - m.right, over: document.documentElement.scrollWidth - innerWidth, label: mshare.getAttribute('aria-label') }; });
    ok(box.w >= 44 && box.h >= 44 && box.gap >= 0 && box.name >= 0 && box.right >= 8 && box.over <= 0, `${name} 按钮位置不对 ${JSON.stringify(box)}`); ok(box.label === (en ? 'Share' : '分享'), `${name} 按钮没有名字`);
    const tapShare = async () => { await page.click('#mshare'); if (mobile) await page.click('#shm .go'); }; await tapShare(); const get = () => page.evaluate(() => ({ got: __got, copied: window.__copied, count: __count, title: document.title }));
    if (userAgent) {
      await page.waitForFunction(() => document.querySelector('#shw[open] .too')?.textContent); const g = await get(); ok(g.copied === `${g.title} ${URL_}` && !g.got.length && g.count.join() === '微信', `${name} 复制的不对 ${JSON.stringify(g)}`); await shot('open');
      const r = await page.evaluate(() => { const a = document.querySelector('#shw svg').getBoundingClientRect(), t = document.querySelector('#shwt').getBoundingClientRect(); return [a.top, innerWidth - a.right, t.left]; }); ok(r[0] < 40 && r[1] < 60 && r[2] >= 14, `${name} 箭头没有指到右上角 ${r}`);
      await page.mouse.click(100, 400); ok(await page.isHidden('#shw'), `${name} 点一下没有收起`);
    } else if (name === '复制不了') {
      await page.waitForSelector('#shs.on a'); ok(await page.textContent('#shs a') === URL_ && !(await get()).count.length, '复制不了时没有给出网址'); await shot('open'); const r = await page.locator('#shs').boundingBox(); ok(r.x >= 0 && r.x + r.width <= width, '网址超出屏幕'); await page.mouse.click(100, 300); await page.waitForSelector('#shs:not(.on)', { state: 'attached' });
    } else if (mobile) {
      await page.waitForFunction(() => __count.length); let g = await get(); ok(g.got[0]?.url === URL_ && g.got[0].title === g.title && !g.copied, `${name} 分享的不对 ${JSON.stringify(g)}`);
      await page.evaluate(() => { window.__cancel = 1; }); await tapShare(); await page.waitForFunction(() => __got.length === 2); await page.waitForTimeout(100); g = await get(); ok(g.count.length === 1 && !g.copied && !await page.locator('#shs.on').count(), `${name} 取消分享后还在提示或计数`);
    } else {
      await page.waitForSelector('#shs.on'); const g = await get(); ok(g.copied === `${g.title} ${URL_}` && g.count.join() === '复制链接' && await page.textContent('#shs') === (en ? 'Link copied' : '链接已复制'), `${name} 复制的不对 ${JSON.stringify(g)}`); await shot('open'); await page.waitForSelector('#shs:not(.on)', { state: 'attached', timeout: 5000 });
    }
  } catch (e) { ok(false, `${name} ${e.message.split('\n')[0]}`); } await cx.close();
};
const only = process.env.ONLY, list = cases.filter(c => !only || c[0] === only); for (let i = 0; i < list.length; i += 3) await Promise.all(list.slice(i, i + 3).map(run)); // 每次三个，免得没有显卡的机器卡住
// 添加到主屏幕：苹果每个版本的步骤、安卓弹窗、微信里的提示、从主屏幕打开后把几处都走一遍
const IOS = v => `Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/${v} Mobile/15E148 Safari/604.1`, DROID = 'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36';
const homes = [['苹果 27', IOS('27.0'), 'zh-CN', /地址栏左边/], ['苹果 26 英文', IOS('26.1'), 'en-US', /by the address bar/], ['苹果旧版', IOS('18.5'), 'zh-CN', /底部/], ['安卓', DROID, 'zh-CN', /菜单/], ['微信加主屏幕', WX, 'zh-CN'], ['主屏幕打开', IOS('27.0'), 'zh-CN']];
const quick = () => { window.__stop = 1; window.__got = []; Object.defineProperty(window, 'track', { get: () => (n, p) => window.__got.push([n, p?.how].join(' ').trim()), set() { } }); Object.defineProperty(navigator, 'clipboard', { value: { writeText: async s => { window.__copied = s; } } }); navigator.share = async d => { window.__shared = d; }; for (const G of [WebGL2RenderingContext, WebGLRenderingContext]) for (const k of Object.getOwnPropertyNames(G.prototype)) if (/^draw(Arrays|Elements)/.test(k)) G.prototype[k] = () => { }; };
const home = async ([name, userAgent, locale, want]) => {
  const cx = await browser.newContext({ viewport: { width: want ? 360 : 393, height: 560 }, locale, userAgent, isMobile: true, hasTouch: true }), page = await cx.newPage(); page.setDefaultTimeout(60000); page.on('pageerror', e => ok(false, `${name} 脚本报错 ${e.message}`)); await page.addInitScript(quick);
  const open = async p => { await page.goto(base + p); await page.waitForFunction(() => window.__app && document.getElementById('load').hidden); }, fits = () => page.evaluate(() => { const r = shm.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight + 1 && shm.scrollHeight <= shm.clientHeight + 1 && [...shm.querySelectorAll('*')].every(e => e.getBoundingClientRect().right <= innerWidth); });
  try {
    if (name === '主屏幕打开') {
      await page.addInitScript(() => { Object.defineProperty(navigator, 'standalone', { value: true }); });
      await cx.addCookies([{ name: 'mindski-carry', value: encodeURIComponent(JSON.stringify({ 'mindski-last': '/steeps/muscles', 'mindski-map': '1', 'mindski-done': '[3]', 'mindski-learned': JSON.stringify({ id: 'b'.repeat(20), mask: 8, base: 8, seq: 0, sent: 0 }), other: 'x' })), url: base }]); await open('/'); await page.waitForFunction(() => location.pathname === '/steeps/muscles').catch(() => ok(false, '第一次从主屏幕打开，没有接着 Safari 里看到的地方'));
      ok(await page.evaluate(() => localStorage.getItem('mindski-done') === '[3]' && !localStorage.getItem('other') && !document.cookie.includes('mindski-carry') && /viewport-fit=cover/.test(document.querySelector('meta[name=viewport]').content) && __got.includes('app_opened')), '第一次从主屏幕打开，练习记录或全屏设置不对');
      const [sent] = await Promise.all([page.waitForRequest(r => r.url().endsWith('/api/learned') && r.method() === 'POST'), page.evaluate(() => LEARNED.toggle(1))]); ok(await page.evaluate(() => LEARNED.has(3) && LEARNED.has(1)) && sent.postDataJSON().mask === 2, '从 Safari 带来的“练会了”没有显示，或又报了一次');
      await page.click('#mshare'); await page.waitForFunction(() => window.__shared); ok(!await page.locator('#shm[open]').count() && await page.evaluate(() => __shared.url) === 'https://mindski.pro/steeps/muscles', '从主屏幕打开后，不该再问要不要添加');
      await page.click('#home'); await page.waitForSelector('#map:not([hidden])'); await page.waitForTimeout(900); await page.click('#tree [data-l="2"]'); await page.waitForFunction(() => document.getElementById('map').hidden && __app.S.lv === 2); await page.waitForTimeout(900); await page.click('#mgo'); await page.click('#mback'); // 没有浏览器的后退，靠网页里的也要走得回来
      await page.click('#mset'); await page.click('#pop [data-fb], #mtext [data-fb]'); await page.waitForSelector('#fb[open]'); await page.click('#fb .x'); ok(await page.isHidden('#fb'), '从主屏幕打开后，反馈框关不掉');
      await page.goto(base + '/test/'); await page.evaluate(() => __quiz.result('aframe')); await page.click('#see'); await page.waitForFunction(() => window.__app && document.getElementById('load').hidden && __app.S.ch === 5).catch(() => ok(false, '小测试结果点不到课程')); await page.goto(base + '/test/'); await page.click('.brand >> visible=true'); await page.waitForFunction(() => window.__app && location.pathname !== '/test/').catch(() => ok(false, '小测试回不到课程'));
    } else {
      await page.addInitScript(() => { try { localStorage.setItem('mindski-learned', JSON.stringify({ id: 'a'.repeat(20), mask: 8, seq: 1, sent: 1 })); } catch (e) { } });
      await open(at); await page.click('#mshare'); await page.waitForSelector('#shm[open] .add'); await page.evaluate(() => Promise.all(shm.getAnimations().map(a => a.finished))); ok(await fits(), `${name} 两个选项放不下`); await page.click('#shm .add');
      if (!want) { await page.waitForFunction(() => document.querySelector('#shw[open] .too')?.textContent); ok(await page.evaluate(() => __copied) === 'https://mindski.pro/#add' && /浏览器/.test(await page.textContent('#shwt')), `${name} 没有请人用浏览器打开`); }
      else {
        await page.waitForSelector('#shm[open] ol'); ok(want.test(await page.textContent('#shm li')) && await page.locator('#shm li').count() === 3, `${name} 步骤不对`); ok(await fits(), `${name} 步骤放不下`); if (/^苹果/.test(name)) { const c = await page.evaluate(() => JSON.parse(JSON.parse(decodeURIComponent(/mindski-carry=([^;]+)/.exec(document.cookie)?.[1] || 'null'))?.['mindski-learned'] || 'null')); ok(/^[0-9a-f]{20}$/.test(c?.id) && c.id !== 'a'.repeat(20) && c.mask === 8 && c.base === 8 && !c.seq, `${name} 带过去的“练会了”不对 ${JSON.stringify(c)}`); }
        if (name !== '安卓') ok(await page.evaluate(() => decodeURIComponent(document.cookie).includes('"mindski-last":"/carving/mistakes/banking"')), `${name} 没有把看到哪放进 cookie`);
        else { // 步骤开着时浏览器才准备好，换成一个按钮；点了弹安装
          const fire = () => page.evaluate(() => { const e = new Event('beforeinstallprompt', { cancelable: true }); e.prompt = () => { window.__asked = (window.__asked || 0) + 1; }; e.userChoice = Promise.resolve({ outcome: 'accepted' }); dispatchEvent(e); return e.defaultPrevented; });
          ok(await fire(), '安卓的安装弹窗没有接住'); await page.click('#shm .put'); await page.waitForFunction(() => __asked === 1 && __got.some(x => /加了/.test(x))); await page.evaluate(() => dispatchEvent(new Event('appinstalled'))); ok(await page.textContent('#shs') === '已添加到主屏幕' && await page.isHidden('#shm'), '安卓装好后没有提示');
          await fire(); await page.click('#mshare'); await page.click('#shm .add'); await page.waitForFunction(() => __asked === 2);
        }
        if (name === '苹果 27') { await page.click('#shm .x'); ok(await page.isHidden('#shm'), '步骤关不掉'); await page.goto('about:blank'); await open('/#add'); await page.waitForSelector('#shm[open] ol').catch(() => ok(false, '/#add 没有直接打开步骤')); }
      }
    }
  } catch (e) { ok(false, `${name} ${e.message.split('\n')[0]}`); } await cx.close();
};
{ const list = homes.filter(c => !only || c[0] === only); for (let i = 0; i < list.length; i += 3) await Promise.all(list.slice(i, i + 3).map(home)); }
await browser.close(); server.close(); if (errors.length) { console.error(errors.join('\n')); process.exit(1); } console.log('分享检查通过');
