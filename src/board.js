// 单板这一边：路线图上的“双板 / 单板”开关。mindski.pro/#snowboard 直接打开单板路线图。“满天飞”的小游戏在 sky.js
(() => {
  const $ = id => document.getElementById(id), map = $('map');
  const zh = () => document.documentElement.lang.startsWith('zh');
  document.head.insertAdjacentHTML('beforeend', `<style>
#kind{display:inline-flex;gap:0;margin:14px 0 4px;padding:3px;border-radius:24px;background:#060d1e99;box-shadow:inset 0 1px 3px #0000004d}#kind button{min-height:44px;padding:0 24px;border-radius:21px;font-size:15px;color:#ccd8ec}#kind [aria-pressed=true]{background:#fff;color:#0a1222!important;font-weight:700}
</style>`);
  const names = [], name = () => names.forEach(f => f(zh())); new MutationObserver(name).observe(document.documentElement, { attributeFilter: ['lang'] });

  { // 路线图上切双板和单板
    map.querySelector('.hd').insertAdjacentHTML('afterend', '<div id="kind" role="group"><button></button><button></button></div>'); const [ski, snow] = $('kind').children;
    const mark = () => { const on = map.classList.contains('snow'); ski.setAttribute('aria-pressed', !on); snow.setAttribute('aria-pressed', on); }; window.__side = mark; mark();
    names.push(z => { ski.textContent = z ? '双板' : 'Ski'; snow.textContent = z ? '单板' : 'Snowboard'; });
    const turn = on => { window.__app.side(on); if (on && typeof window.track === 'function') window.track('snowboard_opened'); }; ski.onclick = () => turn(false); snow.onclick = () => turn(true);
    const open = on => { window.phoneUI?.close(); if ($('mname').getAttribute('aria-expanded') === 'true') $('mname').click(); if (map.hidden) $('home').click(); turn(on); };
    document.addEventListener('click', e => { if (e.target.closest('[data-snow]')) open(!window.__app.board()); });
    const direct = () => { if (location.hash === '#snowboard') open(true); }; addEventListener('hashchange', direct); const wait = setInterval(() => { if (window.__app) { clearInterval(wait); direct(); } }, 50);
  }
  name();
})();
