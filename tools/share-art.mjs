// 生成分享封面和图标，写进 src/share/。先跑 node tools/quiz-art.mjs（不带名字，全部重拍）
import { chromium } from 'playwright-core'; import fs from 'fs'; import path from 'path';
const root = path.resolve('src'), O = path.join(root, 'share'), data = (f, t) => `data:${t};base64,` + fs.readFileSync(f).toString('base64');
const icon = fs.readFileSync(path.join(root, 'favicon.svg'), 'utf8'), square = icon.replace('rx="22"', 'rx="0"'), bare = c => icon.replace(/<rect[^>]*>/, '').replace('#fff', c);
const font = `<style>@font-face{font-family:Head;src:url(${data(path.join(root, 'test/fonts/head.woff2'), 'font/woff2')})}@font-face{font-family:Text;src:url(${data(path.join(root, 'test/fonts/text.woff2'), 'font/woff2')});font-weight:400 700}*{margin:0;box-sizing:border-box}body{width:1200px;height:630px;overflow:hidden;position:relative;font-family:Text;color:#0a1222}h1{font:400 118px/1.04 Head}img{position:absolute;height:630px;width:1120px}.m{display:flex;align-items:center;gap:14px;font:700 34px Text}.m svg{width:76px;height:76px;margin:-12px}</style>`;
const shot = n => fs.existsSync(`/tmp/quiz-${n}.png`) ? data(`/tmp/quiz-${n}.png`, 'image/png') : '', skin = shot('skin'), wide = data('src/test/art/wide.jpg', 'image/jpeg');
// 每节课一张：node tools/share-art.mjs lesson 只做这些，没拍底图的不动
// 主站：一个完整的人在滑大弯。左上角的标志、名字、口号按笔画的实际边缘对齐：名字和口号一样宽，标志和两行字一样高
const lockup = (a, b, gap) => `<canvas id="c" width="1200" height="630" style="position:absolute;inset:0"></canvas><script>document.fonts.ready.then(async () => {
  const g = document.getElementById('c').getContext('2d'), X = 60, Y = 56, W = 226, ink = '#0a1222', name = 'MindSki', a = '${a}', b = '${b}';
  await Promise.all([document.fonts.load('700 50px Text', name), document.fonts.load('500 50px Text', a + b)]); g.fillStyle = ink;
  const m = (f, s) => { g.font = f; const r = g.measureText(s); return { l: -r.actualBoundingBoxLeft, r: r.actualBoundingBoxRight, u: r.actualBoundingBoxAscent, d: r.actualBoundingBoxDescent, w: r.width }; };
  const n1 = m('700 100px Text', name), s1 = W / (n1.r - n1.l), cap = m('700 100px Text', 'M').u * s1;
  const a1 = m('500 100px Text', a), b1 = m('500 100px Text', b), step = a1.w - ${gap}, /* 中文逗号后面收紧一点 */ s2 = W / (step + b1.r - a1.l), up = Math.max(a1.u, b1.u) * s2, down = Math.max(a1.d, b1.d) * s2, H = cap + 17 + up + down, k = H / 90, tx = X + 89 * k + 22;
  g.font = '700 ' + 100 * s1 + 'px Text'; g.fillText(name, tx - n1.l * s1, Y + cap);
  g.font = '500 ' + 100 * s2 + 'px Text'; const y = Y + cap + 17 + up; g.fillText(a, tx - a1.l * s2, y); g.fillText(b, tx - a1.l * s2 + step * s2, y);
  g.translate(X - 8 * k, Y - 8 * k); g.scale(k, k); g.lineWidth = 10; g.lineCap = 'round';
  for (const [c, d] of ${JSON.stringify([...icon.matchAll(/<path stroke="([^"]+)" d="([^"]+)"/g)].map(x => [x[1], x[2]]))}) { g.strokeStyle = c === '#fff' ? ink : c; g.stroke(new Path2D(d)); }
});</script>`;
const home = (...slogan) => font + `<style>img{width:1500px;height:844px;left:-120px;top:-176px}</style><img src="${skin}">${lockup(...slogan)}`;
const test = (title, sub, size = 118) => font + `<style>img{width:1360px;height:765px;left:-20px;top:-100px}</style><img src="${wide}"><div style="position:absolute;left:58px;top:52px"><div class="m">${bare('#0a1222')}MindSki</div><h1 style="margin-top:36px;font-size:${size}px">${title}</h1><p style="font-size:32px;margin-top:20px">${sub}</p></div>`;
const lessons = Array.from({ length: 28 }, (_, i) => i).filter(i => fs.existsSync(`/tmp/quiz-lesson${i}.png`)).map(i => [`lesson/${i}.jpg`, font + `<style>img{width:1200px;left:0;top:0}</style><img src="${data(`/tmp/quiz-lesson${i}.png`, 'image/png')}"><div class="m" style="position:absolute;left:52px;top:44px">${bare('#0a1222')}MindSki</div>`, 1200, 630]);
const b = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox'] }), pg = await b.newPage(); fs.mkdirSync(path.join(O, 'lesson'), { recursive: true });
for (const [name, html, w, h] of [['cover.jpg', home('意在板先，', '板随心动', 42), 1200, 630], ['cover-en.jpg', home('Ski it in your ', 'mind first', 0), 1200, 630], ['test.jpg', test('你是哪种<br>滑手？', '八道题，一分钟'), 1200, 630], ['test-en.jpg', test('What kind<br>of skier<br>are you?', '8 questions, 1 minute', 104), 1200, 630], ['icon-180.png', square, 180, 180], ['icon-512.png', square, 512, 512], ...lessons].filter(x => !process.argv[2] || x[0].startsWith(process.argv[2]))) {
  await pg.setViewportSize({ width: w, height: h }); await pg.setContent(html.startsWith('<svg') ? `<style>body{margin:0}svg{display:block;width:${w}px}</style>` + html : html); await pg.evaluate(() => document.fonts.ready); await pg.waitForTimeout(200);
  await pg.screenshot({ path: path.join(O, name), ...(name.endsWith('jpg') ? { type: 'jpeg', quality: 86 } : {}) });
}
await b.close();
