// 分享：把正在看的这一课、这个错误或这个练习发给别人。手机调系统分享；微信里网页调不起分享，就指给人看右上角的“···”；电脑和其他情况复制链接
// 手机上点分享先出两项：发给朋友、添加到主屏幕。安卓能直接弹安装就弹；苹果不让网页代劳，按系统版本画出步骤；微信、抖音里加不了，先请人用浏览器打开
// 已经从主屏幕打开的，不再出这两项，直接分享。mindski.pro/#add 会直接打开步骤
(() => {
  const words = {
    zh: { copied: '链接已复制', no: '长按复制', wx: '点右上角<i>···</i>发给朋友', wxToo: '也可以直接粘贴，链接已复制',
      send: '发给朋友', home: '添加到主屏幕', why: '点图标就开，全屏看', close: '关闭', put: '添加', added: '已添加到主屏幕', out: '点右上角<i>···</i>用浏览器打开', outToo: '打开后再点分享，就能添加。链接也复制好了',
      ios: { 27: ['点地址栏左边的 {menu}，再点 {up} 共享', '点 {down} 展开，点*添加到主屏幕* {plus}'], 26: ['点地址栏旁边的 {dots}，再点 {up} 共享', '点 {down} 展开，点*添加到主屏幕* {plus}'], old: ['点浏览器底部的 {up}', '往下找，点*添加到主屏幕* {plus}'], top: ['点浏览器右上角的 {up}', '往下找，点*添加到主屏幕* {plus}'] },
      last: '点右上角的*添加*', see: '屏幕上直接有 {up} 的，点它就行', droid: ['点浏览器的菜单 {more}', '点*添加到主屏幕*', '点*添加*或*安装*'] },
    en: { copied: 'Link copied', no: 'Press and hold to copy', wx: 'Tap<i>···</i>to share', wxToo: 'Or paste it. Link copied',
      send: 'Send to a friend', home: 'Add to Home Screen', why: 'Opens full screen, one tap', close: 'Close', put: 'Add', added: 'Added to Home Screen', out: 'Tap<i>···</i>and open in your browser', outToo: 'Then tap Share again to add it. Link copied too',
      ios: { 27: ['Tap {menu} left of the address bar, then {up} Share', 'Tap {down} for more, then *Add to Home Screen* {plus}'], 26: ['Tap {dots} by the address bar, then {up} Share', 'Tap {down} for more, then *Add to Home Screen* {plus}'], old: ['Tap {up} at the bottom of the browser', 'Scroll down, tap *Add to Home Screen* {plus}'], top: ['Tap {up} at the top right', 'Scroll down, tap *Add to Home Screen* {plus}'] },
      last: 'Tap *Add* at the top right', see: 'If you already see {up}, just tap it', droid: ['Open the browser menu {more}', 'Tap *Add to Home screen*', 'Tap *Add* or *Install*'] },
  };
  const w = () => words[document.documentElement.lang.startsWith('zh') ? 'zh' : 'en'], b = document.getElementById('mshare');
  const UA = navigator.userAgent, wx = /MicroMessenger/i.test(UA), inApp = wx || /aweme|NewsArticle|xhsdiscover|discover\/|Weibo|QQ\/|FBAN|FBAV|Instagram|musical_ly/i.test(UA);
  const ios = /iPhone|iPod|iPad/.test(UA) || /Macintosh/.test(UA) && navigator.maxTouchPoints > 1, pad = ios && !/iPhone|iPod/.test(UA), touch = ios || matchMedia('(pointer:coarse)').matches;
  const app = navigator.standalone === true || matchMedia('(display-mode:standalone)').matches; // 是不是从主屏幕打开的
  // iOS 26 起 Safari 不再报真实的系统版本，看 Version/。其他浏览器（CriOS、EdgiOS、FxiOS）的分享按钮都在地址栏附近，说法用右上角那一套
  const kind = () => { if (pad || /CriOS|EdgiOS|FxiOS/.test(UA)) return 'top'; const v = +(/Version\/(\d+)/.exec(UA) || [])[1]; return v >= 27 ? 27 : v === 26 ? 26 : 'old'; };
  const track = (name, props) => typeof window.track === 'function' && window.track(name, props);
  document.head.insertAdjacentHTML('beforeend', `<style>
#shs{position:fixed;z-index:60;max-width:min(320px,calc(100vw - 28px));padding:11px 16px;border-radius:14px;background:#0a1222;color:#fff;font-size:15px;line-height:1.4;box-shadow:0 8px 28px #050b1a66;opacity:0;transform:translateY(-6px);transition:opacity .2s,transform .2s;pointer-events:none}#shs.on{opacity:1;transform:none}#shs a{display:block;color:#fff;word-break:break-all;-webkit-user-select:text;user-select:text;-webkit-touch-callout:default}#shs:has(a).on{pointer-events:auto}
#shw{position:fixed;inset:0;width:100%;height:100%;max-width:none;max-height:none;margin:0;padding:18px 26px 0 40px;border:0;background:#0a1222d9;color:#fff;text-align:right}#shw::backdrop{background:none}#shw[open]{animation:shw .2s}#shw:focus{outline:0}#shw svg{display:block;margin:0 0 10px auto}#shw p{margin:0}#shw .big{font-size:24px;font-weight:700;line-height:1.35}#shw i{margin:0 .1em 0 .3em;font-style:normal;letter-spacing:.06em;font-family:system-ui,sans-serif}#shw .too{margin-top:8px;font-size:15px;color:#dce6f6}@keyframes shw{from{opacity:0}}
#shm{--ink:#0a1222;position:fixed;inset:auto 0 0;width:100%;max-width:none;max-height:100%;margin:0;padding:10px 14px max(14px,env(safe-area-inset-bottom));border:0;border-radius:26px 26px 0 0;background:#f3f5fb;color:var(--ink);color-scheme:light;overflow:auto;overscroll-behavior:contain;box-shadow:0 -20px 60px #050b1a66;font-size:16px;line-height:1.45}#shm::backdrop{background:#0a122299}#shm[open]{animation:shm .3s cubic-bezier(.2,.75,.25,1)}@keyframes shm{from{transform:translateY(40px);opacity:0}}
#shm *{box-sizing:border-box}#shm:focus,#shm h2:focus{outline:0}#shm button{color:var(--ink)!important}#shm .it{display:grid;grid-template-columns:52px minmax(0,1fr);align-items:center;gap:14px;width:100%;min-height:76px;padding:10px 6px;text-align:left}#shm .it+.it{border-top:1px solid #d5dbea}#shm .it b,#shm .hd h2{display:block;font-size:18px;font-weight:700;line-height:1.3}#shm small{display:block;font-weight:400;margin-top:2px;font-size:14px;line-height:1.4;color:#4a5673}#shm .ic{width:52px;height:52px;border-radius:12px;display:grid;place-items:center;background:var(--ink);color:#fff}#shm .up{background:#dfe4f0;color:var(--ink)}
#shm .hd{display:grid;grid-template-columns:52px minmax(0,1fr) 44px;align-items:center;gap:14px;padding:6px 0 10px 6px}#shm .hd h2{margin:0}#shm .x{width:44px;height:44px;display:grid;place-items:center}#shm ol{list-style:none;margin:0;padding:4px 0 0;counter-reset:n}#shm li{counter-increment:n;display:grid;grid-template-columns:28px minmax(0,1fr);gap:12px;align-items:center;min-height:66px;padding:10px 14px;margin-bottom:8px;border-radius:16px;background:#fff;font-weight:500}#shm li::before{content:counter(n);width:28px;height:28px;border-radius:50%;display:grid;place-items:center;background:#ff6a45;font:700 15px/1 var(--num,inherit)}
#shm .k{display:inline-grid;place-items:center;width:30px;height:30px;margin:0 1px;border-radius:9px;background:#e4e9f4;vertical-align:middle}#shm li b{font-weight:700}#shm .bar{grid-column:1/-1;display:flex;align-items:center;gap:8px;height:52px;margin:2px -6px -2px;padding:0 8px;border-radius:14px;background:#e4e9f4}#shm .bar span{flex:1;display:flex;align-items:center;height:38px;padding:0 2px;border-radius:19px;background:#fff;font-size:14px}#shm .bar em{flex:1;text-align:center;font-style:normal;font-weight:400;color:#4a5673}#shm .bar i{flex:none;width:34px;height:34px;display:grid;place-items:center;border-radius:50%}#shm .bar svg{width:20px;height:20px}#shm .five{justify-content:space-between;padding:0 12px}#shm .bar .dim{color:#8a94ac}#shm .bar .hot{background:#fff;box-shadow:0 0 0 2.5px #ff6a45}#shm .k svg{width:19px;height:19px}#shm .see{margin:4px 6px 2px;font-size:14px;color:#4a5673}#shm .see:empty{display:none}#shm .put{width:100%;min-height:54px;margin:4px 0 2px;border-radius:16px;background:#ff6a45;font-size:17px;font-weight:700}
@media(min-width:700px) and (min-height:521px){#shm{inset:0;margin:auto;width:440px;height:max-content;padding:16px 20px 20px;border-radius:24px}}
@media(prefers-reduced-motion:reduce){#shm[open]{animation:none}#shs{transition:none}#shw[open]{animation:none}}
</style>`);
  const note = document.createElement('div'); note.id = 'shs'; note.setAttribute('role', 'status'); document.body.append(note); let timer = 0;
  const hide = () => note.classList.remove('on');
  const say = (text, url) => {
    note.textContent = text; if (url) note.append(Object.assign(document.createElement('a'), { href: url, textContent: url, onclick: e => e.preventDefault() }));
    const r = b.getBoundingClientRect(); note.style.top = r.bottom + 8 + 'px'; note.style.right = Math.max(14, innerWidth - r.right) + 'px'; note.classList.add('on'); clearTimeout(timer); if (!url) timer = setTimeout(hide, 2200);
  };
  addEventListener('pointerdown', e => { if (!e.target.closest('#shs,#mshare')) hide(); });
  const copy = async s => {
    try { await navigator.clipboard.writeText(s); return true; } catch (e) { }
    const a = document.createElement('textarea'); a.value = s; a.readOnly = true; a.style.cssText = 'position:fixed;top:0;opacity:0;font-size:16px'; document.body.append(a); a.select(); a.setSelectionRange(0, s.length); let ok = false; try { ok = document.execCommand('copy'); } catch (e) { } a.remove(); b.focus({ preventScroll: true }); return ok;
  };
  const guide = async (s, big = w().wx, too = w().wxToo) => { // 先打开提示再复制，复制慢也不会让人觉得没反应
    let d = document.getElementById('shw'); if (!d) { d = document.createElement('dialog'); d.id = 'shw'; d.tabIndex = -1; d.setAttribute('aria-labelledby', 'shwt'); d.onclick = () => d.close(); d.onkeydown = e => e.stopPropagation(); document.body.append(d); }
    d.innerHTML = `<svg width="76" height="84" viewBox="0 0 76 84" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 80C14 44 34 20 66 8M48 5l19 3-9 17"/></svg><p class="big" id="shwt">${big}</p><p class="too"></p>`; d.showModal(); const ok = await copy(s); d.querySelector('.too').textContent = ok ? too : '';
  };
  const send = async () => {
    const url = 'https://mindski.pro' + location.pathname, title = document.title, line = `${title} ${url}`, count = how => track('lesson_shared', { how });
    if (wx) { count('微信'); return guide(line); }
    if (touch && navigator.share) { try { await navigator.share({ title, url }); return count('系统分享'); } catch (e) { if (e.name === 'AbortError') return; } }
    if (await copy(line)) { count('复制链接'); say(w().copied); } else say(w().no, url);
  };

  /* ---------- 添加到主屏幕 ---------- */
  const draw = (d, n = 1.7) => `<svg width="24" height="24" viewBox="0 0 22 22" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="${n}" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`;
  const UP = 'M11 13V2.8M7.4 6.2L11 2.6l3.6 3.6M7 9.2H5.6a1.6 1.6 0 0 0-1.6 1.6v6.6A1.6 1.6 0 0 0 5.6 19h10.8a1.6 1.6 0 0 0 1.6-1.6v-6.6a1.6 1.6 0 0 0-1.6-1.6H15';
  const KEYS = { up: draw(UP), menu: draw('M4 6.5h14M4 11h14M4 15.5h9'), dots: draw('M5 11h.01M11 11h.01M17 11h.01', 3), more: draw('M11 5v.01M11 11v.01M11 17v.01', 3), back: draw('M13.5 4.5L7 11l6.5 6.5'), next: draw('M8.5 4.5L15 11l-6.5 6.5'), book: draw('M11 6c-2-1.5-4.5-2-7-1.5v11.5c2.5-.5 5 0 7 1.5 2-1.5 4.5-2 7-1.5V4.5C15.5 4 13 4.5 11 6zM11 6v11.5'), tabs: draw('M8 8h10v10H8zM5 14V4h10'), down: draw('M5.5 8.5L11 14l5.5-5.5', 2), plus: draw('M6.4 3h9.2A3.4 3.4 0 0 1 19 6.4v9.2a3.4 3.4 0 0 1-3.4 3.4H6.4A3.4 3.4 0 0 1 3 15.6V6.4A3.4 3.4 0 0 1 6.4 3zM11 7.2v7.6M7.2 11h7.6') };
  const keys = t => t.replace(/\*([^*]+)\*/g, '<b>$1</b>').replace(/\{(\w+)\}/g, (m, k) => `<span class="k">${KEYS[k]}</span>`);
  // 第一步下面画一条浏览器的栏，圈出要点的那个
  const hot = k => `<i class="hot">${KEYS[k]}</i>`, BAR = { 27: `<span>${hot('menu')}<em>mindski.pro</em><i></i></span>`, 26: `<i class="dim">${KEYS.back}</i><span><em>mindski.pro</em></span>${hot('dots')}`, old: ['back', 'next', 'up', 'book', 'tabs'].map(k => k === 'up' ? hot(k) : `<i class="dim">${KEYS[k]}</i>`).join(''), top: `<span><i></i><em>mindski.pro</em>${hot('up')}</span>`, droid: `<span><em>mindski.pro</em></span><i class="dim">${KEYS.tabs}</i>${hot('more')}` };
  const LOGO = '<span class="ic"><svg width="38" height="38" viewBox="8 8 85 91" aria-hidden="true" fill="none" stroke-width="10" stroke-linecap="round"><path stroke="currentColor" d="M36 13H63.2A8.75 8.75 0 0 1 63.2 30.5H21.8A8.75 8.75 0 0 0 21.8 48H83.2A8.75 8.75 0 0 1 83.2 65.5H22.8A8.75 8.75 0 0 0 22.8 83H50"/><path stroke="#ff6a45" d="M50 83H66C76 83 82 87 88 94"/></svg></span>';
  let ask = null, page = ''; // ask：安卓浏览器给的安装弹窗，只能用一次
  const box = () => { let d = document.getElementById('shm'); if (d) return d; d = document.createElement('dialog'); d.id = 'shm'; d.tabIndex = -1; d.setAttribute('aria-labelledby', 'shmt'); d.onkeydown = e => e.stopPropagation(); d.addEventListener('click', e => { if (e.target === d || e.target.closest('.x')) d.close(); }); document.body.append(d); return d; };
  const show = html => { const d = box(); d.innerHTML = html; if (!d.open) d.showModal(); d.scrollTop = 0; return d; };
  const steps = () => { // 不能代劳时，画出要点哪里
    page = 'steps'; const t = w(), k = kind(), [one, two, three] = ios ? [...t.ios[k], t.last] : t.droid;
    const d = show(`<div class="hd">${LOGO}<h2 id="shmt" tabindex="-1" autofocus>${t.home}<small>${t.why}</small></h2><button class="x" aria-label="${t.close}">${draw('M5 5l12 12M17 5L5 17', 2)}</button></div>${ask ? `<button class="put">${t.put}</button>` : `<ol>${[one, two, three].map((v, i) => `<li><span>${keys(v)}</span>${i ? '' : `<div class="bar${ios && k === 'old' ? ' five' : ''}" aria-hidden="true">${BAR[ios ? k : 'droid']}</div>`}</li>`).join('')}</ol><p class="see">${ios && (k === 26 || k === 27) ? keys(t.see) : ''}</p>`}`);
    if (ask) d.querySelector('.put').onclick = install;
    if (ios) pack();
  };
  // 苹果的主屏幕应用和 Safari 各存各的，只在添加那一刻把 cookie 带过去。所以先把看到哪、练会了哪些放进 cookie，第一次从主屏幕打开时由 index.html 取回来
  const pack = () => { try { const o = {}; for (const k of Object.keys(localStorage)) if (/^(mindski|naohua)-/.test(k)) o[k] = localStorage.getItem(k); const l = JSON.parse(o['mindski-learned'] || 'null'); if (l) o['mindski-learned'] = JSON.stringify({ id: [...crypto.getRandomValues(new Uint8Array(10))].map(n => n.toString(16).padStart(2, '0')).join(''), mask: l.mask, base: l.mask, seq: 0, sent: 0 }); /* 两边以后各记各的，编号要分开 */ const v = encodeURIComponent(JSON.stringify(o)); if (v.length < 3500) document.cookie = `mindski-carry=${v};path=/;max-age=3600;samesite=lax;secure`; } catch (e) { } };
  const install = async () => { const p = ask; if (!p) return steps(); ask = null; box().open && box().close(); p.prompt(); const r = await p.userChoice; track('home_add', { how: r.outcome === 'accepted' ? '安卓弹窗，加了' : '安卓弹窗，没加' }); };
  const add = () => {
    if (inApp) { box().open && box().close(); track('home_add', { how: '先用浏览器打开' }); return guide('https://mindski.pro/#add', w().out, w().outToo); }
    if (ask) return install(); track('home_add', { how: ios ? '看苹果步骤' : '看安卓步骤' }); steps();
  };
  const menu = () => {
    page = 'menu'; const t = w(), name = document.title.replace(/ · MindSki$/, '');
    const d = show(`<h2 id="shmt" hidden>${b.getAttribute('aria-label')}</h2><button class="it go"><span class="ic up">${draw(UP, 1.6)}</span><span><b>${t.send}</b><small></small></span></button><button class="it add">${LOGO}<span><b>${t.home}</b><small>${t.why}</small></span></button>`);
    d.querySelector('.go small').textContent = name; d.querySelector('.go').onclick = () => { d.close(); send(); }; d.querySelector('.add').onclick = add;
  };
  addEventListener('beforeinstallprompt', e => { if (!touch) return; e.preventDefault(); ask = e; if (page === 'steps' && document.getElementById('shm')?.open) steps(); }); // 电脑上照浏览器自己的来
  addEventListener('appinstalled', () => { ask = null; track('home_added'); if (touch) say(w().added); });
  if (app) track('app_opened', { system: ios ? '苹果' : '其他' });
  let asked = location.hash === '#add'; // 先记下来，link.js 换网址时会把 # 去掉
  const direct = () => { if (!asked && location.hash !== '#add') return; asked = false; if (location.hash === '#add') try { history.replaceState(null, '', location.pathname); } catch (e) { } if (touch && !app) add(); }; // 等画面出来再开，不挡加载
  const wait = setInterval(() => { if (!document.getElementById('load')?.hidden) return; clearInterval(wait); direct(); addEventListener('hashchange', direct); }, 200);
  b.onclick = () => touch && !app ? menu() : send();
})();
