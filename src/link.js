// 网址跟着课程走：打开 /carving/mistakes/banking 就到那个错误，翻页、换课、换错误时网址和标题一起换。
// 打开首页 mindski.pro：第一次先看路线图，点一个动作才进课；以后再来，直接打开上次看的那一课。别人发的课程链接始终打开那一课
// 英文的网址多一层 /en，换语言时网址一起换
// 旧链接 /#see=阶段,错误种类 照样能打开，打开后换成新网址
(() => {
  const old = () => { const m = /^#see=(\d+)(?:,(\w+))?$/.exec(location.hash), l = m && LEVELS[+m[1]]; if (!l) return; const ch = m[2] ? l.c.findIndex(c => c.faults) : 0, fi = m[2] ? l.c[ch].faults.findIndex(f => f.k === m[2]) : 0; return { lv: +m[1], ch, fi: Math.max(0, fi) }; };
  const first = old() || PAGES.find(location.pathname); const map = document.getElementById('map');
  const get = k => { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } }, keep = path => { try { localStorage.setItem('mindski-last', path); } catch (e) { } };
  const last = !first && location.hash !== '#snowboard' && PAGES.find(get('mindski-last')), met = !!get('mindski-map'); // 上次看到哪；看没看过路线图
  let home = !first && !last, ready = false, moving = false, quiet = false; // home：正停在首页的路线图上
  const show = p => {
    moving = true; const S = window.__app.S, tiers = LEVELS[p.lv].c[p.ch].tiers; window.__app.go(p.lv, p.ch, tiers ? p.fi : 0);
    if (S.fi !== p.fi) document.querySelector(`#mtext .chips [data-v="${p.fi}"]`)?.click(); moving = false; window.__url();
  };
  const top = () => { const p = PAGES.at('/', lang); if (location.pathname !== p) try { history.replaceState(null, '', p + location.hash); } catch (e) { } }; // 停在首页时，网址也跟着语言
  window.__url = () => { // 课程卡每次重画都会叫一次
    if (!ready || moving) return; const { lv, ch, fi } = window.__app.S; if (home && !map.hidden) return top(); // 还在首页的路线图上，网址还是 mindski.pro
    home = false; const own = PAGES.of(lv, ch, fi), path = PAGES.at(own, lang), was = PAGES.find(location.pathname); keep(own); document.title = PAGES.text({ lv, ch, fi }, LEVELS, CHAPTERS).title;
    if (location.pathname === path && !location.hash.startsWith('#see')) return;
    // 电脑上换一节课，浏览器的后退能回到上一节；同一节课里翻页不留记录。手机不留，免得微信底部多出一条导航栏
    const push = !quiet && !window.PHONE.matches && (was ? was.lv !== lv : !location.hash.startsWith('#see')); try { history[push ? 'pushState' : 'replaceState'](null, '', path); } catch (e) { }
  };
  const go = () => { const p = old() || PAGES.find(location.pathname); if (p) { moving = true; window.__app.closeMap(); show(p); } };
  addEventListener('popstate', () => { if (!ready || location.hash === '#feedback') return; if (old() || PAGES.find(location.pathname)) go(); else if (!home || map.hidden) { home = true; window.__app.openMap(); useLang(lang); top(); } }); // 退回首页，就回到路线图
  const wait = setInterval(() => { if (!window.__app) return; clearInterval(wait); ready = true;
    if (first) return show(first); if (!last) { window.__app.openMap(true); return top(); }
    quiet = true; show(last); quiet = false; if (!met || !map.hidden) window.__app.openMap(); // 只点开过别人的链接、还没见过路线图的，第一次来首页也先看路线图
  }, 50);
})();
