// 把 src/ 打包成可发布的 dist/。只用 Node 自带模块，EdgeOne 部署时直接运行。
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import crypto from 'crypto';
import { createRequire } from 'module';
import { pack } from './pack-body.mjs';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const src = path.join(root, 'src'), out = path.join(root, 'dist');

fs.rmSync(out, { recursive: true, force: true });
fs.cpSync(src, out, { recursive: true });
const body = pack(fs.readFileSync(path.join(src, 'body.json'), 'utf8')).file;
fs.rmSync(path.join(out, 'body.json')); fs.writeFileSync(path.join(out, 'body.bin'), body);

// 每条替换都必须正好命中一次，源码改了写法时让打包失败，而不是悄悄发布错的页面
function edit(file, rules) {
  const f = path.join(out, file);
  let text = fs.readFileSync(f, 'utf8');
  for (const [from, to] of rules) {
    const n = text.split(from).length - 1;
    if (n !== 1) throw new Error(`${file}: 预期命中 1 次，实际 ${n} 次：${from}`);
    text = text.replace(from, () => to);
  }
  fs.writeFileSync(f, text);
}

// 别人在搜索结果、微信和其他应用的分享卡片里看到的标题和简介
const title = 'MindSki 滑雪：意在板先，板随心动', titleEn = 'MindSki: Ski it in your mind first';
const about = '双板和单板滑雪动作，从第一步到卡宾、蘑菇、粉雪，每个弯都能转着看：哪块肌肉用力，力踩在哪里，常见错误怎么改。';
const aboutEn = 'See every ski and snowboard turn in 3D, from first slides to carving, moguls and powder. Turn the rider around to see which muscles work, where the pressure goes, and how to fix common mistakes.';

const face = (family, file, weight) =>
  `@font-face{font-family:${family};src:url(/fonts/${file}) format("woff2");font-weight:${weight};font-display:swap}\n`;
const fonts = face('"Noto Sans SC"', 'noto-sans-sc.woff2', '300 700') + face('Sora', 'sora-300.woff2', 300) + face('Sora', 'sora-400.woff2', 400);

// 中英文各有一个网址，互相指明。没选过语言的人打开中文网址，仍然跟随浏览器
const SITE = 'https://mindski.pro', pair = p => `<link rel="alternate" hreflang="zh" href="${SITE}${p}"><link rel="alternate" hreflang="en" href="${SITE}/en${p}"><link rel="alternate" hreflang="x-default" href="${SITE}${p}">`;
const pic = SITE + '/share/cover.jpg', card = (p, title, about, pic, en) => { const url = SITE + (en ? '/en' : '') + p; return `<meta name="description" content="${about}"><link rel="canonical" href="${url}">${pair(p)}
<meta property="og:type" content="website"><meta property="og:site_name" content="MindSki">
<meta property="og:title" content="${title}"><meta property="og:description" content="${about}">
<meta property="og:url" content="${url}"><meta property="og:image" content="${pic}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta property="og:locale" content="${en ? 'en_US' : 'zh_CN'}">`; }, home = card('/', title, about, pic);

// 课程页的网址有好几层，文件都从网站根目录取
edit('index.html', [
  // Google Fonts 在国内不可靠，改用自带字体
  [/<link rel="stylesheet" href="https:\/\/fonts\.googleapis[^>]*>\n?/, `<link rel="icon" href="/favicon.ico" sizes="48x48"><link rel="icon" href="/favicon-192.png" type="image/png" sizes="192x192">\n<style>\n${fonts}</style>\n`],
  [/<meta name="claude:search" content="[^"]*">/, `${home}<meta name="twitter:card" content="summary_large_image"><meta name="theme-color" content="#0a1222"><link rel="apple-touch-icon" href="/share/icon-180.png"><link rel="manifest" href="/manifest.json"><meta name="apple-mobile-web-app-title" content="MindSki"><meta name="apple-mobile-web-app-status-bar-style" content="default">`],
  [/<title>[^<]*<\/title>/, `<title>${title}</title>`],
  ['<canvas id="gl"', '<script src="/stats.js"></script>\n  <canvas id="gl"'],
  ['<link rel="preload" href="body.bin"', '<link rel="preload" href="/body.bin"'], ['<div id="load">', `<div id="load" data-bytes="${body.length}">`],
  ...[...fs.readFileSync(path.join(src, 'index.html'), 'utf8').matchAll(/<script src="([\w.-]+)\.js">/g)].map(m => m[1]).filter(f => f !== 'app').map(f => [`<script src="${f}.js">`, `<script src="/${f}.js">`]),
  ['<script src="app.js"></script>', '<script src="/app.js"></script>\n<script src="/link.js"></script>\n<script src="/feedback.js"></script>\n<script src="/share.js"></script>\n<script src="/board.js"></script>\n<script src="/sky.js"></script>'],
]);
edit('manifest.json', [['@about', about]]);
edit('app.js', [["fetch('body.bin')", "fetch('/body.bin')"]]);
{ const f = path.join(out, 'app.js'); fs.writeFileSync(f, fs.readFileSync(f, 'utf8').replace(/(["'`])stage\//g, '$1/stage/')); }
// 路线图的封面和小片，网址后面带内容指纹：手机可以存一年，换了内容才重新下载
{
  const dir = path.join(out, 'stage'), marks = {};
  for (const f of fs.readdirSync(dir)) { const [, i, x] = /^(\d+)\.(webp|mp4)$/.exec(f) || []; if (x) (marks[x] ||= {})[i] = '?v=' + crypto.createHash('sha256').update(fs.readFileSync(path.join(dir, f))).digest('hex').slice(0, 8); }
  edit('app.js', [['STAMP = {},', `STAMP = ${JSON.stringify(marks)},`]]);
}
edit('lang.js', [[/'MindSki[^']*' : '[^']*'(?=;)/, `'${titleEn}' : '${title}'`],
  ["ABOUT = null;", `ABOUT = ${JSON.stringify({ zh: about, en: aboutEn })};`]]);

// 测试页末尾不带斜杠（mindski.pro/test）也要能打开，所以同样从根目录取文件
{
  const f = path.join(out, 'test/index.html'), g = path.join(out, 'test/page.js');
  fs.writeFileSync(f, fs.readFileSync(f, 'utf8').replace(/(href|src)="\.\.\//g, '$1="/').replace(/(src|srcset)="(art\/|quiz\.js|page\.js)/g, '$1="/test/$2').replace(/url\(fonts\//g, 'url(/test/fonts/'));
  edit('test/page.js', [['`art/${k}.jpg`', '`/test/art/${k}.jpg`']]);
}

// 每个网址一个页面：内容相同，标题、简介和分享图是那节课自己的，转发出去才认得出是哪一节
export const ZH = lessons(), { PAGES, LEVELS, CHAPTERS } = ZH, EN = english(lessons());
// 英文版：和网页里 lang.js 换语言时用的是同一份对照
function english(all) {
  const js = fs.readFileSync(path.join(src, 'lang.js'), 'utf8'), at = js.indexOf('const HAN ='); if (at < 0) throw new Error('lang.js 里找不到 HAN，英文对照取不出来');
  const dict = new Function('DRILL_EN', 'RIDE_EN', js.slice(0, at) + '\n;return EN;')(all.DRILL_EN, all.RIDE_EN);
  (function walk(o) { for (const k in o) { const v = o[k]; if (typeof v === 'string') o[k] = dict[v] ?? v; else if (v && typeof v === 'object') walk(v); } })([all.LEVELS, all.CHAPTERS, all.TREE, all.TREE2]); return all;
}
function lessons() {
  const THREE = createRequire(import.meta.url)('../src/three.min.js'), code = ['pose', 'lessons', 'drills', 'ride', 'ride-lessons', 'urls'].map(f => fs.readFileSync(path.join(src, f + '.js'), 'utf8')).join('\n');
  return new Function('THREE', code + '\n;return { PAGES, LEVELS, CHAPTERS, TREE, TREE2, ORDER2, FUN, PAIRS, DRILL_EN, RIDE_EN };')(THREE);
}
const html = fs.readFileSync(path.join(out, 'index.html'), 'utf8'), esc = s => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const write = (p, text) => { const d = path.join(out, p); fs.mkdirSync(d, { recursive: true }); fs.writeFileSync(path.join(d, 'index.html'), text); };
// 百度和多数 AI 搜索不跑脚本，只读网页里现成的字。所以把这一页的课程文字和链接先写进课程卡和路线图，
// 和跑起来以后显示的是同一份内容；app.js 一运行就会换成正式的
const WORDS = { zh: { ski: '双板', board: '单板', ride: '滑雪 · ', fix: '怎么改：', up: '上身：', ok: '过关：', where: '场地：', drill: '去练：', cure: '能改：', and: '、', sep: '：' }, en: { ski: 'Ski', board: 'Snowboard', ride: 'ing · ', fix: 'The fix: ', up: 'Upper body: ', ok: 'You have it when: ', where: 'Where: ', drill: 'Drills for this: ', cure: 'Helps with: ', and: ', ', sep: ': ' } };
const para = v => v?.trim() ? `<p>${esc(v)}</p>` : '', bare = t => t.replace(/ · MindSki$/, '');
const writer = ({ LEVELS, CHAPTERS, TREE, ORDER2, FUN, PAIRS }, l) => {
  const w = WORDS[l], link = (p, name) => `<a href="${PAGES.at(p, l)}">${esc(name)}</a>`, name = (x, whole) => PAGES.text(x, LEVELS, CHAPTERS, whole).title;
  const items = a => `<ul>${a.map(i => `<li>${link(PAGES.of(i, 0), LEVELS[i].name)} ${esc(LEVELS[i].goal)}</li>`).join('')}</ul>`, menu = `<h3>${w.ski}</h3>${items([...TREE.trunk, ...TREE.forks.flatMap(f => f.at)])}<h3>${w.board}</h3>${items([...ORDER2, FUN])}`;
  const words = x => {
    const l = LEVELS[x.lv], c = l.c[x.ch], subs = c.faults || c.drills || c.fun, one = s => para(s.t && s.name ? `${s.name}${w.sep}${s.t}` : s.t) + para(s.d) + (s.say || []).map((v, i) => para(`${v}${w.sep}${s.why[i]}`)).join('') + para(s.do) + para(s.fix && w.fix + s.fix) + para(s.up && w.up + s.up) + para(s.ok && w.ok + s.ok) + para(s.where && w.where + s.where);
    const whole = x.path !== PAGES.of(x.lv, x.ch, x.fi), text = subs ? (whole ? subs : [subs[x.fi]]).map(one).join('') : one(c.tiers?.[x.fi] || c);
    const pairs = whole ? [] : c.faults ? PAIRS.drillsFor(x) : c.drills ? PAIRS.faultsFor(x) : [], rel = pairs.length ? `<p>${c.faults ? w.drill : w.cure}${pairs.map(p => link(PAGES.of(p.lv, p.ch, p.fi), bare(name(p)))).join(w.and)}</p>` : '';
    return `<h2>${l.board ? w.board : w.ski}${w.ride}${esc(bare(name(x, whole)))}</h2>${text}${rel}<ul>${PAGES.list.filter(y => y.lv === x.lv && y !== x).map(y => `<li>${link(y.path, name(y, y.path !== PAGES.of(y.lv, y.ch, y.fi)).split(' · ')[0])}</li>`).join('')}</ul>`;
  };
  return { menu, words };
};
const TEXT = '<div id="mtext" aria-live="polite"></div>', MAP = '<div id="tree"></div>';
for (const t of [TEXT, MAP]) if (html.split(t).length !== 2) throw new Error(`index.html 里找不到放文字的地方：${t}`);
// 百度搜索资源平台的站点验证，只放首页。删了验证会失效
const BAIDU = '<meta name="baidu-site-verification" content="codeva-oVjCX5pTNC">\n', once = (text, from, to) => { if (text.split(from).length !== 2) throw new Error(`应该正好有一处：${from.slice(0, 60)}`); return text.replace(from, () => to); };
for (const [l, all, name, intro, hello] of [['zh', ZH, title, about, '双板和单板滑雪动作'], ['en', EN, titleEn, aboutEn, 'Ski and snowboard moves']]) {
  const en = l === 'en', { menu, words } = writer(all, l), shell = en ? once(html, '<html lang="zh-CN">', '<html lang="en">') : html;
  const page = (p, t, about, pic, text, top = '') => write(PAGES.at(p, l), once(once(once(once(shell, home, card(p, esc(t), esc(about), pic, en)), `<title>${title}</title>`, `${top}<title>${esc(t)}</title>`), TEXT, TEXT.replace('></div>', `>${text}</div>`)), MAP, `<div id="tree">${menu}</div>`));
  page('/', name, intro, en ? SITE + '/share/cover-en.jpg' : pic, `<h2>${hello}</h2>${para(intro)}`, en ? '' : BAIDU);
  for (const x of PAGES.list) { const t = PAGES.text(x, all.LEVELS, all.CHAPTERS, x.path !== PAGES.of(x.lv, x.ch, x.fi)); page(x.path, t.title, t.about, `${SITE}/share/lesson/${x.lv}.jpg`, words(x)); }
}
// 小测试的英文版
{
  let t = fs.readFileSync(path.join(out, 'test/index.html'), 'utf8'); const zh = ['你是哪种滑手？', '8 道题，看看你滑雪爱犯什么毛病'], en = ['What kind of skier are you?', '8 questions to find out what goes wrong in your skiing'], url = `${SITE}/test/`;
  t = once(t, `<meta property="og:url" content="${url}">`, `<link rel="canonical" href="${url}">${pair('/test/')}<meta property="og:locale" content="zh_CN"><meta property="og:url" content="${url}">`); fs.writeFileSync(path.join(out, 'test/index.html'), t);
  for (const [a, b] of [['<html lang="zh-CN">', '<html lang="en">'], [`<title>${zh[0]}`, `<title>${en[0]}`], [`name="description" content="${zh[1]}"`, `name="description" content="${en[1]}"`], [`og:title" content="${zh[0]}"`, `og:title" content="${en[0]}"`], [`og:description" content="${zh[1]}"`, `og:description" content="${en[1]}"`], ['canonical" href="' + url, `canonical" href="${SITE}/en/test/`], ['og:url" content="' + url, `og:url" content="${SITE}/en/test/`], ['zh_CN', 'en_US'], ['/share/test.jpg', '/share/test-en.jpg']]) t = once(t, a, b);
  write('/en/test', t);
}
for (const [from, to] of Object.entries(PAGES.OLD)) write(from, `<!doctype html><meta charset="utf-8"><title>MindSki</title><link rel="canonical" href="https://mindski.pro${to}"><meta http-equiv="refresh" content="0;url=${to}">`);

// 给搜索引擎的网址清单。旧网址和 /inbox/ 不放
fs.writeFileSync(path.join(out, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${['/', '/test/', ...PAGES.list.map(x => x.path)].flatMap(p => [p, '/en' + p]).map(p => `<url><loc>${SITE}${p}</loc></url>`).join('\n')}\n</urlset>\n`);
fs.writeFileSync(path.join(out, 'robots.txt'), 'User-agent: *\nAllow: /\n\nSitemap: https://mindski.pro/sitemap.xml\n');

// 统计：课程的中文名写进 stats.js；统计服务的脚本用固定版本，放在自己网站上
{
  const lessons = LEVELS.map(l => ({ name: (l.board ? '单板 ' : '') + l.name, parts: l.c.map((c, i) => ({ name: CHAPTERS[c.fun ? 7 : c.drills ? 6 : i], subs: (c.faults || c.drills || c.tiers || c.fun || []).map(x => x.name || x.t), steps: !!c.seq })) }));
  edit('inbox/index.html', [['MOVES = [];', `MOVES = ${JSON.stringify(LEVELS.map(l => (l.board ? '单板 ' : '') + l.name))};`]]);
  edit('stats.js', [['NAMES = null;', `NAMES = ${JSON.stringify({ lessons })};`]]);
  fs.writeFileSync(path.join(out, 'stats-sdk.js'), fs.readFileSync(path.join(root, 'node_modules/posthog-js/dist/array.js'), 'utf8').replace(/\n?\/\/# sourceMappingURL=.*\s*$/, '\n'));
}

// 网页只引用 a/ 里带指纹的文件：内容一变名字就变，手机可以一直用存下来的，再次打开不用逐个去问服务器。
// 挨着的几个脚本合成一个，少跑几趟；3D 库很少变，单独放。原来的文件也留着，给检查和还开着旧网页的人用
{
  const made = new Map(), file = p => fs.readFileSync(path.join(out, p)), a = path.join(out, 'a'); fs.mkdirSync(a);
  const put = (name, data) => { const [, n, x] = /^(.*)(\.\w+)$/.exec(name), f = `/a/${n}.${crypto.createHash('sha256').update(data).digest('hex').slice(0, 10)}${x}`; fs.writeFileSync(path.join(out, f), data); return f; };
  const once = (k, f) => made.get(k) || made.set(k, f()).get(k), stamp = p => once(p, () => put(p.slice(1).replace(/\//g, '-'), file(p)));
  const binary = stamp('/body.bin'), tag = f => `<script src="${f}"></script>`;
  const join = run => once(run, () => { const list = [...run.matchAll(/src="([^"]+)"/g)].map(m => m[1]); return put('site.js', list.map(p => file(p).toString().replace("fetch('/body.bin')", `fetch('${binary}')`)).join('\n;\n')); });
  for (const f of fs.readdirSync(out, { recursive: true }).filter(f => f.endsWith('.html'))) {
    const p = path.join(out, f), was = fs.readFileSync(p, 'utf8');
    const now = was.replace(/<script src="\/three\.min\.js"><\/script>/, m => m.replace('/three.min.js', stamp('/three.min.js')))
      .replace(/(?:<script src="\/(?!a\/)[^"]+\.js"><\/script>\s*?\n?){2,}/g, run => tag(join(run)) + '\n')
      .replace(/(<script src="|<link rel="preload" href="|url\()(\/(?!a\/)[\w./-]+\.(?:js|bin|woff2))/g, (m, pre, u) => pre + stamp(u));
    if (now !== was) fs.writeFileSync(p, now);
  }

  // 上线那一刻，有人手里还是旧网页。把线上现在用的文件也带上，留 7 天，旧网页照样能打开。list.json 记着每个文件最后一次在用的时间
  const site = SITE, day = 864e5, now = Date.now(), names = fs.readdirSync(a), list = Object.fromEntries(names.map(n => [n, now])), get = async u => { const r = await fetch(site + u, { signal: AbortSignal.timeout(15000) }); if (!r.ok) throw new Error(`${u} ${r.status}`); return r; };
  const good = n => /^[\w.-]+\.[0-9a-f]{10}\.(js|bin|woff2)$/.test(n); let kept = 0;
  if (!process.env.OFFLINE) try {
    const old = await get('/a/list.json').then(r => r.json()).catch(() => ({}));
    for (const u of ['/', '/test/']) for (const m of (await (await get(u + '?t=' + now)).text()).matchAll(/\/a\/([\w.-]+)/g)) old[m[1]] = now;
    await Promise.all(Object.entries(old).filter(([n, t]) => good(n) && !list[n] && now - t < 7 * day).sort((x, y) => y[1] - x[1]).slice(0, 60).map(async ([n, t]) => {
      try { const b = Buffer.from(await (await get('/a/' + n)).arrayBuffer()); if (crypto.createHash('sha256').update(b).digest('hex').slice(0, 10) !== n.split('.').at(-2)) throw new Error(n + ' 内容不对'); fs.writeFileSync(path.join(a, n), b); list[n] = t; kept++; } catch (e) { console.warn('旧文件没留住：' + e.message); }
    }));
  } catch (e) { console.warn('没连上线上网站，这次不带旧文件：' + e.message); }
  fs.writeFileSync(path.join(a, 'list.json'), JSON.stringify(list)); console.log(`带上 ${kept} 个线上旧文件`);
}

console.log(`已生成 dist/，${PAGES.list.length} 个课程网址`);
