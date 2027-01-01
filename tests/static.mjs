// 不开浏览器就能查的问题：文件缺失、外部依赖、字体缺字、署名丢失、源码混进发布目录
import fs from 'fs';
import path from 'path';
import zlib from 'zlib';
import { createRequire } from 'module';

const D = 'dist', errors = [];
const read = f => fs.readFileSync(path.join(D, f), 'utf8');
const { PAGES, LEVELS, CHAPTERS, PAIRS } = (T => new Function('THREE', ['pose', 'lessons', 'drills', 'ride', 'ride-lessons', 'urls'].map(f => read(f + '.js')).join('\n') + '\n;return { PAGES, LEVELS, CHAPTERS, PAIRS };')(T))(createRequire(import.meta.url)('../src/three.min.js'));
const files = fs.readdirSync(D, { recursive: true }).map(f => f.split(path.sep).join('/')).filter(f => fs.statSync(path.join(D, f)).isFile());

const allowed = /^(index\.html|(app|board|covers|drills|feedback|lang|learned|lessons|link|pose|ride|ride-lessons|share|sky|snow|stats|stats-sdk|three\.min|unpack|urls)\.js|body\.bin|a\/[\w.-]+\.[0-9a-f]{10}\.(js|bin|woff2)|a\/list\.json|favicon(\.svg|\.ico|-192\.png)|robots\.txt|manifest\.json|sitemap\.xml|CREDITS\.txt|fonts\/[\w-]+\.woff2|stage\/\d+\.(jpg|webp|mp4)|share\/[\w-]+\.(jpg|png)|share\/lesson\/\d+\.jpg|inbox\/index\.html|test\/(index\.html|quiz\.js|page\.js|fonts\/\w+\.woff2|art\/\w+\.jpg))$/;
const pages = new Set([...PAGES.list.map(x => x.path), ...Object.keys(PAGES.OLD), '/en', '/en/test', ...PAGES.list.map(x => '/en' + x.path)].map(p => p.slice(1) + '/index.html'));
for (const f of files) if (!allowed.test(f) && !pages.has(f)) errors.push(`发布目录里有不该公开的文件：${f}`);

const html = read('index.html');
// 路线图每一格都有封面、小片和垫底的拇指图；换了动作要运行 tools/covers.mjs
{ const tiny = new Function(read('covers.js') + '\n;return TINY;')(); if (tiny.length !== LEVELS.length) errors.push(`拇指图有 ${tiny.length} 张，动作有 ${LEVELS.length} 个，运行 node tools/covers.mjs`); for (let i = 0; i < LEVELS.length; i++) for (const x of ['webp', 'mp4']) if (!files.includes(`stage/${i}.${x}`)) errors.push(`缺 stage/${i}.${x}`); }
for (const m of html.matchAll(/(?:src|href)="([^"]+)"|url\(([^)]+)\)/g)) {
  const url = m[1] || m[2];
  if (/^(https?:|data:|#)/.test(url)) continue;
  if (pages.has(url.slice(1) + '/index.html') && files.includes(url.slice(1) + '/index.html')) continue; // 课程链接
  if (!files.includes(url.replace(/^\//, ''))) errors.push(`index.html 引用了不存在的文件：${url}`);
}
if (/<(script|link(?! rel="(?:canonical|alternate)")|img|iframe|video)[^>]+(src|href)="https?:/.test(html)) errors.push('index.html 会加载外部资源');
if (/<script src="(?!\/)/.test(html)) errors.push('index.html 里的脚本要用 / 开头的地址，课程网址下面才找得到（在 tools/build-site.mjs 里加）');
// 课程网址有好几层，脚本和页面里的文件都要从网站根目录取。相对地址在 iPhone 上会取错位置，Chrome 里不一定看得出来
for (const f of files.filter(f => /\.(js|html)$/.test(f) && !/three\.min|^stats-sdk\.js|^inbox\//.test(f))) for (const m of read(f).matchAll(/["'`(]((?:\.{1,2}\/)*(?:stage|share|fonts|art|test)\/[^"'`)\s]*|[\w./-]+\.(?:jpe?g|png|mp4|woff2|svg|json))["'`)]/g)) if (!/^(\/|https?:)/.test(m[1])) errors.push(`${f} 里的文件地址要以 / 开头：${m[1]}`);
// 不跑脚本也要读得到课程文字；网址清单要齐
const map = read('sitemap.xml');
for (const x of PAGES.list) {
  if (!map.includes(`<loc>https://mindski.pro${x.path}</loc>`)) errors.push(`sitemap.xml 少了 ${x.path}`);
  const c = LEVELS[x.lv].c[x.ch], s = (c.faults || c.drills || c.tiers || c.fun)?.[x.fi] || c, want = (s.do || s.d || '').slice(0, 12).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
  if (s.say?.some(v => !read(x.path.slice(1) + '/index.html').split('id="mtext"')[1].includes(v))) errors.push(`${x.path} 不跑脚本时读不到分步文字`);
  if (!want || !read(x.path.slice(1) + '/index.html').split('id="mtext"')[1].includes(want)) errors.push(`${x.path} 不跑脚本时读不到课程文字`);
}
// 英文网址：分享出去别人的软件只读这几行，标题、简介和正文里不能有中文，中英文要互相指明
for (const p of ['/', '/test/', ...PAGES.list.map(x => x.path)]) {
  const f = ('/en' + p).slice(1).replace(/\/$/, '') + '/index.html', url = 'https://mindski.pro/en' + p, own = 'https://mindski.pro' + p; if (!files.includes(f)) { errors.push(`缺英文网页 ${f}`); continue; }
  const t = read(f), zh = read((p.slice(1).replace(/\/$/, '') + '/index.html').replace(/^\//, '')), said = [t.match(/<title>.*?<\/title>/)?.[0], ...t.match(/<meta (?:name="description"|property="og:)[^>]*>/g) || [], t.match(/id="mtext"[^>]*>([^]*?)<\/div>/)?.[1], t.match(/id="tree">([^]*?)<\/div>/)?.[1]].join('');
  if (/[\u4e00-\u9fff]/.test(said)) errors.push(`${f} 里还有中文：${said.match(/.{0,12}[\u4e00-\u9fff]+/)[0]}。请在 lang.js、drills.js 或 ride-lessons.js 里补英文`);
  if (!t.includes('<html lang="en">') || !t.includes(`canonical" href="${url}"`) || !t.includes(`og:url" content="${url}"`)) errors.push(`${f} 的语言或网址不对`);
  for (const x of [t, zh]) if (!x.includes(`hreflang="en" href="${url}"`) || !x.includes(`hreflang="zh" href="${own}"`)) errors.push(`${p} 的中英文网页没有互相指明`);
  const pic = t.match(/og:image" content="https:\/\/mindski\.pro\/([^"]+)/)?.[1]; if (!files.includes(pic)) errors.push(`${f} 的分享图 ${pic} 不存在`); if (!map.includes(`<loc>${url}</loc>`)) errors.push(`sitemap.xml 少了 /en${p}`);
}
// 练习的 cures 要对得上真有的错误，两边的网页都要能点到对方
for (const { drill, fault } of PAIRS.all()) {
  const a = PAGES.of(drill.lv, drill.ch, drill.fi), b = PAGES.of(fault.lv, fault.ch, fault.fi); if (!b) { errors.push(`${a} 的 cures 里有不存在的错误`); continue; }
  if (!read(b.slice(1) + '/index.html').split('去练：')[1]?.split('</p>')[0].includes(`href="${a}"`)) errors.push(`${b} 没有链接到 ${a}`);
}
if (html.split('<body')[0].split('content="codeva-oVjCX5pTNC"').length !== 2) errors.push('首页少了百度站点验证代码，删了验证会失效');
{ // 添加到主屏幕要用的：每个网页都指向同一份清单，图标都在，大小和写的一样
  const m = JSON.parse(read('manifest.json')); if (m.display !== 'standalone' || m.start_url !== '/' || !m.icons.some(i => i.sizes === '192x192') || !m.icons.some(i => i.sizes === '512x512')) errors.push('manifest.json 不够让手机添加到主屏幕');
  for (const i of m.icons) { const b = fs.readFileSync(path.join(D, i.src)); if (`${b.readUInt32BE(16)}x${b.readUInt32BE(20)}` !== i.sizes) errors.push(`${i.src} 的大小不是 ${i.sizes}`); }
  for (const f of ['index.html', 'steeps/index.html', 'test/index.html']) if (!read(f).includes('rel="manifest" href="/manifest.json"')) errors.push(`${f} 没有指向 manifest.json`);
}
if (!read('robots.txt').includes('sitemap.xml')) errors.push('robots.txt 没有指向 sitemap.xml');
if (html.split('id="load"').length !== 2) errors.push('index.html 里应该只有一个加载画面 #load');
// 首次打开要下载的量，按 gzip 算。超了就是有人加了大文件，先想办法减，减不了再改上限
const first = [...new Set([...html.matchAll(/(?:<script src=|rel="preload" href=)"\/([^"]+)"|url\(\/([^)]+)\)/g)].map(m => m[1] || m[2]))], weight = Math.round(['index.html', ...first].reduce((n, f) => { const b = fs.readFileSync(path.join(D, f)); return n + (/\.(js|html)$/.test(f) ? zlib.gzipSync(b).length : b.length); }, 0) / 1000);
const LIMIT = 1200; if (weight > LIMIT) errors.push(`首次打开要下载 ${weight} KB，超过上限 ${LIMIT} KB`);
if (first.some(f => !f.startsWith('a/'))) errors.push(`这些文件名没有带指纹，手机没法一直存着：${first.filter(f => !f.startsWith('a/'))}`);
if (!read('CREDITS.txt').includes('BodyParts3D') || !read('index.html').includes('BodyParts3D')) errors.push('人体模型署名（CC BY 4.0）丢失');

// woff2 的 cmap 表：读出字体里有哪些字
function charset(file) {
  const b = fs.readFileSync(path.join(D, file)), n = b.readUInt16BE(12);
  let p = 48, off = 0, cmap;
  const base128 = () => { let v = 0, c; do { c = b[p++]; v = v * 128 + (c & 127); } while (c & 128); return v; };
  for (let i = 0; i < n; i++) {
    const flag = b[p++], known = flag & 63, version = flag >> 6;
    const tag = known === 63 ? b.toString('latin1', p, p += 4) : known;
    let len = base128();
    // glyf(10) 和 loca(11) 默认带变换，其余表 version 不为 0 时带变换
    if (known === 10 || known === 11 ? version !== 3 : version !== 0) len = base128();
    if (tag === 0) cmap = [off, len];
    off += len;
  }
  const t = zlib.brotliDecompressSync(b.subarray(p, p + b.readUInt32BE(20))).subarray(cmap[0], cmap[0] + cmap[1]);
  const set = new Set();
  for (let i = 0; i < t.readUInt16BE(2); i++) {
    const s = t.readUInt32BE(4 + i * 8 + 4), format = t.readUInt16BE(s);
    if (format === 12) {
      for (let g = 0; g < t.readUInt32BE(s + 12); g++) {
        const o = s + 16 + g * 12;
        for (let c = t.readUInt32BE(o); c <= t.readUInt32BE(o + 4); c++) set.add(c);
      }
    } else if (format === 4) {
      const seg = t.readUInt16BE(s + 6) / 2;
      for (let g = 0; g < seg; g++) {
        const end = t.readUInt16BE(s + 14 + g * 2), start = t.readUInt16BE(s + 16 + seg * 2 + g * 2);
        for (let c = start; c <= end && c !== 0xffff; c++) set.add(c);
      }
    }
  }
  return set;
}
const board = [...(read('board.js') + read('sky.js')).replace(/(^|\s)\/\/ .*$|\/\*[^]*?\*\//gm, '')]; // 注释里的字不显示，不用进字体
const have = charset('fonts/noto-sans-sc.woff2');
const used = new Set(['index.html', 'app.js', 'lang.js', 'lessons.js', 'drills.js', 'ride-lessons.js', 'feedback.js', 'share.js'].flatMap(f => [...read(f)]).concat(board));
const missing = [...used].filter(c => /[\u3000-\u9fff\uff00-\uffef]/.test(c) && !have.has(c.codePointAt(0)));
if (missing.length) errors.push(`字体缺 ${missing.length} 个字：${missing.join('')}。请运行 tools/subset-fonts.py`);

// 测试页：自带字体不缺字，每种结果都有图、有英文、测得出来，链接到的 3D 错误真的存在
for (const f of ['head', 'text']) {
  const set = charset(`test/fonts/${f}.woff2`), lost = [...new Set(['index.html', 'quiz.js', 'page.js'].flatMap(x => [...read('test/' + x)]).concat([...read('feedback.js')]))].filter(c => /[\u3000-\u9fff\uff00-\uffef]/.test(c) && !set.has(c.codePointAt(0)));
  if (lost.length) errors.push(`测试页字体 ${f} 缺字：${lost.join('')}。请运行 tools/quiz-fonts.py`);
}
const { QUIZ, TYPES, SKILLED, judge } = createRequire(import.meta.url)('../src/test/quiz.js'), hits = {}, all = QUIZ.reduce((n, q) => n * q.a.length, 1);
for (let i = 0; i < all; i++) { let r = i; const k = judge(QUIZ.map(q => { const p = r % q.a.length; r = (r - p) / q.a.length; return p; })); hits[k] = (hits[k] || 0) + 1; }
// 高手每题都要有得选；全选会滑的答案，一定是 legend。legend 本来就该难拿，乱点几乎拿不到
const best = QUIZ.map(q => q.a.findIndex(a => a[1].good)); if (best.includes(-1)) errors.push(`第 ${best.indexOf(-1) + 1} 题没有高手能选的答案`); else if (judge(best) !== 'legend') errors.push('全选会滑的答案，没有得到 legend');
if (hits.legend / all > .02) errors.push(`legend 太容易拿到：${hits.legend} / ${all}`);
for (const [k, y] of Object.entries(TYPES)) {
  if (!files.includes(`test/art/${k}.jpg`)) errors.push(`测试结果 ${k} 没有图`);
  if (!TYPES[y.pal]) errors.push(`测试结果 ${k} 的雪搭子不存在`);
  if (!(hits[k] / all > (k === 'legend' ? 0 : .03))) errors.push(`测试结果 ${k} 太难测出来：${hits[k] || 0} / ${all}`);
if (!PAGES.find(y.lesson)) errors.push(`测试结果 ${k} 链接的网址 ${y.lesson} 不存在`);
}
// 网址：好读、不重复、页面和分享图都在；公开过的不能消失
const paths = PAGES.list.map(x => x.path), known = fs.readFileSync('tests/urls.txt', 'utf8').split('\n').filter(Boolean);
for (const p of paths) {
  if (!/^(\/[a-z]+(-[a-z]+)*){1,3}$/.test(p) || /undefined/.test(p)) errors.push(`网址不好读：${p}。请在 src/urls.js 里起名`);
  if (/^\/(en|api|fonts|inbox|share|stage|test)(\/|$)/.test(p)) errors.push(`网址和网站自己的目录撞名：${p}`);
}
if (new Set(paths).size !== paths.length) errors.push(`网址重复：${paths.filter((p, i) => paths.indexOf(p) !== i)}`);
for (const p of known) if (!PAGES.find(p)) errors.push(`公开过的网址打不开了：${p}。请在 src/urls.js 的 OLD 里写上新网址`);
const fresh = paths.filter(p => !known.includes(p)); if (fresh.length) errors.push(`有新网址，确认名字没问题后加进 tests/urls.txt：\n${fresh.join('\n')}`);
LEVELS.forEach((_, i) => { if (!files.includes(`share/lesson/${i}.jpg`)) errors.push(`第 ${i} 个阶段没有分享图，请看 README`); });
for (const x of PAGES.list) if (!PAGES.text(x, LEVELS, CHAPTERS).about) errors.push(`${x.path} 没有简介`);
const pairs = [...QUIZ.flatMap(q => [q.q, ...q.a.map(a => a[0])]), ...Object.values(TYPES).flatMap(y => [y.name, y.line, y.why, y.fix, y.bond])]; if (pairs.some(p => !p.zh || !p.en || /[\u4e00-\u9fff]/.test(p.en))) errors.push('测试页有文字缺英文');

if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
console.log(`静态检查通过：${files.length} 个文件，首次打开 ${weight} KB，字体覆盖 ${used.size} 个字符`);
