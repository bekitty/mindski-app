// 满天飞小游戏：按住蓄力，松手起飞；天上点一下出一招，按住摆姿势；转完再落地才站得住，摔了就插在雪里。
// 人的动作在 ride.js 的 show，这里算飞多高、转多少、得几分，也管天上的东西、声音和画面上的字
{ const start = () => {
  const { S, FUN, hill, std, mesh, puff, now, eye, still, ui } = window.__app.kit, { fold, gaming } = window.__app, PI = Math.PI;
  const $ = id => document.getElementById(id), { sin, cos, exp, abs, min, max, round, floor, random } = Math, T2 = 2 * PI, D = PI / 180, app = $('app');
  const zh = () => document.documentElement.lang.startsWith('zh'), say = a => a[zh() ? 0 : 1], pick = a => a[floor(random() * a.length)], rnd = (a, z) => a + random() * (z - a), near = (v, to, w, dt) => v + (to - v) * (1 - exp(-w * dt));

  /* ---------- 字 ---------- */
  // 每一招：叫什么，平着转几圈，翻几圈
  const TRICKS = [
    [['回头看看', 'Forgot something'], 1, 0], [['煎饼翻面', 'Pancake flip'], 0, -1], [['洗衣机', 'Washing machine'], -1, 0], [['翻跟头', 'Head over heels'], 0, 1], [['电风扇', 'Ceiling fan'], 1, 0], [['洗衣机脱水', 'Spin cycle'], 1, -1],
    [['倒着看世界', 'World upside down'], 0, -1], [['陀螺', 'Spinning top'], -1, 0], [['开瓶器', 'Corkscrew'], -1, 1], [['直升机', 'Helicopter'], 1, 0], [['炒菜颠锅', 'Stir-fry toss'], 0, 1], [['龙卷风', 'Tornado'], -1, -1],
  ];
  const POSES = [['抓紧，板是租的', 'Hold on, it’s a rental'], ['摸摸板头', 'Pat the nose'], ['揪住尾巴', 'Grab it by the tail'], ['人形风筝', 'Human kite'], ['空中打坐', 'Mid-air yoga'], ['跟大家招手', 'Hi, everyone']];
  const LAND = { edge: ['压哨落地！', 'Buzzer beater!'], ok: ['稳！', 'Clean!'], bad: ['差点！', 'Close one!'], none: ['平平安安', 'Safe and boring'] };
  const FALL = [['人种下去了，春天来收', 'Planted. Back in spring'], ['雪说：别客气，进来坐', 'Snow says: come on in'], ['板子先下山了', 'The board went home first'], ['在找手机', 'Looking for my phone'], ['这招叫：拔萝卜', 'New trick: the carrot']];
  const EARLY = [['还没转完，地到了', 'The ground came early'], ['多转了一点点', 'One spin too many']];
  // 藏着的加分：快落地时按住。按得刚好是第二个，早了是第一个；不写在提示里，让人自己碰到
  const BRACE = [, ['扎稳了', 'Planted'], ['稳如泰山', 'Rock solid']], SECRET = ['被你发现了：落地前按住', 'You found it: hold to land'], EXTRA = [1, 1.2, 1.5], ZONE = .45;
  // 飞到多高会碰到什么
  const SIGHTS = [[7, ['缆车上的人：他买票了吗', 'Chairlift: did he pay?']], [13, ['鸟：你哪位？', 'Bird: do I know you?']], [21, ['云里没信号', 'No signal in the cloud']], [31, ['机长：请系好安全带', 'Captain: seat belts, please']], [44, ['月亮：别踩', 'Moon: no boots, please']], [58, ['外星人：终于来了一个', 'Aliens: finally, a visitor']]];
  const UI = { go: ['咻', 'Whoosh'], spin: ['转', 'Spin'], hint: ['十跳一局。按住蓄力，松手起飞', 'Ten jumps. Hold to load, let go to fly'], air: ['别停，接着点', 'Keep tapping'], safe: ['转完再落地', 'Finish the spin, then land'], learn: ['认真学', 'Learn the moves'], close: ['收起教程，去玩', 'Close and play'], again: ['点一下，再来', 'Tap to go again'], best: ['最高', 'Best'], first: ['新纪录', 'New record'], done: ['十跳，全站住了', 'Ten jumps, all landed'],
    top: ['排行榜', 'Leaderboard'], week: ['本周', 'This week'], all: ['历史', 'All time'], name: ['留个名', 'Your name'], save: ['上榜', 'Post'], edit: ['改好了', 'Save'], none: ['不挂旗', 'No flag'], where: ['国家或地区', 'Country or region'], closeTop: ['关上', 'Close'], empty: ['山顶还空着，等你插旗', 'The summit is empty. Plant your flag'], monday: ['周一零点换新榜，北京时间', 'Resets Monday midnight, Beijing time'], ever: ['每个人只留最高的一局', 'Best run per person'], king: ['山顶是你的', 'The summit is yours'], absent: ['还没有成绩', 'No score yet'], rename: ['改名', 'Edit'], redo: ['重来', 'Start over'], wait: ['正在交成绩', 'Posting your score'], bad: ['这个名字不行，换一个', 'Pick another name'], many: ['今天这个网络上榜的人太多了，明天再来', 'Too many new names from this network today'], lost: ['排行榜没连上', 'Can’t reach the leaderboard'], retry: ['再试一次', 'Try again'], pts: ['分', 'pts'], m: ['米', 'm'], high: ['最高飞到', 'Highest'], row: ['连着落稳', 'In a row'], label: ['满天飞小游戏。空格键：按住蓄力，松手起飞，天上再按出招', 'Skytime game. Space: hold to load, release to fly, press in the air for tricks'] };

  /* ---------- 画面 ---------- */
  document.head.insertAdjacentHTML('beforeend', `<style>
#sk,#skf{display:none}.fold #sk{display:block;position:absolute;inset:0;z-index:3;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;cursor:pointer;color:#fff;text-align:center;text-shadow:0 2px 12px #0a1222b3,0 0 2px #0a122280}
.sky:not(.fold) #skf{display:flex}body:not(.desk):has(#card.menu) #skf{display:none!important}
.fold #card:not(.menu),.fold #mrow,.sky #mhint{display:none!important}body:not(.desk):has(#card.menu) #sk{visibility:hidden}
#sk>*{position:absolute;left:0;right:0;margin:0;pointer-events:none}
#skp{top:94px;font:400 46px/1.1 var(--num,inherit);font-variant-numeric:tabular-nums}#skp small{margin-left:8px;font-family:inherit;font-size:20px;font-weight:700;color:#ffcb52}#skp small:only-child{margin:0;font-size:15px;color:#fff}
#skn{top:148px;padding:0 20px;font-size:21px;font-weight:500;line-height:1.35;text-wrap:balance}#skn em{margin-left:9px;font:400 18px/1.35 var(--num,inherit);font-variant-numeric:tabular-nums;color:#ffcb52}#skn b{font-size:28px;font-weight:500;line-height:1.3;letter-spacing:.04em}#skn b.edge{color:#ffcb52}#skn small{display:block;font-size:15px;font-weight:400}#skn b+em{font-size:25px}
#skt{top:auto!important;bottom:calc(206px + env(safe-area-inset-bottom));padding:0 20px;font-size:17px;font-weight:700;line-height:1.5}#skn,#skt{opacity:0;transition:opacity .4s}#skn.on,#skt.on{opacity:1}#sk:has(#skr:not([hidden])) #skn{display:none}
#skb{bottom:calc(76px + env(safe-area-inset-bottom));margin:0 auto!important;width:112px;height:112px;border-radius:50%;background:#ffcb52;color:#0a1222!important;font-size:34px;font-weight:700;line-height:1;text-shadow:none;box-shadow:0 10px 30px #050b1a73;pointer-events:auto!important;touch-action:none}html[lang=en] #skb{font-size:21px}
#skb::after{content:attr(data-t)}#skv{left:50%!important;right:auto!important;bottom:calc(76px + env(safe-area-inset-bottom));width:112px;height:112px;margin:0 0 0 -56px!important;opacity:0;clip-path:circle(50%);pointer-events:auto!important;touch-action:none;cursor:pointer}.fold,.fold *:not(input){user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent}
#skb::before{content:"";position:absolute;inset:-9px;border-radius:50%;background:conic-gradient(#fff calc(var(--p,0)*1turn),#ffffff40 0);-webkit-mask:radial-gradient(closest-side,#0000 calc(100% - 6px),#000 calc(100% - 5px));mask:radial-gradient(closest-side,#0000 calc(100% - 6px),#000 calc(100% - 5px))}#skb.down{background:#ffd877;transform:scale(.94)}
#skh{bottom:calc(206px + env(safe-area-inset-bottom));font-size:16px;font-weight:700;line-height:1.5;transition:opacity .3s}
#sko{bottom:calc(14px + env(safe-area-inset-bottom));display:flex;justify-content:center;gap:10px;transition:opacity .25s}#sko button{min-height:44px;padding:0 18px;border-radius:22px;background:#0e1c3b99;color:#fff;font-size:15px;pointer-events:auto}
#skd{top:82px;display:flex;justify-content:center;gap:6px}#skd i{width:7px;height:7px;border-radius:50%;background:#0a122259;box-shadow:0 0 0 1px #ffffff8c}#skd .n{background:#ffffff80}#skd .y{background:#fff}#skd .e{background:#ffcb52}#sk:has(#skr:not([hidden])) #skd{display:none}
.tp{margin:14px auto 0;max-width:340px;font-size:15px;line-height:1.5}.tp>*{pointer-events:auto}.tp:empty{display:none}.tp span{display:block}.tp:has(>span){padding-top:11px;box-shadow:0 -1px #ffffff1f}.tp span+span{color:#a9b7d3;font-size:14px}.tp .go{min-height:44px;padding:0 20px;margin-top:6px;border-radius:22px;background:#ffffff24;color:#fff;font-size:15px}
.nm{display:flex;gap:6px;text-shadow:none}.nm>*{height:46px;border-radius:12px}.nm label{position:relative;flex:none;width:52px;display:grid;place-items:center;background:#fff;color:#0a1222;font-size:24px;line-height:1}.nm select{position:absolute;inset:0;width:100%;height:100%;opacity:0;font-size:16px;cursor:pointer}.nm label:focus-within{outline:3px solid #ff6a45;outline-offset:2px}.nm input{flex:1;min-width:0;border:0;padding:0 12px;background:#fff;color:#0a1222;font-family:inherit;font-size:16px;user-select:text;-webkit-user-select:text}.nm button{flex:none;padding:0 16px;background:#ffcb52;color:#0a1222;font-size:16px;font-weight:700}.nm+em{display:block;font-style:normal;margin-top:4px}.nm+em:empty{display:none}
@font-face{font-family:Flags;src:url(/fonts/flags.woff2) format("woff2");unicode-range:U+1F1E6-1F1FF;font-display:swap}.fl,.nm option{font-family:"Apple Color Emoji","Noto Color Emoji",Flags,inherit}
#skz{width:min(430px,calc(100vw - 24px));height:min(690px,calc(100dvh - 32px));margin:auto;padding:0;border:0;border-radius:28px;background:linear-gradient(#22386b,#101d3e 300px,#0b1733);color:#fff;overflow:hidden;box-shadow:inset 0 0 0 1px #ffffff1a,0 30px 80px #050b1a99}#skz[open]{display:flex;flex-direction:column;animation:skz .36s cubic-bezier(.2,.7,.2,1)}@keyframes skz{from{opacity:0;transform:translateY(24px)}}#skz::backdrop{background:#0a1222a6;-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px)}#skz *{box-sizing:border-box}#skz p{margin:0}
#skz header{display:flex;align-items:center;padding:12px 10px 0 22px}#skz nav{flex:1;display:flex;gap:22px}#skz nav button{position:relative;flex:none;min-height:44px;padding:0;background:none;font-size:20px;font-weight:500;opacity:.5}#skz nav .on{opacity:1}#skz nav .on::after{content:"";position:absolute;left:0;right:0;bottom:3px;height:2px;border-radius:1px;background:#ffcb52}#skz [data-x]{display:grid;place-items:center;width:44px;height:44px;border-radius:50%;background:none;opacity:.75}#skz header+p{min-height:20px;padding:0 22px;font-size:13px;line-height:20px;color:#a9b7d3}
#skz ol{flex:1;min-height:0;margin:0;padding:0 0 10px;list-style:none;overflow:auto;overscroll-behavior:contain;scrollbar-width:none;-webkit-mask:linear-gradient(#000 calc(100% - 26px),#0000);mask:linear-gradient(#000 calc(100% - 26px),#0000)}#skz ol::-webkit-scrollbar{display:none}#skz ol .hill{position:relative;height:236px;pointer-events:none}#skz .hill svg{position:absolute;inset:0;width:100%;height:100%}#skz .hill h3{position:absolute;inset:auto 0 24%;margin:0;padding:0 30px;text-align:center;font-size:17px;font-weight:500;line-height:1.5}
#skz li{display:grid;grid-template-columns:22px 28px minmax(0,1fr) auto;column-gap:12px;align-items:center;height:50px;margin:0 22px;font-size:16px;line-height:22px;box-shadow:0 -1px #ffffff14}#skz li>*{display:block;height:22px;line-height:22px}#skz li>:first-child{text-align:center;font-family:var(--num,inherit);font-size:15px;font-variant-numeric:tabular-nums;color:#8fa0c4}#skz li:not(.top)>:is(.fl,b){margin-top:-3px}#skz li .fl{font-size:21px;text-align:center}#skz li b{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:400}#skz li>:last-child{text-align:right;font-family:var(--num,inherit);font-size:16px;font-variant-numeric:tabular-nums}#skz li.me b,#skz li.me>:last-child,#skz li.me>:first-child{color:#ffcb52}
#skz li.top{position:absolute;display:flex;flex-direction:column;align-items:center;width:30%;height:auto;margin:0;translate:-50% 0;box-shadow:none;text-align:center}#skz .p1{left:50%;top:3%}#skz .p2,#skz .p3{top:20%}#skz .p2{left:18%}#skz .p3{left:82%}#skz li.top>*{width:100%;height:auto}#skz li.top .fl{order:-1;position:relative;height:48px}#skz li.p1 .fl{height:60px}#skz .fl i{position:absolute;left:calc(50% - 1px);top:0;bottom:-8px;width:2px;border-radius:1px;background:#fff}#skz .fl img,#skz .top .fl svg{position:absolute;left:50%;top:3px;width:32px;height:auto;filter:drop-shadow(0 3px 6px #050b1a66)}#skz .p1 .fl img,#skz .p1 .fl svg{width:42px}
#skz li.top>:first-child{position:relative;z-index:1;width:30px;height:30px;margin:0 0 8px;border-radius:50%;font-size:16px;font-weight:400;line-height:30px;text-align:center;color:#0b1733!important;background:#d8e0f0;box-shadow:0 0 0 3px #ffffff2e,0 4px 14px #050b1a80}#skz li.p3>:first-child{background:#e0a273}#skz li.p1>:first-child{width:38px;height:38px;margin:0 0 9px;font-size:20px;line-height:38px;background:#ffcb52}#skz li.top b{font-size:15px;line-height:21px}#skz li.p1 b{font-size:17px;line-height:23px;font-weight:500}#skz li.top>:last-child{font-size:16px;line-height:22px;text-align:center}#skz li.p1>:last-child{font-size:22px;line-height:28px}
#skz li.no{justify-content:center;box-shadow:none;color:#a9b7d3}#skz li.no>*{width:auto!important;font:inherit!important}
#skz footer{padding:12px 22px 18px;background:#ffffff0d;box-shadow:0 -1px #ffffff1a}#skz footer:empty{display:none}#skz .you{display:flex;align-items:center;gap:12px;font-size:15px;line-height:1.45}#skz .you div{flex:1;min-width:0}#skz .you small{display:block;font-size:13px;color:#a9b7d3;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#skz .you button{flex:none;min-height:44px;padding:0 16px;border-radius:22px;background:#ffffff1f;font-size:14px}#skz em{color:#ffb39f}
#skz button{white-space:nowrap}#skz button:not(.nm button){color:#fff!important}.nm button{color:#0a1222!important}
#skq{left:auto!important;right:calc(14px + env(safe-area-inset-right))!important;top:92px;display:grid;place-items:center;width:44px;height:44px;border-radius:50%;background:#0e1c3b80;color:#fff!important;pointer-events:auto!important}#skq[hidden]{display:none}.desk #skq{left:calc(50% + 150px)!important;right:auto!important;top:84px}
#sko button,.tp .go{color:#fff!important}
.desk.fold #app::before{background:linear-gradient(#e6ebf6f2,#e6ebf6b3 60px,#e6ebf600 110px)!important}.desk.fold.deep #app::after{background:linear-gradient(#0b1a3ccc,#0b1a3c00 130px)!important}
#sk.fly #sko{opacity:0}#sk.fly #sko button{pointer-events:none}
#skf{position:absolute;z-index:4;right:14px;bottom:calc(var(--card,40vh) + 12px);align-items:center;min-height:48px;padding:0 20px;border-radius:24px;background:#ffcb52;color:#0a1222!important;font-size:16px;font-weight:700;box-shadow:0 8px 24px #050b1a59}.desk #skf{right:max(28px,3vw);top:84px;bottom:auto}
#skr{top:84px;left:50%!important;right:auto!important;translate:-50% 0;box-sizing:border-box;width:min(344px,calc(100vw - 32px));padding:16px 18px 18px;border-radius:24px;background:#0b1836d1;-webkit-backdrop-filter:blur(18px);backdrop-filter:blur(18px);box-shadow:inset 0 0 0 1px #ffffff1f,0 18px 50px #050b1a66;text-shadow:none}#skr[hidden]{display:none}.desk #skr{top:76px}@media (min-width:1000px){.desk #skr{left:calc(50% - 330px)!important;top:20vh}}
#skr h3{margin:0;font-size:16px;font-weight:500;line-height:1.4;color:#d5def0;text-wrap:balance}#skr>i{display:block;margin:2px 0 0;font:300 58px/1.1 var(--num,inherit);font-variant-numeric:tabular-nums;letter-spacing:-.02em}#skr .rec{color:#ffcb52}#skr ul{display:flex;justify-content:center;gap:6px;margin:8px 0 0;padding:0;list-style:none}#skr li{width:6px;height:6px;border-radius:50%;background:#ffffff2e}#skr li.n{background:#ffffff80}#skr li.y{background:#fff}#skr li.e{background:#ffcb52}
#skr dl{display:flex;margin:12px 0 0}#skr dl div{flex:1;display:flex;flex-direction:column-reverse}#skr dl div+div{box-shadow:-1px 0 #ffffff1f}#skr dt{font-size:12px;line-height:1.5;color:#a9b7d3}#skr dd{margin:0;color:#fff;font:400 17px/1.35 var(--num,inherit);font-variant-numeric:tabular-nums}#skr dd small{margin-left:2px;font-size:12px}
@media (max-height:640px){#skp{top:86px;font-size:34px}#skn{top:124px;font-size:18px}#skn b{font-size:23px}#skn small{font-size:14px}#skn b+em{font-size:20px}#skd{top:76px}#skb{width:92px;height:92px;bottom:calc(68px + env(safe-area-inset-bottom))}#skv{width:92px;height:92px;margin-left:-46px!important;bottom:calc(68px + env(safe-area-inset-bottom))}#skh,#skt{bottom:calc(174px + env(safe-area-inset-bottom))}#skr{top:66px;padding:10px 14px 12px}#skr>i{font-size:40px}#skr h3{font-size:15px}#skr ul{margin-top:4px}#skr dl{margin-top:6px}#skr dd{font-size:15px}.tp{margin-top:8px!important}}
#skx{position:fixed;inset:0;z-index:15;overflow:hidden;pointer-events:none;contain:strict}#skx>i{position:absolute;left:0;top:0;width:20px;height:70px;margin:-35px 0 0 -10px;will-change:transform}#skx svg{display:block;width:100%;height:100%}
</style>`);
  // 苹果的网页不让调震动，只有真的点到系统开关才会轻轻震一下，所以在“咻”上盖一个看不见的开关
  const TICK = 'switch' in HTMLInputElement.prototype && navigator.maxTouchPoints > 0;
  app.insertAdjacentHTML('beforeend', `<div id="sk"><p id="skp"></p><p id="skn"></p><p id="skt"></p><p id="skh"></p><div id="skr" role="status" hidden></div><button id="skb"></button>${TICK ? '<input id="skv" type="checkbox" switch tabindex="-1" aria-hidden="true">' : ''}<div id="skd" aria-hidden="true"></div><div id="sko"><button id="skw"></button><button id="skl"></button></div><button id="skq" hidden><svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4.2 7.2A6.6 6.6 0 1 1 3.4 10.6M4 3.2v4.2h4.2"/></svg></button></div><button id="skf"></button>`);
  const bits = document.createElement('div'); bits.id = 'skx'; bits.setAttribute('aria-hidden', 'true'); document.body.append(bits); ['skp', 'skn', 'skt'].forEach(i => $(i).setAttribute('aria-hidden', 'true'));
  const pad = $('sk'), btn = $('skb'), num = n => round(n).toLocaleString('en-US');
  // 起飞后按钮换成“转”，让人知道还要接着点
  const face = () => { const t = say(UI[G.at === 'air' ? 'spin' : 'go']); if (t === btn.dataset.t) return; btn.dataset.t = t; if (G.at === 'air') btn.animate([{ scale: 1 }, { scale: 1.16, offset: .35 }, { scale: 1 }], { duration: 380, easing: 'ease-out' }); };
  const words = () => { face(); $('skq').setAttribute('aria-label', say(UI.redo)); btn.setAttribute('aria-label', say(UI.label)); $('skl').textContent = say(UI.learn); if ($('skf')) $('skf').textContent = say(UI.close); hintNow = ''; paintScore(); $('skw').textContent = say(UI.top); if (G.at === 'down' || G.at === 'end') result(); TOP.words(); };
  const flash = (id, html, ms = 1100) => { const e = $(id); e.innerHTML = html; e.classList.add('on'); clearTimeout(e.t); e.t = setTimeout(() => e.classList.remove('on'), ms); if (id === 'skn') e.animate(ms > 2000 ? [{ transform: 'translateY(14px)', filter: 'blur(6px)' }, { transform: 'none', filter: 'none' }] : [{ transform: 'translateY(5px)' }, { transform: 'none' }], { duration: ms > 2000 ? 420 : 140, easing: 'cubic-bezier(.2,.7,.2,1)' }); };
  const call = (name, ms) => flash('skn', `<span>${say(name)}</span><em>+${num(G.pts)}</em>`, ms); // 天上：招式名，后面是这一跳攒到多少
  let hintNow = ''; const hint = k => { if (k !== hintNow) { hintNow = k; $('skh').textContent = k ? say(UI[k]) : ''; } };

  // 压哨落地和新纪录时，满屏飞雪板
  const COLORS = [['#ff6a45', '#fff'], ['#0c1a3c', '#ffcb52'], ['#2f6bff', '#fff'], ['#ffcb52', '#0c1a3c'], ['#12a67c', '#fff'], ['#f3f5fb', '#ff6a45']];
  const art = ([a, b]) => `<svg viewBox="0 0 16 56"><path d="M8 1C13 1 15 5 15 10C15 16 13 20 13 28C13 36 15 40 15 46C15 51 13 55 8 55C3 55 1 51 1 46C1 40 3 36 3 28C3 20 1 16 1 10C1 5 3 1 8 1Z" fill="${a}" stroke="#0a1222" stroke-width="1.6"/><path d="M1.8 8.5L14.6 5M1.8 51L14.6 47.5" stroke="${b}" stroke-width="2.6"/><path d="M4.6 19.5l7-1.6M4.6 38l7 1.6" stroke="${b}" stroke-width="4" stroke-linecap="round"/></svg>`;
  function burst(n) {
    const x = innerWidth / 2, y = innerHeight * .62; for (let k = 0; k < n && bits.childElementCount < 40; k++) {
      const e = document.createElement('i'); e.innerHTML = art(COLORS[k % COLORS.length]); bits.append(e); const g = max(900, innerHeight * 1.7), vx = rnd(-.7, .7) * min(innerWidth, 900), vy = -rnd(.5, .82) * g * .75, T = (-vy + Math.sqrt(vy * vy + 2 * g * (innerHeight - y + 90))) / g, spin = pick([-1, 1]) * 720, flip = rnd(180, 540), f = [];
      for (let i = 0; i <= 24; i++) { const u = i / 24, t = u * T; f.push({ transform: `translate(${x + vx * t}px,${y + vy * t + g * t * t / 2}px) rotate(${spin * u}deg) rotateY(${flip * u}deg) scale(${min(1.1, .5 + u * 3)})` }); }
      e.animate(f, { duration: T * 1000, fill: 'both' }).onfinish = () => e.remove();
    }
  }

  /* ---------- 声音 ---------- */
  // 蓄力时音一直往上走（Shepard 音：八个相隔八度的音一起升，两头轻中间响，听起来没有尽头）；连着出招，一招比一招高
  let ac, noise, ride; const loud = p => exp(-((p - 4) ** 2) / 2.6), hz = p => 55 * 2 ** p, quiet = f => (...a) => { try { return f(...a); } catch (e) { } };
  const wake = quiet(() => { const A = window.AudioContext || window.webkitAudioContext; if (!ac) { ac = new A(); noise = ac.createBuffer(1, ac.sampleRate * .5, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (random() * 2 - 1) * (1 - i / d.length) ** 2; } if (ac.state !== 'running') ac.resume().catch(() => { }); });
  const scrape = quiet((v, f0 = 2600, long = .16) => { const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), t = ac.currentTime; s.buffer = noise; f.type = 'bandpass'; f.frequency.value = f0; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + long); s.connect(f).connect(g).connect(ac.destination); s.start(); s.stop(t + long); });
  const ding = quiet((n, v = 1, at = 0) => { const t = ac.currentTime + at; for (let k = 2; k < 7; k++) { const p = k + n * 2 / 12 % 1, o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = hz(p); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(.075 * loud(p) * v, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + .24); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + .25); } });
  const snap = quiet(() => { scrape(.5, 5200, .05); setTimeout(() => scrape(.4, 3600, .07), 70); }); // 快门
  const drop = quiet(() => { const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(190, t); o.frequency.exponentialRampToValueAtTime(42, t + .22); g.gain.setValueAtTime(.4, t); g.gain.exponentialRampToValueAtTime(.0001, t + .3); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + .3); scrape(.7, 700, .45); });
  const rise = quiet(() => {
    hush(); const out = ac.createGain(), t0 = ac.currentTime + .03; out.gain.setValueAtTime(.0001, t0); out.gain.exponentialRampToValueAtTime(.05, t0 + .2); out.connect(ac.destination);
    const all = Array.from({ length: 8 }, (_, k) => { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(hz(k), t0); g.gain.setValueAtTime(loud(k), t0); o.connect(g).connect(out); o.start(t0); return { o, g, p: k }; }); let at = t0;
    const plan = quiet(() => { while (at < ac.currentTime + .4) { at += .1; for (const v of all) { v.p += .1 / 1.6; if (v.p >= 8) { v.p -= 8; v.g.gain.linearRampToValueAtTime(0, at - .05); v.o.frequency.setValueAtTime(hz(v.p), at - .04); } v.o.frequency.exponentialRampToValueAtTime(hz(v.p), at); v.g.gain.linearRampToValueAtTime(loud(v.p), at); } } }); plan();
    ride = { out, all, timer: setInterval(plan, 100) };
  });
  const hush = quiet(() => { if (!ride) return; const { out, all, timer } = ride, t = ac.currentTime; ride = null; clearInterval(timer); out.gain.cancelScheduledValues(t); out.gain.setTargetAtTime(0, t, .04); all.forEach(v => v.o.stop(t + .3)); });
  const buzz = p => { try { navigator.vibrate?.(p); } catch (e) { } };

  /* ---------- 天上的东西 ---------- */
  // 第一次玩才做。都放在 hill 里：x 左右，y 离雪多高，z 前后
  let W3 = null; const SP = 5.2 * PI / 1.9; // 每秒滑多远，和 ride.js 的 show 一样
  function world() {
    const root = new THREE.Group(); hill.add(root); const M = (c, o = {}) => std({ color: c, roughness: .7, ...o }), S = (r, m, p, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1) => { const o = mesh(new THREE.SphereGeometry(r, 18, 12), m, p); o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.castShadow = false; return o; }, B = (w, h, d, m, p, x = 0, y = 0, z = 0) => { const o = mesh(new THREE.BoxGeometry(w, h, d), m, p); o.position.set(x, y, z); o.castShadow = false; return o; };
    const white = M('#fff', { emissive: '#9fb4d8', emissiveIntensity: .35, roughness: 1 }), dark = M('#1b2740'), red = M('#ff6a45'), gold = M('#ffcb52'), skin = M('#e8b48f'), steel = M('#c5cfde', { metalness: .3 }), suits = ['#2f6bff', '#12a67c', '#ffcb52', '#ff6a45'].map(c => M(c)), all = [];
    // gap：隔多远来一个，n 个轮着用，v 自己往前飞多快
    const put = (n, gap, v, make) => { for (let i = 0; i < n; i++) { const o = new THREE.Group(); root.add(o); const f = make(o, i) || (() => { }); all.push({ o, i, n, gap, v, f }); } };
    { const c = B(.05, .05, 220, dark, root, 3.4, 8.7, 0); c.frustumCulled = false; }
    put(8, 13, -2.4, (o, i) => { o.position.set(3.4, 7, 0); B(.05, 1.7, .05, dark, o, 0, .85, 0); B(1.7, .08, .5, dark, o, 0, -.05, 0); B(1.7, .55, .06, dark, o, 0, .3, .28); [-.42, .42].forEach((x, k) => { if ((i + k) % 5 === 4) return; const m = suits[(i * 2 + k) % 4]; S(.2, m, o, x, .3, 0, 1, 1.35, .9); S(.13, k ? skin : white, o, x, .68, 0); B(.15, .5, .14, dark, o, x, -.3, -.22); B(.12, .03, 1.1, m, o, x, -.58, -.3); }); return t => { o.rotation.x = .05 * sin(t * 1.3 + i); }; });
    put(10, 7, 2.5, (o, i) => { o.position.set(1.5 + i % 3 * 1.3, 13.2 + i * 1.7 % 5, 0); S(.2, i % 2 ? white : dark, o, 0, 0, 0, .8, .8, 1.7); S(.12, i % 2 ? white : dark, o, 0, .1, .34); const k = B(.05, .04, .2, gold, o, 0, .08, .5), w = [-1, 1].map(s => { const g = new THREE.Group(); o.add(g); B(.62, .03, .26, i % 2 ? white : dark, g, s * .38, 0, 0); return g; }); return t => { const a = sin(t * 11 + i) * .6; w[0].rotation.z = -a; w[1].rotation.z = a; }; });
    put(10, 8, 0, (o, i) => { o.position.set([2.4, 4.6, 3.4, 5.4, 2.2, 4.2, 6][i % 7], 20.5 + i * 2.3 % 7, 0); [[0, 0, 0, 1.1], [.9, -.1, .3, .8], [-.95, -.12, -.2, .85], [.3, .5, -.2, .8], [-.4, .3, .5, .7]].forEach(([x, y, z, r]) => S(r, white, o, x, y, z * 1.4, 1, .72, 1.25)); });
    put(3, 30, 3, (o, i) => { o.position.set(5, 32.5 + i * 1.6, 0); S(.75, white, o, 0, 0, 0, 1, 1, 5); B(9, .12, 1.3, steel, o, 0, -.1, .2); B(3, .1, .7, red, o, 0, .2, -3.2); B(.12, 1.5, .9, red, o, 0, .9, -3.2); for (let i = -4; i < 5; i++) [-1, 1].forEach(s => S(.1, dark, o, s * .7, .2, i * .55)); });
    { const g = new THREE.Group(); root.add(g); const y = M('#fff1c4', { emissive: '#ffdf8f', emissiveIntensity: .75, roughness: 1 }), k = M('#e6cf94', { emissive: '#c9a95a', emissiveIntensity: .4, roughness: 1 }); S(4.2, y, g); for (let i = 0; i < 11; i++) { const a = i * 2.4, h = -.9 + i * .18, r = Math.sqrt(1 - h * h); { const q = [.95, .7, 1.1, .6][i % 4], d = 4.32 - q; S(q, k, g, d * r * cos(a), d * h, d * r * sin(a)); }; } g.position.set(9, 49, 4.5); all.push({ o: g, f: t => { g.rotation.y = t * .05; } }); }
    put(4, 13, 1.5, (o, i) => { const y = 60 + i * 1.8; o.position.set(2.6 + i, y, 0); S(1.25, steel, o, 0, 0, 0, 1, .24, 1); S(.55, M('#7ff0c4', { transparent: true, opacity: .6 }), o, 0, .22, 0); S(.24, M('#5fd08a'), o, 0, .38, 0); for (let k = 0; k < 8; k++) S(.09, k % 2 ? gold : red, o, 1.05 * cos(k * PI / 4), -.05, 1.05 * sin(k * PI / 4)); return t => { o.rotation.y = t * 2; o.position.y = y + .3 * sin(t * 2 + i); }; });
    // 雪上的板痕：只在着地的时候留。gaps 是在天上的那几段
    const gaps = Array.from({ length: 8 }, () => new THREE.Vector2(9e3, 9e3)), trail = new THREE.Mesh(new THREE.PlaneGeometry(.34, 60).rotateX(-PI / 2).translate(0, .035, -29.4), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, uniforms: { gaps: { value: gaps }, z0: { value: 0 }, c: { value: now.snow } }, vertexShader: 'varying vec2 p;void main(){p=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform vec2 gaps[8];uniform float z0;varying vec2 p;void main(){float z=p.y+z0,a=1.;for(int i=0;i<8;i++)a*=1.-smoothstep(gaps[i].x-.1,gaps[i].x+.1,z)*(1.-smoothstep(gaps[i].y-.1,gaps[i].y+.1,z));float x=abs(p.x)/.17,e=smoothstep(.6,.76,x)*(1.-smoothstep(.8,1.,x));a*=1.-smoothstep(18.,52.,-p.y);vec3 k=mix(vec3(.42,.52,.72),vec3(.95,.97,1.),e);gl_FragColor=vec4(k,a*(1.-smoothstep(.9,1.,x))*.8);}' })); trail.renderOrder = 5; trail.frustumCulled = false; root.add(trail);
    // 影子落在雪上哪里，离地越近越黑越小，看它就知道快到地了
    const shade = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ map: puff, color: '#16264a', transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 })); shade.position.y = .03; shade.renderOrder = 5; root.add(shade);
    const mound = S(.55, M('#dfe8f8', { roughness: 1 }), root, 0, 0, 0, 1, .22, .85); mound.visible = false; // 人插进去时，四周拱起来的雪
    // 雪花：起飞、落地、摔倒时炸开
    const N = 260, sp = new Float32Array(N * 3).fill(-9), dust = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(sp, 3)), new THREE.PointsMaterial({ map: puff, color: '#fff', size: .34, transparent: true, opacity: .85, depthWrite: false })), P = Array.from({ length: N }, () => ({ t: 9 })); dust.frustumCulled = false; dust.renderOrder = 7; root.add(dust); let at = 0;
    const boom = (n, k) => { for (let i = 0; i < n; i++) { const a = rnd(0, T2), v = rnd(.4, 1) * k; Object.assign(P[at = (at + 1) % N], { t: 0, x: cos(a) * .3, y: .05, z: sin(a) * .4, vx: cos(a) * v * 2.6, vy: rnd(1, 4.2) * k, vz: sin(a) * v * 2.6 + G.sp * .25 }); } };
    return { root, all, gaps, mound, boom, step(dt, z0, t) {
      all.forEach(({ o, i, n, gap, v, f }) => { if (gap) { const L = n * gap, z = i * gap + v * t - z0; o.position.z = ((z + L * .4) % L + L) % L - L * .4; } o.visible = abs(o.position.y - FLY.h) < 34; f(t); });
      trail.material.uniforms.z0.value = z0; mound.visible = G.at === 'down' && G.t > .1; const h = max(0, FLY.h), k = 1.1 + h * .05; shade.scale.set(k, 1, k * 1.5); shade.material.opacity = G.at === 'down' ? 0 : .75 / (1 + h * .12) * min(1, h * 3);
      P.forEach((p, i) => { if (p.t > 1.1) { sp[i * 3 + 1] = -9; return; } p.t += dt; p.vy -= 9 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += (p.vz - G.sp) * dt; sp.set([p.x, p.y, p.z], i * 3); }); dust.geometry.attributes.position.needsUpdate = true;
    } };
  }

  /* ---------- 玩法 ---------- */
  const best = (() => { try { return { s: 0, h: 0, b: 0, ...JSON.parse(localStorage.getItem('mindski-sky')) }; } catch (e) { return { s: 0, h: 0 }; } })(), HOLD = .22, JUMPS = 10; // 一局十跳，大家比的是同一件事；接口也按十跳算
  // at：run 在滑，load 蓄力，air 在天上，down 摔了，up 爬起来
  const G = { at: 'run', t: 0, clock: 0, sp: SP, score: 0, combo: 0, runs: 0, press: false }, still0 = { h: 0, v: 0, s: 0, f: 0, k: 44, p: 20, air: 0, g: 0, pose: 0, wave: 0, look: 1, loose: null };
  const paintScore = () => { $('skp').innerHTML = G.score || G.pts || G.combo ? `${num(G.show)}<small>${G.combo > 1 ? `×${G.combo}` : ''}</small>` : best.s ? `<small>${say(UI.best)} ${num(best.s)}</small>` : ''; };
  const dots = () => { $('skd').innerHTML = dotsOf('i'); };
  const fresh = () => { Object.assign(G, { score: 0, show: 0, combo: 0, top: 0, pts: 0, most: 0, seen: 0, log: [] }); dots(); };
  function reset() { hush(); Object.assign(FLY, still0); fresh(); Object.assign(G, { at: 'run', t: 0, sp: SP, press: false, p: 0, S: 0, F: 0, w: 0, r: 0 }); if (W3) { W3.root.visible = false; W3.gaps.forEach(g => g.set(9e3, 9e3)); } $('skr').hidden = true; ['skn', 'skt'].forEach(i => $(i).classList.remove('on')); btn.classList.remove('down'); btn.style.setProperty('--p', 0); pad.classList.remove('fly'); paintScore(); hint(''); }
  const left = () => max(abs(G.S - FLY.s), abs(G.F - FLY.f)); // 还差多少没转完
  function go() { // 起飞：蓄得越满飞得越高，连着落稳也越飞越高
    const top = (1.3 + 4.6 * G.p) * (1 + .42 * min(G.combo, 24)); TOP.ask(); Object.assign(G, { at: 'air', t: 0, np: 0, ns: 0, g: 11 + min(top, 60) * .09, turns: 0, pts: 0, n: 0, S: 0, F: 0, ds: 0, df: 0, w: 0, end: -9, last: null, posed: null, hush: 0, seen: G.seen || 0, high: 0 }); FLY.s = FLY.f = 0; FLY.v = Math.sqrt(2 * G.g * min(top, 66)); hush(); scrape(.5, 1500, .4); buzz(28); W3.boom(16 + 30 * G.p, .5 + .5 * G.p); W3.gaps.unshift(W3.gaps.pop().set(z(), 9e6)); pad.classList.add('fly'); ding(0, .8);
  }
  const z = () => ridePath(MOVES[RIDE.show], S.phase).z;
  const low = () => FLY.v < 0 && FLY.h / -FLY.v < ZONE; // 快落地了：这时按下不再加圈，是准备落地
  function trick() {
    const i = G.n < 2 && !G.combo ? G.n : floor(random() * TRICKS.length), [name, s, f] = TRICKS[i === G.was ? (i + 1) % TRICKS.length : i]; G.was = i; G.n++; G.turns += max(abs(s), abs(f)); if (s) G.S += abs(s) * T2 * (G.ds ||= s); if (f) G.F += abs(f) * T2 * (G.df ||= f); /* 一跳里往同一边转，不会一正一反抵消掉 */ G.last = name; G.pts += 100 * G.n; ding(G.n + 1); scrape(.14); buzz(16);
    call(name);
  }
  function strike() { G.np++; FLY.pose = (FLY.pose + 1) % POSES.length; G.posing = 0; G.posed = POSES[FLY.pose]; G.pts += 150; call(G.posed, 1600); pad.animate([{ backgroundColor: '#ffffff73' }, { backgroundColor: '#fff0' }], { duration: 320, easing: 'ease-out' }); /* 像被拍了一张 */ snap(); buzz([12, 40, 22]); }
  function touch() { // 落地：看还差多少没转完
    const r = left(), deg = r / D, late = G.t - G.end, held = G.press && G.brace && G.held >= .06 ? G.held <= .2 ? 2 : 1 : 0; G.press = false; btn.classList.remove('down'); W3.gaps[0].y = z(); FLY.h = 0; pad.classList.remove('fly');
    if (deg > [58, 72, 90][held]) return fall();
    const k = !G.turns && !G.posed ? 'none' : deg > 26 && !held ? 'bad' : deg > 3 || G.turns && late < .3 ? 'edge' : 'ok', times = { none: 0, bad: 1, ok: 2, edge: 4 }[k], b = times ? held : 0; G.combo = times ? G.combo + 1 : 0; const got = round(G.pts * times * EXTRA[b] * (1 + (G.combo - 1) * .25) / 10) * 10 || 0; G.score += got; G.most = max(G.most, G.combo); G.log.push([G.n, G.np, G.ns, times, b]); dots(); G.at = 'run'; G.t = 0; G.squash = min(1, .45 + abs(FLY.v) / 24); G.v0 = FLY.v; FLY.v = 0;
    // 差的那一点角度慢慢回正
    FLY.s -= G.S; FLY.f -= G.F; G.S = G.F = 0; drop(); W3.boom(k === 'edge' ? 90 : 50, .7 + .4 * G.squash); G.shake = k === 'edge' ? .16 : .08; buzz(k === 'edge' ? [30, 35, 70] : 38);
    if (times) [0, 4, 7, 12].slice(0, k === 'edge' ? 4 : k === 'ok' ? 3 : 1).forEach((n, i) => ding(n / 2 + G.combo, 1, .05 + i * .07)); if (b) { G.squash *= 1.15; W3.boom(70 * b, .9); ding(14, .9, .3); if (b > 1) ding(16, .9, .42); buzz(b > 1 ? [40, 30, 40, 30, 90] : [40, 40, 60]); if (!best.b) { best.b = 1; $('skt').classList.remove('on'); setTimeout(() => flash('skt', say(SECRET), 2600), 350); if (k !== 'edge') burst(12); } }
    if (G.log.length === JUMPS) burst(24); else if (k === 'edge') burst(9);
    const name = [G.posed, G.last].filter(Boolean).map(say).join(zh() ? '·' : ' + ') + (G.turns ? ` ${G.turns * 360}°` : ''); flash('skn', `<b class="${k}">${say(b ? BRACE[b] : LAND[k])}</b>${got ? `<em>+${num(got)}</em>` : ''}${name || b ? `<small>${[b && k === 'edge' ? say(LAND.edge) : '', name].filter(Boolean).join(zh() ? '' : ' ')}</small>` : ''}`, 2200); paintScore(); G.pts = 0;
  }
  function fall() {
    const r = floor((FLY.f + PI) / T2); Object.assign(G, { at: 'down', t: 0, F1: (abs(FLY.f - (r * T2 + PI)) < abs(FLY.f - (r * T2 - PI)) ? r * T2 + PI : r * T2 - PI), slide: { x: .2, z: .3, yaw: rnd(-.6, .6) }, shake: .3, press: false }); FLY.v = 0; G.why = random() < .35 ? pick(EARLY) : pick(FALL); drop(); hush(); buzz([90, 40, 130]); W3.boom(150, 1.25); S.play = false; S.pv *= .25; btn.classList.remove('down');
    save(); $('skn').classList.remove('on'); $('skt').classList.remove('on'); $('skp').innerHTML = '';
  }
  function save() {
    G.rec = G.score > best.s; best.s = max(best.s, G.score); best.h = max(best.h, round(G.top)); try { localStorage.setItem('mindski-sky', JSON.stringify(best)); } catch (e) { } G.runs++; if (typeof window.track === 'function') window.track('sky_run', { score: G.score, combo: G.most, height: round(G.top), run: G.runs });
    TOP.offer({ score: G.score, jumps: G.log, height: round(G.top) });
  }
  const dotsOf = tag => Array.from({ length: JUMPS }, (_, i) => `<${tag} class="${['n', 'y', 'y', '', 'e'][G.log[i]?.[3]] || ''}"></${tag}>`).join('');
  const result = () => { // 一局的成绩卡：一句话、分数滚上去、十跳各怎么样、三个数
    const e = $('skr'), first = e.hidden, stat = (n, v) => `<div><dt>${say(n)}</dt><dd>${v}</dd></div>`; e.hidden = false; hint('again');
    e.innerHTML = `<h3>${say(G.why)}</h3><i class="${G.rec ? 'rec' : ''}">${num(G.score)}</i><ul aria-hidden="true">${dotsOf('li')}</ul><dl>${stat(G.rec ? UI.first : UI.best, num(best.s))}${stat(UI.high, `${round(G.top)}<small>${say(UI.m)}</small>`)}${stat(UI.row, G.most)}</dl><div class="tp"></div>`; TOP.paint(); if (!first) return;
    e.animate([{ opacity: 0, transform: 'translateY(18px) scale(.98)' }, { opacity: 1, transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.2,.7,.2,1)' }); const n = e.querySelector('i'), to = G.score, t0 = performance.now(); (function roll(t) { const u = min(1, max(0, t - t0) / 800); n.textContent = num(round(to * (1 - (1 - u) ** 3) / 10) * 10); if (u < 1 && n.isConnected) requestAnimationFrame(roll); })(t0);
  };
  function finish() { G.at = 'end'; G.t = 0; G.why = UI.done; save(); $('skn').classList.remove('on'); $('skt').classList.remove('on'); $('skp').innerHTML = ''; buzz([30, 40, 30, 40, 60]); result(); }
  function anew() { $('skr').hidden = true; fresh(); Object.assign(G, { at: 'run', t: 0 }); paintScore(); }
  function getUp() { $('skr').hidden = true; Object.assign(FLY, { loose: null, s: 0, f: 0, h: 0, air: .6 }); fresh(); Object.assign(G, { at: 'up', t: 0, S: 0, F: 0 }); FLY.v = 3.4; W3.boom(60, .8); scrape(.4, 1200, .3); ding(3); S.play = true; paintScore(); }

  // 中途重来：已经落稳的分照样算一局成绩，不白玩
  function redo() { if (!busyRun()) return; if (G.score > 0) save(); reset(); G.press = false; G.id = null; G.t = 0; slow = 1; pad.animate([{ backgroundColor: '#fff' }, { backgroundColor: '#fff0' }], { duration: 380, easing: 'ease-out' }); try { wake(); scrape(.4, 1800, .25); } catch (e) { } }
  const busyRun = () => gaming() && G.at !== 'down' && G.at !== 'end' && (G.log.length > 0 || G.at === 'air');

  // 一根手指：按下、松开
  function down() { if (!gaming() || G.press || G.at === 'run' && (G.log.length >= JUMPS || G.log.length && G.t < .3) /* 刚落地还在连点的，不算起跳 */) return; wake(); G.press = true; G.held = 0; btn.classList.add('down'); if (G.at === 'air') { G.brace = low(); if (!G.brace) trick(); } else if (G.at === 'down' || G.at === 'end') { if (G.t > .7) { G.at === 'end' ? anew() : getUp(); if (G.at === 'run') { G.press = false; btn.classList.remove('down'); } } else { G.press = false; btn.classList.remove('down'); } } }
  function up() { if (!G.press) return; G.press = false; btn.classList.remove('down'); if (G.at === 'load') go(); else if (G.at === 'run' && G.t > .06) { G.p = 0; go(); } }

  let slow = 1;
  function step(dt0) { // 每帧一次。返回放慢以后的时间，雪道跟着一起慢
    W3 ||= world(); W3.root.visible = true; const real = dt0; let dt = dt0 * slow; G.t += dt; G.clock += dt; if (G.show < G.score) { G.show = min(G.score, G.show + max(10, round((G.score - G.show) * min(1, real * 9) / 10) * 10)); if (G.at !== 'down' && G.at !== 'end') paintScore(); } FLY.n++; FLY.wave = G.clock * 13; if (G.press) G.held += real;
    if (!S.play && G.at !== 'down') { S.play = true; ui(); } S.goal = S.tour = null; let want = 1, k = 44 + 4 * sin(G.clock * 3), p = 20, air = 0, g = 0;
    if (G.at === 'run' && G.log.length >= JUMPS && G.t > 1.4) finish();
    if (G.at === 'run' || G.at === 'end') {
      const q = min(1, G.t / .5); if (G.squash) { const u = G.squash * exp(-G.t * 5) * cos(G.t * 7); k += 58 * u; p += 16 * u; air = .5 * exp(-G.t * 3); if (q === 1) G.squash = 0; }
      FLY.s = near(FLY.s, 0, 7, dt); FLY.f = near(FLY.f, 0, 7, dt); if (G.at === 'end') hint('again'); else if (G.press) { G.at = 'load'; G.p = 0; rise(); } if (G.at !== 'end') hint(G.runs || G.combo > 1 ? '' : G.combo ? '' : 'hint');
    }
    if (G.at === 'load') { { const q = floor(G.p * 6); G.p = min(1, G.p + real / .85); if (floor(G.p * 6) > q) buzz(6 + 2 * q); } k = 48 + 62 * G.p + (G.p === 1 ? 1.5 * sin(G.clock * 60) : 0); p = 22 + 20 * G.p; FLY.s = near(FLY.s, 0, 9, dt); FLY.f = near(FLY.f, 0, 9, dt); hint(''); }
    if (G.at === 'air') {
      // 转：排着的招越多转得越快。快落地还没转完就放慢，让人捏把汗
      const r = left(), n = max(1, r / T2), top = T2 * (1.75 + .55 * (n - 1)) * (G.press && !G.brace && G.held > HOLD && r < 1.5 * T2 ? 1.8 : 1); /* 按住摆姿势：先赶紧转完，人正过来，再摆 */ G.w = near(G.w, min(top, 10 * r + .6), 20, dt); if (r > .001) { const u = min(1, G.w * dt / r); FLY.s += (G.S - FLY.s) * u; FLY.f += (G.F - FLY.f) * u; if (left() < .05 && G.end < 0) G.end = G.t; } if (left() >= .05) G.end = -9;
      FLY.v -= G.g * dt; FLY.h += FLY.v * dt; G.high = max(G.high, FLY.h); G.top = max(G.top, FLY.h); const eta = FLY.v < 0 ? FLY.h / -FLY.v : 9;
      want = FLY.h > 3 && abs(FLY.v) < 4 ? .55 : eta < .22 && left() > .3 ? .5 : 1; if (G.press && !G.brace && !low() && G.held > HOLD) { if (left() < .7) { if (G.posing == null) strike(); else if ((G.posing += real) > 1.1) strike(); g = 1; want = min(want, .5); } } else G.posing = null;
      k = g ? [100, 96, 96, 10, 112, 16][FLY.pose] : G.press && G.brace ? 74 : eta < .25 ? 34 : left() > .1 ? 84 : 62; p = g ? [36, 40, 30, -6, 10, 4][FLY.pose] : 24; air = left() > .3 && !(G.press && G.brace) ? .55 : 1;
      while (G.seen < SIGHTS.length && FLY.h >= SIGHTS[G.seen][0]) { hint(''); G.hush = G.t + 2.2; flash('skt', `${say(SIGHTS[G.seen][1])}`, 2200); G.ns++; G.pts += 200 * ++G.seen; ding(12, .6); }
      hint(G.t < G.hush || G.runs > 1 || G.combo > 2 ? '' : FLY.v > -2 ? 'air' : 'safe'); if (FLY.h <= 0 && FLY.v < 0) touch();
    }
    if (G.at === 'up') { FLY.v -= 12 * dt; FLY.h += FLY.v * dt; air = 1; k = 60; if (FLY.h <= 0) { FLY.h = FLY.v = 0; Object.assign(G, { at: 'run', t: 0, squash: .4 }); W3.boom(24, .5); scrape(.3); } }
    if (G.at === 'down') { // 头朝下插进雪里，腿在外面蹬两下；板子往山下溜
      const d = G.slide, q = 1 - exp(-dt * 16); FLY.f += (G.F1 - FLY.f) * q; FLY.h += (-.98 - FLY.h) * q; k = 26 + 24 * sin(G.clock * 15) * exp(-G.t * .9) + 6; p = 8; air = 1; if (G.t < .75) hint(''); d.z += min(11, 1.5 + 6 * G.t) * dt; d.x += .5 * dt * sin(d.yaw); d.yaw += (.9 * exp(-G.t)) * dt;
      FLY.loose = new THREE.Matrix4().makeRotationY(d.yaw).setPosition(d.x, .02, d.z); if (G.t > .75 && $('skr').hidden) result(); G.sp = near(G.sp, 0, 9, dt);
    } else G.sp = SP;
    FLY.k = near(FLY.k, k, G.at === 'load' ? 12 : 16, dt); FLY.p = near(FLY.p, p, 12, dt); FLY.air = near(FLY.air, air, 10, dt); FLY.g = near(FLY.g, g, g ? 14 : 22, dt); btn.style.setProperty('--p', G.at === 'load' ? G.p.toFixed(3) : 0);
    // 镜头：在侧后方跟着人，越高离得越远；往下掉时先看到地
    const wide = document.body.classList.contains('desk') && innerWidth >= 1000, h = max(0, FLY.h), side = GOOFY ? -1 : 1, low3 = ss(0, 5, h); G.shake = near(G.shake || 0, 0, 9, real); const sx = G.shake * sin(G.clock * 71); FLY.look = 1.08 + h + .5 * low3 - (G.at === 'air' ? max(-1, min(1, FLY.v * .06)) * .5 : 0) + sx * .5 - (G.at === 'down' ? .25 - (wide ? .4 : .95) * min(1, G.t) : G.at === 'end' ? -.75 * !wide * min(1, G.t * 1.5) : 0); eye.vaz = eye.vel = eye.vr = eye.vy = 0; eye.az = side * (-122 + 10 * low3) + sx * 4; eye.el = 9 - 11 * low3; eye.r = near(eye.r, (6.4 + 2.6 * low3 + min(2.4, h * .06)) * (1 - .3 * FLY.g) * (G.at === 'end' && !wide ? 1.22 : 1) + (G.at === 'load' ? -.7 * G.p : 0), 5, real);
    face(); if ($('skq').hidden === busyRun()) $('skq').hidden = !busyRun(); W3.step(dt, z(), G.clock); slow = near(slow, want, 14, real); return dt;
  }

  /* ---------- 排行榜 ---------- */
  // 名字、旗和编号存在这台设备上；成绩交给 edge-functions/api/sky.js，那边按每一跳重新算分。没留名就什么都不交
  const FLAGS = 'AD AE AF AG AI AL AM AO AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BM BN BO BR BS BT BW BY BZ CA CD CF CG CH CI CK CL CM CN CO CR CU CV CW CY CZ DE DJ DK DM DO DZ EC EE EG ER ES ET FI FJ FM FO FR GA GB GD GE GG GH GI GL GM GN GQ GR GT GU GW GY HK HN HR HT HU ID IE IL IM IN IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MG MH MK ML MM MN MO MR MS MT MU MV MW MX MY MZ NA NE NG NI NL NO NP NR NU NZ OM PA PE PG PH PK PL PR PS PT PW PY QA RO RS RU RW SA SB SC SD SE SG SI SK SL SM SN SO SR SS ST SV SY SZ TC TD TG TH TJ TL TM TN TO TR TT TV TZ UA UG US UY UZ VA VC VE VG VI VN VU WS XK YE ZA ZM ZW'.split(' ');
  const TOP = (() => {
    const KEY = 'mindski-sky-me', put = () => { try { localStorage.setItem(KEY, JSON.stringify(me)); } catch (e) { } }; let me; try { me = JSON.parse(localStorage.getItem(KEY)); } catch (e) { } if (!/^[0-9a-f]{20}$/.test(me?.id)) me = { id: [...crypto.getRandomValues(new Uint8Array(10))].map(v => v.toString(16).padStart(2, '0')).join(''), name: '', flag: null };
    let data = null, todo = null, busy = false, err = '', tab = 'week', asked = false; const esc = s => String(s).replace(/[&<>"]/g, c => `&#${c.charCodeAt()};`);
    const flag = c => FLAGS.includes(c) ? String.fromCodePoint(...[...c].map(x => 127397 + x.charCodeAt())) : '', mineFlag = () => me.flag ?? (FLAGS.includes(data?.here) ? data.here : ''), place = c => { try { return new Intl.DisplayNames([zh() ? 'zh-CN' : 'en'], { type: 'region' }).of(c); } catch (e) { return c; } };
    let last = Promise.resolve(); const talk = make => last = last.then(() => talk0(make?.())); // 一次只跟接口说一句，后来的排队
    async function talk0(body) {
      busy = true; err = ''; const run = body?.jumps && todo, stop = new AbortController(), late = setTimeout(() => stop.abort(), 15000); let good = false; paint();
      try {
        const r = await fetch('/api/sky', body ? { method: 'POST', signal: stop.signal, headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) } : { signal: stop.signal, headers: { 'x-id': me.id } }), d = await r.json();
        if (r.ok && Array.isArray(d.week)) { good = true; data = d; if (run === todo) todo = null; } else err = d.error === 'name' ? 'bad' : d.error === 'too_many' ? 'many' : 'lost';
      } catch (e) { err = 'lost'; }
      clearTimeout(late); busy = false; paint(); if (good && !body && todo && me.name) send(); return good;
    }
    const send = (who = me) => talk(() => ({ id: me.id, name: who.name, flag: who.flag ?? '', ...(todo && { jumps: todo.jumps, height: todo.height }) }));
    const form = edit => { const f = mineFlag(), all = FLAGS.map(c => [c, place(c)]).sort((a, b) => a[1].localeCompare(b[1], zh() ? 'zh-CN' : 'en')), first = FLAGS.includes(data?.here) ? [[data.here, place(data.here)]] : []; return `<form class="nm"><label><span class="fl">${flag(f) || '<svg width="20" height="22" viewBox="0 0 20 22" fill="none" stroke="#8b96ae" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 21V2h13l-3 4.5L16 11H3"/></svg>'}</span><select aria-label="${say(UI.where)}"><option value="">${say(UI.none)}</option>${[...first, ...all.filter(x => x[0] !== first[0]?.[0])].map(([c, n]) => `<option value="${c}"${c === f ? ' selected' : ''}>${flag(c)} ${esc(n)}</option>`).join('')}</select></label><input name="name" maxlength="12" autocomplete="nickname" enterkeyhint="done" placeholder="${say(UI.name)}" aria-label="${say(UI.name)}" value="${esc(me.name)}"><button>${say(edit ? UI.edit : UI.save)}</button></form><em role="alert"></em>`; };
    const wire = box => {
      const f = box.querySelector('.nm'); if (!f) return; const s = f.querySelector('select'), i = f.querySelector('input'); i.onkeydown = e => e.stopPropagation(); s.onchange = () => { me.flag = s.value; const v = i.value; put(); f.querySelector('.fl').textContent = flag(s.value) || '–'; i.value = v; };
      f.onsubmit = async e => { e.preventDefault(); const name = i.value.trim(); if (!name) return i.focus(); i.blur(); const who = { name, flag: s.value }; if (await send(who)) { const first = !me.name; Object.assign(me, who); put(); if (typeof window.track === 'function') window.track('sky_named', { first, flag: !!who.flag }); editing = false; q('footer').innerHTML = ''; paint(); } };
    };
    // 摔倒或滑完以后，成绩下面那一块：没留名就让人留名，留过就直接交，告诉他第几
    const place1 = k => { const m = data?.mine?.[k]; return m ? zh() ? `${say(UI[k])}第 ${num(m.rank)} 名` : `#${num(m.rank)} ${say(UI[k]).toLowerCase()}` : ''; };
    const pass = n => zh() ? `再多 ${num(n.gap + 10)} 分就超过${/^[\x00-\x7f]/.test(n.name) ? ' ' : ''}${esc(n.name)}` : `${num(n.gap + 10)} more to pass ${esc(n.name)}`;
    function paint() {
      const box = document.querySelector('#skr .tp'); if (box && !$('skr').hidden) {
        const asks = todo && !me.name, had = box.querySelector('.nm'); if (asks && had) { had.querySelector('button').disabled = busy; had.nextElementSibling.textContent = err ? say(UI[err]) : busy ? say(UI.wait) : ''; if (me.flag == null && data?.here && !had.dataset.here) { const v = had.querySelector('input').value, on = document.activeElement === had.querySelector('input'); if (!on) { box.innerHTML = form(); wire(box); box.querySelector('input').value = v; box.querySelector('.nm').dataset.here = 1; } else { const f = mineFlag(); if (f) { had.querySelector('.fl').textContent = flag(f); had.querySelector('select').value = f; } } } }
        else if (asks) { box.innerHTML = form(); if (data) box.querySelector('.nm').dataset.here = 1; wire(box); }
        else if (!me.name) box.innerHTML = '';
        else if (err) { box.innerHTML = `<span>${say(UI[err])}</span><button class="go">${say(err === 'bad' ? UI.top : UI.retry)}</button>`; box.querySelector('.go').onclick = () => err === 'bad' ? open() : send(); }
        else if (busy) box.innerHTML = `<span>${say(UI.wait)}</span>`;
        else if (data?.mine) { const n = data.mine.week?.next; box.innerHTML = `<span><b class="fl" style="display:inline;margin:0;font-size:18px">${flag(me.flag)}</b> ${['week', 'all'].map(place1).filter(Boolean).join(zh() ? '，' : ', ')}</span>${n ? `<span>${pass(n)}</span>` : ''}`; }
        else box.innerHTML = '';
      }
      if (zed.open) list();
    }
    app.insertAdjacentHTML('beforeend', '<dialog id="skz"><header><nav></nav><button data-x><svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M3 3l12 12M15 3L3 15"/></svg></button></header><p></p><ol></ol><footer></footer></dialog>'); const zed = $('skz'), q = s => zed.querySelector(s);
    // 前三名各占一座山：旗、名次、名字、分数在同一条竖线上，第二和第三左右一样高，靠名次认；没挂旗的是白旗；没人的山空着
    const HILL = `<svg viewBox="0 0 400 262" preserveAspectRatio="none" aria-hidden="true"><defs>${[['a', '#5871ab', '#1b2d58'], ['b', '#40578f', '#14234a']].map(([k, x, y]) => `<linearGradient id="skz${k}" x1="0" y1="0" x2="0" y2="1"><stop stop-color="${x}"/><stop offset="1" stop-color="${y}" stop-opacity="0"/></linearGradient>`).join('')}</defs><path d="M-90 262L72 112L108 150L130 142L236 262Z" fill="url(#skzb)"/><path d="M72 112L44 138L56 134L66 144L76 134L88 142L99 140.5Z" fill="#dde6fa" opacity=".9"/><path d="M490 262L328 112L292 150L270 142L164 262Z" fill="url(#skzb)"/><path d="M328 112L356 138L344 134L334 144L324 134L312 142L301 140.5Z" fill="#dde6fa" opacity=".9"/><path d="M40 262L142 134L164 120L200 78L236 120L258 134L360 262Z" fill="url(#skza)"/><path d="M200 78L164 120L158 124L176 119L188 131L200 117L212 131L224 119L242 124L236 120Z" fill="#eef3ff"/>`, BARE = '<svg viewBox="0 0 32 20" aria-hidden="true"><path d="M0 0L30 10L0 20Z" fill="#fff"/></svg>';
    // 各家手机的国旗字符四周留白不一样，直接摆会和旗杆隔开。所以先画出来，把留白裁掉，左边正好贴着杆
    const cut = {}; let drawn = /iPhone|iPad|Mac|Android/.test(navigator.userAgent); const ready = () => { if (drawn) return; drawn = true; document.fonts.load('64px Flags', flag('CN')).then(() => { for (const k in cut) delete cut[k]; if (zed.open) list(); }, () => { }); };
    const cloth = c => cut[c] ??= (() => {
      const N = 128, e = document.createElement('canvas'), x = e.getContext('2d', { willReadFrequently: true }); e.width = e.height = N; x.font = '84px "Apple Color Emoji","Noto Color Emoji",Flags,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(flag(c), N / 2, N / 2); const d = x.getImageData(0, 0, N, N).data; let l = N, t = N, z = 0, b = 0;
      for (let i = 3; i < d.length; i += 4) if (d[i] > 150) { const q = (i >> 2) % N, w = i >> 2 >> 7; l = min(l, q); z = max(z, q); t = min(t, w); b = max(b, w); } if (z <= l) return ''; const o = document.createElement('canvas'); o.width = z - l + 1; o.height = b - t + 1; o.getContext('2d').drawImage(e, -l, -t); return `<img src="${o.toDataURL()}" alt="">`;
    })();
    let editing = false;
    function list() {
      zed.setAttribute('aria-label', say(UI.top)); q('[data-x]').setAttribute('aria-label', say(UI.closeTop)); q('nav').innerHTML = ['week', 'all'].map(k => `<button data-k="${k}" class="${k === tab ? 'on' : ''}" aria-pressed="${k === tab}">${say(UI[k])}</button>`).join(''); q('p').textContent = tab === 'week' ? say(UI.monday) : say(UI.ever);
      const rows = data?.[tab], m = data?.mine?.[tab], line = (r, i) => `<li class="${r.me ? 'me' : ''}${i < 4 ? ` top p${i}` : ''}"><span>${num(i)}</span><span class="fl"${flag(r.flag) ? ` role="img" aria-label="${esc(place(r.flag))}"` : ''}>${i < 4 ? `<i></i>${flag(r.flag) ? cloth(r.flag) : BARE}` : flag(r.flag)}</span><b dir="auto">${esc(r.name)}</b><span>${num(r.score)}</span></li>`, n = rows?.length || 0;
      const say0 = !rows ? err ? say(UI[err]) : '' : n ? '' : say(UI.empty);
      q('ol').innerHTML = `<div class="hill" role="presentation">${HILL}</svg>${say0 ? `<h3>${say0}</h3>` : ''}${(rows || []).slice(0, 3).map((r, i) => line(r, i + 1)).join('')}</div>${(rows || []).slice(3).map((r, i) => line(r, i + 4)).join('')}`;
      const ft = q('footer'), had = ft.querySelector('.nm'); if (!me.name && !todo) ft.innerHTML = ''; else if (!me.name || editing) { if (!had) { ft.innerHTML = form(!!me.name); wire(ft); } const em = ft.querySelector('em'); em.textContent = err && rows ? say(UI[err]) : ''; ft.querySelector('.nm button').disabled = busy; }
      else { const next = m?.next; ft.innerHTML = `<div class="you"><div>${m ? place1(tab) : esc(me.name)}<small>${next ? pass(next) : m ? say(UI.king) : say(UI.absent)}</small></div><button data-edit>${say(UI.rename)}</button></div>`; }
    }
    async function open() { ready(); editing = false; if (!zed.open) zed.showModal(); q('footer').innerHTML = ''; err = ''; list(); q('ol').scrollTop = 0; await talk(); }
    zed.onclick = e => { if (e.target === zed || e.target.closest('[data-x]')) return zed.close(); const b = e.target.closest('[data-k]'); if (e.target.closest('[data-edit]')) { editing = true; list(); return q('.nm input').focus(); } if (b) { tab = b.dataset.k; list(); q('ol').scrollTop = 0; q(`[data-k=${tab}]`).focus(); } };
    $('skw').onclick = open;
    return { ask() { if (!asked && !data) { asked = true; talk(); } }, offer(run) { if (run.score > 0 && !(todo?.score >= run.score)) todo = run; if (me.name && todo) send(); }, paint, words() { q('footer').innerHTML = ''; if (zed.open) list(); } };
  })();

  /* ---------- 手指和键盘 ---------- */
  pad.addEventListener('pointerdown', e => { if (e.target.closest('#sko,.tp,#skq') || e.button || G.id != null) return; e.preventDefault(); G.id = e.pointerId; try { pad.setPointerCapture(e.pointerId); } catch (x) { } down(); });
  // 手机上双击、长按不选字、不放大、不弹菜单。盖着开关的地方不能拦，拦了就不震
  pad.addEventListener('touchstart', e => { if (!e.target.closest('#sko,.tp,#skv,#skq')) e.preventDefault(); }, { passive: false }); document.addEventListener('selectionchange', () => { const q = getSelection(); if (gaming() && !q.isCollapsed && !document.activeElement?.matches('input,textarea')) q.removeAllRanges(); });
  // 苹果上按住蓄力时震：手指按着开关 0.2 秒以后，每越过开关中线就震一下。所以把开关挪来挪去，让手指一直在越线。
  // 要手指有一点点动系统才会报位置，纹丝不动就不震；松手那一下只有轻点才震。思路来自 vibration（MIT，github.com/ilyassesalama/vibration）
  if (TICK) {
    const v = $('skv'), FAR = 4000; let from = 0, last = 0, side = 0; const park = () => v.removeAttribute('style'), put = x => { const box = pad.getBoundingClientRect(); for (const [k, u] of Object.entries({ appearance: 'none', '-webkit-appearance': 'none', left: `${x - box.left - FAR * (side ? .75 : .25)}px`, bottom: 'auto', top: '0', width: FAR + 'px', height: '8px', margin: '0', 'clip-path': 'none', 'pointer-events': 'none' })) v.style.setProperty(k, u, 'important'); void v.offsetWidth; };
    v.addEventListener('touchstart', e => { if (e.touches.length === 1) from = performance.now(); }, { passive: true });
    v.addEventListener('touchmove', e => { const t = performance.now(); if (G.at !== 'load' || t - from < 250) return; if (t - last > 130 - 70 * G.p) { last = t; side ^= 1; } put(e.targetTouches[0].clientX); }, { passive: true });
    for (const k of ['touchend', 'touchcancel']) v.addEventListener(k, () => { if (!v.hasAttribute('style')) return; v.style.setProperty('display', 'none', 'important'); void v.offsetWidth; setTimeout(park); }, { passive: true });
  }
  const off = e => { if (e.pointerId === G.id) { G.id = null; up(); } }; ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(k => pad.addEventListener(k, off)); pad.addEventListener('contextmenu', e => e.preventDefault());
  const calm = () => { G.id = null; if (G.at === 'load') { G.at = 'run'; G.press = false; hush(); btn.classList.remove('down'); } else up(); }; addEventListener('blur', calm); document.addEventListener('visibilitychange', calm);
  // 空格就是“咻”。用鼠标点过别的按钮，焦点还留在那上面，也不算数；只有用 Tab 走到那个按钮上，空格才是按它
  let tabbed = false; addEventListener('keydown', e => { if (e.key === 'Tab') tabbed = true; }, true); addEventListener('pointerdown', () => { tabbed = false; }, true);
  const mine = e => gaming() && $('map').hidden && e.code === 'Space' && !document.querySelector('dialog[open]') && !e.target.closest?.('input,textarea,select,#card.menu,#pop' + (tabbed ? ',#sko,.tp,#skq,#mtop' : ''));
  addEventListener('keydown', e => { if (mine(e)) { e.preventDefault(); if (e.target.matches?.('button,a')) e.target.blur(); if (!e.repeat) down(); } }); addEventListener('keyup', e => { if (mine(e) || e.code === 'Space' && G.press) { e.preventDefault(); up(); } });
  btn.onclick = e => { if (!e.detail && !e.pointerType) { down(); setTimeout(up, 700); } }; // 读屏软件点按钮，没有按下和松开
  $('skq').onclick = redo; addEventListener('keydown', e => { if (e.code === 'KeyR' && !e.repeat && !e.metaKey && !e.ctrlKey && !e.altKey && $('map').hidden && !e.target.closest?.('input,textarea,dialog')) redo(); });
  $('skl').onclick = () => fold(false); $('skf').onclick = () => fold(true);
  if (still.matches) $('skf').remove(); // 系统设了减少动态效果，就只留教程
  window.__sky = { step, reset, G }; new MutationObserver(words).observe(document.documentElement, { attributeFilter: ['lang'] }); reset(); words();
  if (S.lv === FUN && !S.fi && !window.__film) fold(true); // 这个文件来晚了，课已经打开
}; if (window.__app) start(); else window.__skyGo = start; }
