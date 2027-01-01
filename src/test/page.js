// 测试页的界面和结果图。结果图在手机上当场画成一张 JPG，长按就能存
const $ = id => document.getElementById(id), SITE = () => `https://mindski.pro${lang === 'en' ? '/en' : ''}/test/`; // 英文的网址多一个 /en，发出去标题也是英文
const QR = "M0 0h1v1h-1zM1 0h1v1h-1zM2 0h1v1h-1zM3 0h1v1h-1zM4 0h1v1h-1zM5 0h1v1h-1zM6 0h1v1h-1zM9 0h1v1h-1zM10 0h1v1h-1zM11 0h1v1h-1zM12 0h1v1h-1zM14 0h1v1h-1zM16 0h1v1h-1zM18 0h1v1h-1zM19 0h1v1h-1zM20 0h1v1h-1zM21 0h1v1h-1zM22 0h1v1h-1zM23 0h1v1h-1zM24 0h1v1h-1zM0 1h1v1h-1zM6 1h1v1h-1zM10 1h1v1h-1zM12 1h1v1h-1zM13 1h1v1h-1zM15 1h1v1h-1zM18 1h1v1h-1zM24 1h1v1h-1zM0 2h1v1h-1zM2 2h1v1h-1zM3 2h1v1h-1zM4 2h1v1h-1zM6 2h1v1h-1zM8 2h1v1h-1zM9 2h1v1h-1zM15 2h1v1h-1zM18 2h1v1h-1zM20 2h1v1h-1zM21 2h1v1h-1zM22 2h1v1h-1zM24 2h1v1h-1zM0 3h1v1h-1zM2 3h1v1h-1zM3 3h1v1h-1zM4 3h1v1h-1zM6 3h1v1h-1zM8 3h1v1h-1zM9 3h1v1h-1zM12 3h1v1h-1zM13 3h1v1h-1zM14 3h1v1h-1zM15 3h1v1h-1zM16 3h1v1h-1zM18 3h1v1h-1zM20 3h1v1h-1zM21 3h1v1h-1zM22 3h1v1h-1zM24 3h1v1h-1zM0 4h1v1h-1zM2 4h1v1h-1zM3 4h1v1h-1zM4 4h1v1h-1zM6 4h1v1h-1zM8 4h1v1h-1zM9 4h1v1h-1zM13 4h1v1h-1zM16 4h1v1h-1zM18 4h1v1h-1zM20 4h1v1h-1zM21 4h1v1h-1zM22 4h1v1h-1zM24 4h1v1h-1zM0 5h1v1h-1zM6 5h1v1h-1zM8 5h1v1h-1zM9 5h1v1h-1zM13 5h1v1h-1zM14 5h1v1h-1zM15 5h1v1h-1zM18 5h1v1h-1zM24 5h1v1h-1zM0 6h1v1h-1zM1 6h1v1h-1zM2 6h1v1h-1zM3 6h1v1h-1zM4 6h1v1h-1zM5 6h1v1h-1zM6 6h1v1h-1zM8 6h1v1h-1zM10 6h1v1h-1zM12 6h1v1h-1zM14 6h1v1h-1zM16 6h1v1h-1zM18 6h1v1h-1zM19 6h1v1h-1zM20 6h1v1h-1zM21 6h1v1h-1zM22 6h1v1h-1zM23 6h1v1h-1zM24 6h1v1h-1zM8 7h1v1h-1zM10 7h1v1h-1zM12 7h1v1h-1zM14 7h1v1h-1zM16 7h1v1h-1zM0 8h1v1h-1zM2 8h1v1h-1zM3 8h1v1h-1zM4 8h1v1h-1zM5 8h1v1h-1zM6 8h1v1h-1zM10 8h1v1h-1zM12 8h1v1h-1zM13 8h1v1h-1zM18 8h1v1h-1zM19 8h1v1h-1zM20 8h1v1h-1zM21 8h1v1h-1zM22 8h1v1h-1zM0 9h1v1h-1zM7 9h1v1h-1zM8 9h1v1h-1zM11 9h1v1h-1zM12 9h1v1h-1zM13 9h1v1h-1zM19 9h1v1h-1zM23 9h1v1h-1zM0 10h1v1h-1zM2 10h1v1h-1zM6 10h1v1h-1zM7 10h1v1h-1zM8 10h1v1h-1zM12 10h1v1h-1zM13 10h1v1h-1zM14 10h1v1h-1zM15 10h1v1h-1zM16 10h1v1h-1zM19 10h1v1h-1zM21 10h1v1h-1zM23 10h1v1h-1zM24 10h1v1h-1zM0 11h1v1h-1zM4 11h1v1h-1zM5 11h1v1h-1zM9 11h1v1h-1zM14 11h1v1h-1zM15 11h1v1h-1zM17 11h1v1h-1zM18 11h1v1h-1zM19 11h1v1h-1zM20 11h1v1h-1zM24 11h1v1h-1zM0 12h1v1h-1zM1 12h1v1h-1zM3 12h1v1h-1zM4 12h1v1h-1zM6 12h1v1h-1zM7 12h1v1h-1zM9 12h1v1h-1zM12 12h1v1h-1zM13 12h1v1h-1zM14 12h1v1h-1zM17 12h1v1h-1zM18 12h1v1h-1zM20 12h1v1h-1zM22 12h1v1h-1zM23 12h1v1h-1zM24 12h1v1h-1zM0 13h1v1h-1zM2 13h1v1h-1zM3 13h1v1h-1zM4 13h1v1h-1zM8 13h1v1h-1zM9 13h1v1h-1zM10 13h1v1h-1zM14 13h1v1h-1zM16 13h1v1h-1zM19 13h1v1h-1zM21 13h1v1h-1zM23 13h1v1h-1zM0 14h1v1h-1zM2 14h1v1h-1zM4 14h1v1h-1zM6 14h1v1h-1zM8 14h1v1h-1zM9 14h1v1h-1zM10 14h1v1h-1zM11 14h1v1h-1zM12 14h1v1h-1zM14 14h1v1h-1zM15 14h1v1h-1zM16 14h1v1h-1zM17 14h1v1h-1zM19 14h1v1h-1zM20 14h1v1h-1zM21 14h1v1h-1zM23 14h1v1h-1zM24 14h1v1h-1zM0 15h1v1h-1zM3 15h1v1h-1zM7 15h1v1h-1zM9 15h1v1h-1zM11 15h1v1h-1zM19 15h1v1h-1zM20 15h1v1h-1zM24 15h1v1h-1zM0 16h1v1h-1zM5 16h1v1h-1zM6 16h1v1h-1zM8 16h1v1h-1zM10 16h1v1h-1zM11 16h1v1h-1zM12 16h1v1h-1zM13 16h1v1h-1zM14 16h1v1h-1zM16 16h1v1h-1zM17 16h1v1h-1zM18 16h1v1h-1zM19 16h1v1h-1zM20 16h1v1h-1zM22 16h1v1h-1zM8 17h1v1h-1zM10 17h1v1h-1zM12 17h1v1h-1zM15 17h1v1h-1zM16 17h1v1h-1zM20 17h1v1h-1zM21 17h1v1h-1zM0 18h1v1h-1zM1 18h1v1h-1zM2 18h1v1h-1zM3 18h1v1h-1zM4 18h1v1h-1zM5 18h1v1h-1zM6 18h1v1h-1zM9 18h1v1h-1zM10 18h1v1h-1zM14 18h1v1h-1zM16 18h1v1h-1zM18 18h1v1h-1zM20 18h1v1h-1zM22 18h1v1h-1zM23 18h1v1h-1zM24 18h1v1h-1zM0 19h1v1h-1zM6 19h1v1h-1zM8 19h1v1h-1zM11 19h1v1h-1zM14 19h1v1h-1zM16 19h1v1h-1zM20 19h1v1h-1zM21 19h1v1h-1zM23 19h1v1h-1zM24 19h1v1h-1zM0 20h1v1h-1zM2 20h1v1h-1zM3 20h1v1h-1zM4 20h1v1h-1zM6 20h1v1h-1zM8 20h1v1h-1zM11 20h1v1h-1zM12 20h1v1h-1zM13 20h1v1h-1zM14 20h1v1h-1zM15 20h1v1h-1zM16 20h1v1h-1zM17 20h1v1h-1zM18 20h1v1h-1zM19 20h1v1h-1zM20 20h1v1h-1zM22 20h1v1h-1zM0 21h1v1h-1zM2 21h1v1h-1zM3 21h1v1h-1zM4 21h1v1h-1zM6 21h1v1h-1zM8 21h1v1h-1zM10 21h1v1h-1zM11 21h1v1h-1zM12 21h1v1h-1zM14 21h1v1h-1zM16 21h1v1h-1zM17 21h1v1h-1zM18 21h1v1h-1zM20 21h1v1h-1zM21 21h1v1h-1zM22 21h1v1h-1zM23 21h1v1h-1zM24 21h1v1h-1zM0 22h1v1h-1zM2 22h1v1h-1zM3 22h1v1h-1zM4 22h1v1h-1zM6 22h1v1h-1zM8 22h1v1h-1zM9 22h1v1h-1zM12 22h1v1h-1zM13 22h1v1h-1zM15 22h1v1h-1zM21 22h1v1h-1zM22 22h1v1h-1zM24 22h1v1h-1zM0 23h1v1h-1zM6 23h1v1h-1zM10 23h1v1h-1zM14 23h1v1h-1zM16 23h1v1h-1zM17 23h1v1h-1zM18 23h1v1h-1zM19 23h1v1h-1zM20 23h1v1h-1zM21 23h1v1h-1zM24 23h1v1h-1zM0 24h1v1h-1zM1 24h1v1h-1zM2 24h1v1h-1zM3 24h1v1h-1zM4 24h1v1h-1zM5 24h1v1h-1zM6 24h1v1h-1zM8 24h1v1h-1zM13 24h1v1h-1zM14 24h1v1h-1zM18 24h1v1h-1zM19 24h1v1h-1zM20 24h1v1h-1zM21 24h1v1h-1zM22 24h1v1h-1zM23 24h1v1h-1zM24 24h1v1h-1z", QN = 25, MARK = ["M36 13H63.2A8.75 8.75 0 0 1 63.2 30.5H21.8A8.75 8.75 0 0 0 21.8 48H83.2A8.75 8.75 0 0 1 83.2 65.5H22.8A8.75 8.75 0 0 0 22.8 83H50", "M50 83H66C76 83 82 87 88 94"];
const store = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) { } } };
let lang = /^\/en(\/|$)/.test(location.pathname) ? 'en' : store.get('naohua-language') || (/^zh/i.test(navigator.language || 'zh') ? 'zh' : 'en');
const T = {
  title: L('你是哪种滑手？', 'What kind of skier are you?'), sub: L('8 道题，1 分钟', '8 questions, 1 minute'), start: L('开始', 'Start'),
  from: L('朋友是“%”，你呢？', 'Your friend is "%". You?'), back: L('上一题', 'Back'), other: L('English', '中文'),
  wx: L('发微信', 'With QR code'), sq: L('发小红书、抖音', 'No QR code'), save: L('保存图片', 'Save image'), copy: L('复制链接', 'Copy link'),
  hold: L('长按图片保存', 'Press and hold to save'), tipSq: L('这张不带二维码', 'No QR code on this one'),
  copied: L('已复制', 'Copied'), noCopy: L('长按复制链接', 'Press and hold to copy'), right: L('右键保存图片', 'Right-click to save'), close: L('关闭', 'Close'), saved: L('已保存', 'Saved'),
  why: L('毛病在哪', 'The problem'), whyGood: L('好在哪', 'What you do well'), fix: L('怎么改', 'The fix'), fixGood: L('再难点', 'Next step'), see: L('看 3D 对比', 'See it in 3D'), again: L('再测一次', 'Again'),
  rare: L('隐藏款', 'Hidden result'), kind: L('你是哪种滑手', 'What kind of skier are you?'), pal: L('最佳雪搭子', 'Best ski buddy'), scan: L('扫码测你的', 'Scan for yours'), mine: L('我是“%”，你是哪种滑手？', 'I\'m "%". What kind of skier are you?'),
};
const t = (k, v) => (typeof k === 'string' ? T[k] : k)[lang].replace('%', () => v);
const inApp = /MicroMessenger|aweme|NewsArticle|xhs|discover\//i.test(navigator.userAgent); // 微信、抖音、小红书里不能下载，只能长按
const friend = new URLSearchParams(location.search).get('t'); let at = 0, picks = [], who = '', shape = 'wx';
const art = k => `art/${k}.jpg`;
const show = id => { for (const s of ['intro', 'ask', 'end']) $(s).hidden = s !== id; scrollTo(0, 0); };
const enter = e => { e.classList.remove('in'); void e.offsetWidth; e.classList.add('in'); };

const place = rest => (/\/test(\/|$)/.test(location.pathname) ? new URL(SITE()).pathname : location.pathname) + rest; // 网址跟着语言换
function intro() {
  const f = Object.hasOwn(TYPES, friend || '') && TYPES[friend]; document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en'; document.title = t('title');
  $('from').hidden = !f; if (f) $('from').textContent = t('from', t(f.name)); $('title').innerHTML = lang === 'zh' ? '你是哪种<br>滑手？' : t('title'); $('sub').textContent = t('sub'); $('start').textContent = t('start'); $('lang').textContent = t('other');
  document.querySelectorAll('.brand').forEach(a => { a.href = lang === 'en' ? '/en/' : '/'; }); try { history.replaceState(null, '', place(location.search + location.hash)); } catch (e) { }
  show('intro');
}
const way = (() => { let d = 'M10 23'; for (let i = 0; i < 8; i++) { const x = 10 + i * 85; d += `C${x + 28} ${i % 2 ? 48 : -2} ${x + 57} ${i % 2 ? 48 : -2} ${x + 85} 23`; } return d; })();
$('run').innerHTML = `<path class="way" d="${way}" vector-effect="non-scaling-stroke"/><path class="done" d="${way}" pathLength="8" stroke-dasharray="8 20" vector-effect="non-scaling-stroke"/>`;
function ask() {
  const { q, a } = QUIZ[at]; show('ask'); $('back').textContent = t('back'); $('num').textContent = `${at + 1} / ${QUIZ.length}`; $('q').textContent = t(q);
  $('run').querySelector('.done').style.strokeDashoffset = 8 - at - .5;
  $('opts').innerHTML = a.map(([x], i) => `<button data-i="${i}">${t(x)}</button>`).join(''); enter($('opts')); $('q').focus({ preventScroll: true });
}
let hop = 0; // 选完到换题之间的短暂停顿，这时点“上一题”要取消换题
$('opts').onclick = e => {
  const b = e.target.closest('button'); if (!b || $('opts').querySelector('.on')) return; b.classList.add('on'); picks[at] = +b.dataset.i; picks.length = at + 1;
  window.track?.('quiz_answered', { question: at + 1 }); hop = setTimeout(() => { if (++at < QUIZ.length) ask(); else { result(judge(picks)); window.track?.('quiz_finished', { result: TYPES[who].name.zh, friend: friend ? 'yes' : 'no' }); } }, 240);
};
$('back').onclick = () => { clearTimeout(hop); if (at) { at--; ask(); } else intro(); };
$('start').onclick = $('again').onclick = () => { window.track?.('quiz_started'); at = 0; picks = []; ask(); };
$('lang').onclick = () => { lang = lang === 'zh' ? 'en' : 'zh'; store.set('naohua-language', lang); intro(); };

const load = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
async function draw(k, kind) { // wx：1080×1640，下面带雪搭子和二维码；sq：1080×1440，只有画面
  const y = TYPES[k], dark = k === 'legend', H = kind === 'wx' ? 1640 : 1440, c = document.createElement('canvas'), g = c.getContext('2d'); c.width = 1080; c.height = H;
  const texts = t(y.name) + t(y.line) + t(TYPES[y.pal].name) + t(y.bond) + t('rare') + t('kind') + t('pal') + t('scan') + 'MindSki';
  const [img] = await Promise.all([load(art(k)), document.fonts.load('80px Head', texts), document.fonts.load('500 40px Text', texts), document.fonts.load('700 40px Text', texts)]);
  const ink = dark ? '#fff' : '#0a1222', put = (s, x, yy, font, color, align = 'left') => { g.font = font; g.fillStyle = color; g.textAlign = align; g.fillText(s, x, yy); };
  const text = (w, s) => `${w} ${s}px Text,"PingFang SC",sans-serif`, head = s => `${s}px Head,"PingFang SC",sans-serif`, fit = (s, w, size) => { g.font = head(size); return Math.min(size, Math.floor(size * w / g.measureText(s).width)); };
  g.drawImage(img, 0, 0, 1080, 1440);
  const f = g.createLinearGradient(0, 0, 0, 560), base = dark ? '20,40,92' : '232,235,244'; f.addColorStop(0, `rgba(${base},${dark ? .85 : .92})`); f.addColorStop(.6, `rgba(${base},${dark ? .6 : .7})`); f.addColorStop(1, `rgba(${base},0)`); g.fillStyle = f; g.fillRect(0, 0, 1080, 560);
  const mark = (x, yy, s, color) => { g.save(); g.translate(x, yy); g.scale(s / 100, s / 100); g.lineWidth = 10; g.lineCap = 'round'; MARK.forEach((d, i) => { g.strokeStyle = i ? '#ff6a45' : color; g.stroke(new Path2D(d)); }); g.restore(); };
  mark(64, 58, 58, ink); put('MindSki', 138, 101, text(700, 38), ink); put(t('kind'), 1016, 100, text(500, 32), ink, 'right');
  const gold = (x0, y0, x1, y1) => { const q = g.createLinearGradient(x0, y0, x1, y1); [[0, '#fff1bd'], [.18, '#e2aa3e'], [.34, '#fff8dc'], [.5, '#c98a22'], [.66, '#ffe9a3'], [.82, '#b87a1c'], [1, '#fff1bd']].forEach(([a, c]) => q.addColorStop(a, c)); return q; };
  const s = fit(t(y.name), 930, 206); if (dark) { g.shadowColor = 'rgba(10,18,50,.55)'; g.shadowBlur = 24; } put(t(y.name), 58, 170 + s * .92, head(s), dark ? gold(58, 150, 900, 420) : ink); g.shadowBlur = 0; g.shadowColor = 'transparent';
  const words = lang === 'zh' ? [...t(y.line)] : t(y.line).split(/(?<= )/), rows = ['']; g.font = text(500, 44); for (const w of words) { if (g.measureText(rows.at(-1) + w).width > 930) rows.push(''); rows[rows.length - 1] += w; }
  rows.forEach((r, i) => put(r, 66, 170 + s * .92 + 88 + i * 60, text(500, 44), ink));
  if (dark) { // 隐藏款的标记
    const yy = 170 + s * .92 + 88 + rows.length * 60 - 20, f1 = text(700, 32); g.font = f1; const w = g.measureText(t('rare')).width + 56; g.fillStyle = gold(66, yy, 66 + w, yy + 58); g.beginPath(); g.roundRect ? g.roundRect(66, yy, w, 58, 29) : g.rect(66, yy, w, 58); g.fill(); put(t('rare'), 94, yy + 41, f1, '#2a1a02');
  }
  if (kind === 'wx') {
    g.fillStyle = '#0a1222'; g.fillRect(0, 1420, 1080, 220); const p = t(TYPES[y.pal].name);
    put(t('pal'), 64, 1480, text(500, 28), '#aebbd6'); put(p, 62, 1548, head(fit(p, 640, 62)), '#ff8a69'); const b = t(y.bond); g.font = text(500, 30); const z = Math.min(30, 30 * 690 / g.measureText(b).width); put(b, 64, 1600, text(500, z), '#fff');
    g.fillStyle = '#fff'; g.beginPath(); const up = dark ? 12 : 0; g.roundRect ? g.roundRect(862, 1442 - up, 154, 154, 12) : g.rect(862, 1442 - up, 154, 154); g.fill(); g.save(); g.translate(873, 1453 - up); g.scale(132 / QN, 132 / QN); g.fillStyle = '#0a1222'; g.fill(new Path2D(QR)); g.restore(); put(t('scan'), 939, 1625 - up * 1.4, text(500, 22), '#aebbd6', 'center');
  }
  if (dark) { // 金边：外面一圈宽的，里面一条细线，边上几处闪光
    const ring = (o, r, w) => { g.lineWidth = w; g.strokeStyle = gold(0, 0, 1080, H); g.beginPath(); g.roundRect ? g.roundRect(o, o, 1080 - o * 2, H - o * 2, r) : g.rect(o, o, 1080 - o * 2, H - o * 2); g.stroke(); };
    g.fillStyle = gold(0, 0, 1080, H); g.beginPath(); g.rect(0, 0, 1080, H); g.roundRect ? g.roundRect(16, 16, 1048, H - 32, 38) : g.rect(16, 16, 1048, H - 32); g.fill('evenodd'); ring(26, 30, 2.5);
    for (const [x, yy, r] of [[1040, 210, 46], [1060, 300, 20], [22, H * .62, 34], [820, 20, 24], [640, H - 14, 26]]) { const k = g.createRadialGradient(x, yy, 0, x, yy, r); k.addColorStop(0, '#fff'); k.addColorStop(.35, '#fff3c8'); k.addColorStop(1, 'rgba(255,225,140,0)'); g.fillStyle = k; g.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, q = i % 2 ? r * .12 : r; g.lineTo(x + Math.cos(a) * q, yy + Math.sin(a) * q); } g.closePath(); g.fill(); }
  }
  return c.toDataURL('image/jpeg', .9);
}
let job = 0; const pic = {};
async function paint() {
  const id = ++job, key = who + shape + lang; document.querySelectorAll('.pick button').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === shape)); $('card').className = shape; $('foil').className = who === 'legend' ? 'rare' : '';
  $('tip').textContent = shape === 'sq' ? t('tipSq') : matchMedia('(pointer:coarse)').matches ? t('hold') : ''; pic[key] ||= await draw(who, shape); if (id === job) $('card').src = pic[key];
}
const mine = () => `${SITE()}?t=${who}`;
function result(k) {
  who = k; const y = TYPES[k], good = SKILLED.includes(k); shape = 'wx'; $('card').removeAttribute('src'); $('card').alt = `${t(y.name)}。${t(y.line)}`;
  $('whyT').textContent = t(good ? 'whyGood' : 'why'); $('why').textContent = t(y.why); $('fixT').textContent = t(good ? 'fixGood' : 'fix'); $('fix').textContent = t(y.fix); $('see').textContent = t(y.see || 'see'); $('see').href = (lang === 'en' ? '/en' : '') + y.lesson;
  $('again').textContent = t('again'); $('save').textContent = t('save'); $('copy').textContent = t('copy'); document.querySelectorAll('.pick button').forEach(b => b.textContent = t(b.dataset.k));
  document.title = t('mine', t(y.name)); try { history.replaceState(null, '', place(`?t=${k}`)); } catch (e) { } // 从微信右上角转发时，标题和链接都带上结果
  show('end'); paint(); enter($('end'));
}
document.querySelector('.pick').onclick = e => { const b = e.target.closest('button'); if (b) { shape = b.dataset.k; paint(); } };
// 结果写在按钮上：手机上按钮下面那行字会被底栏挡住，看着像没反应
let wait = 0; const said = (id, k) => { $(id).textContent = t(k); $('tip').textContent = t(k); clearTimeout(wait); wait = setTimeout(() => { $('save').textContent = t('save'); $('copy').textContent = t('copy'); }, 2200); };
const touch = matchMedia('(pointer:coarse)').matches;
const sheet = url => { // 存不了、复制不了时，弹出大图或链接，让人自己长按
  $('sheetT').textContent = t(url ? 'noCopy' : touch ? 'hold' : 'right'); $('big').hidden = !!url; $('url').hidden = !url; $('close').textContent = t('close'); if (url) $('url').textContent = url; else { $('big').src = $('card').src; $('big').alt = $('card').alt; } $('sheet').showModal();
};
$('close').onclick = () => $('sheet').close(); $('sheet').onclick = e => { if (e.target === $('sheet')) $('sheet').close(); };
$('save').onclick = async () => {
  const src = $('card').src; if (!src) return; const count = () => window.track?.('quiz_shared', { how: '保存图片', result: TYPES[who].name.zh });
  if (!inApp && touch) {
    const bin = atob(src.split(',')[1]), file = new File([Uint8Array.from(bin, c => c.charCodeAt(0))], `MindSki-${who}.jpg`, { type: 'image/jpeg' });
    if (navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file] }); count(); return; } catch (e) { if (e.name === 'AbortError') return; } }
  }
  if (inApp || touch || self !== top) { sheet(); return count(); }
  const a = document.createElement('a'); a.href = src; a.download = `MindSki-${who}.jpg`; a.click(); count(); said('save', 'saved');
};
$('copy').onclick = async () => {
  const s = `${t('mine', t(TYPES[who].name))} ${mine()}`, a = document.createElement('textarea'); let ok = false;
  a.value = s; a.readOnly = true; a.style.cssText = 'position:fixed;top:0;opacity:0;font-size:16px'; document.body.append(a); a.select(); a.setSelectionRange(0, s.length); try { ok = document.execCommand('copy'); } catch (e) { } a.remove(); $('copy').focus({ preventScroll: true });
  // 有的 App 里 writeText 一直不回话，最多等 0.8 秒
  if (!ok) ok = await Promise.race([Promise.resolve().then(() => navigator.clipboard.writeText(s)).then(() => true, () => false), new Promise(r => setTimeout(r, 800, false))]);
  if (ok) { window.track?.('quiz_shared', { how: '复制链接', result: TYPES[who].name.zh }); said('copy', 'copied'); } else sheet(mine());
};
window.__quiz = { result, draw }; intro();
