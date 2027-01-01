// 拍测试页的结果图和分享封面的底图：node tools/quiz-art.mjs [名字...]。先 npm run build。
// skin 只用来做首页封面，放在 /tmp；其余写进 src/test/art/
// 每行：阶段，错误种类（null 拍正确动作），动作时刻(π)，方位，俯仰，距离，高低，[宽, 高]，透视
import { chromium } from 'playwright-core'; import http from 'http'; import fs from 'fs'; import path from 'path'; import { execFileSync } from 'child_process';
// 图不好看只换时刻和摄像机，不改 3D 动作参数。对外的图要看得出反弓
const SHOTS = {
  back: [2, 'back', .5, 78, 19, 6, .5], rotate: [2, 'rotate', .5, 14, 15, 5.9, .48], aframe: [2, 'aframe', .5, 2, 11, 5.3, .42],
  bank: [3, 'bank', .5, 22, 13, 5.9, .66], flat: [3, 'flat', .55, 200, 34, 5.9, .42], pivot: [3, 'pivot', .38, 220, 24, 6.3, .55],
  wedge: [1, 'huge', .5, 4, 14, 5.8, .55], torpedo: [5, 'stiff', .5, 14, 13, 6.3, .74], good: [9, null, .5, 22, 9, 5.6, .66], legend: [3, null, .5, 186, 1, 7.3, 1.08],
  skin: [9, null, .5, -13, -2, 5.2, .3, [1600, 900]],
  wide: [9, null, .5, -13, -2, 6, .3, [1600, 900]], hero: [9, null, .5, -12, 0, 5.3, .3, [1600, 1600]], herowide: [9, null, .5, -12, 0, 5.3, .3, [3200, 1600]],
};
// 每节课的分享封面底图，lesson 加阶段序号，也放在 /tmp
[[1, 14, 13, 4.7], [.5, 22, 13, 4.8], [.5, 22, 13, 4.7], [.5, 22, 13, 4.5], [.5, 22, 13, 4.7], [1, 14, 13, 4.8], [.5, 22, 13, 4.8], [.5, 22, 13, 4.7], [.5, 22, 13, 4.5], [.5, 22, 13, 4.5], [.5, 30, 10, 4.8], [.36, 40, 10, 4.8], [.5, 22, 13, 4.7]].forEach(([ph, az, el, r], l) => SHOTS['lesson' + l] = [l, null, ph, az, el, r, .3, [1200, 630]]);
for (let l = 13; l < 28; l++) SHOTS['lesson' + l] = [l, null, 0, 0, 0, 0, .3, [1200, 630]]; // 单板的时刻和镜头写在 ride-lessons.js 的 shot 里
const D = path.resolve('dist'), O = process.env.OUT || 'src/test/art', T = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json' };
const server = http.createServer((q, r) => { const u = q.url.split('?')[0], f = path.join(D, u === '/' ? 'index.html' : u); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': T[path.extname(f)] || 'application/octet-stream' }); r.end(fs.readFileSync(f)); });
await new Promise(ok => server.listen(0, '127.0.0.1', ok)); fs.mkdirSync(O, { recursive: true });
const b = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const pg = await b.newPage({ viewport: { width: 1000, height: 800 }, deviceScaleFactor: 2 }); pg.on('pageerror', e => console.log('ERR', e.message));
await pg.addInitScript(() => { window.__stop = 1;window.__film=1; }); await pg.goto(`http://127.0.0.1:${server.address().port}/#see=3`); await pg.waitForFunction(()=>window.__app&&document.getElementById('load').hidden,null, { timeout: 90000 });
await pg.evaluate(() => { const s = document.createElement('style'); s.textContent = '#app{display:block!important}#m{display:none!important}'; document.head.append(s); dispatchEvent(new Event('resize')); }); await pg.waitForTimeout(800);
for (const k of process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(SHOTS)) {
  const [w, h] = SHOTS[k][7] || [1080, 1440];
  await pg.evaluate(([w, h]) => { document.getElementById('gl').style.cssText = `width:${w / 2}px!important;height:${h / 2}px!important`; }, [w, h]); await pg.waitForTimeout(250);
  const url = await pg.evaluate(([l, f, ph, az, el, r, y, size, deep]) => {
    const c = f ? LEVELS[l].c.findIndex(x => x.faults) : 0;
    const A = __app, S = A.S, eye = { az, el, r, y }; A.go(l, c); if (f) { S.fi = LEVELS[l].c[c].faults.findIndex(x => x.k === f); if (S.fi < 0) throw Error('没有这种错误 ' + f); S.mode = 'bad'; } S.layers.bone = deep ? 1 : 0; S.layers.mus = 0; S.layers.force = 0; S.play = false; S.to = null; S.loop = null; { const v = LEVELS[l].shot; if (v) { ph = v.phase; Object.assign(eye, { az: v.az, el: v.el, r: v.r, y: v.y + .22 }); if (v.fi) S.fi = v.fi; } } S.phase = ph * Math.PI;
    // 多画几遍，让错误姿势的过渡和雪痕都到位
    for (let i = 0; i < 6; i++) { S.goal = null; A.settle(); Object.assign(A.eye, eye); A.render(); }
    return [gl.width, gl.height, gl.toDataURL('image/png')];
  }, SHOTS[k]);
  const png = `/tmp/quiz-${k}.png`; fs.writeFileSync(png, Buffer.from(url[2].split(',')[1], 'base64'));
  if (!/^(skin|lesson\d+)$/.test(k)) execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', png, ...(k === 'herowide' ? ['-vf', 'crop=iw*.875:ih:0:0'] : []), '-q:v', '4', `${O}/${k}.jpg`]); console.log(k, url[0], url[1]);
}
await b.close(); server.close();
