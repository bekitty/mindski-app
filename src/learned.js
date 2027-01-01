// “练会了”打卡。看完和练会是两件事：看完记在 app.js 的 mindski-done，练会了记在这里，只有自己点才算。
// 哪些动作练会了存在这台设备上；同时告诉 edge-functions/api/learned.js，用来数多少人练会了。没发出去的下次打开再补
window.LEARNED = (() => {
  // base：从 Safari 带到主屏幕应用的那些，Safari 那边已经数过，这里不再报
  const KEY = 'mindski-learned', URL = '/api/learned', ENOUGH = 50; // 满 50 人才显示人数，免得冷清
  const get = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  let me; try { me = JSON.parse(get(KEY)); } catch (e) { } if (!/^[0-9a-f]{20}$/.test(me?.id) || !(me.mask >= 0) || !(me.seq >= 0) || !(me.sent >= 0)) me = { id: [...crypto.getRandomValues(new Uint8Array(10))].map(v => v.toString(16).padStart(2, '0')).join(''), mask: 0, seq: 0, sent: 0 };
  const own = !!get('mindski-me'), save = () => { try { localStorage.setItem(KEY, JSON.stringify(me)); } catch (e) { } }; // 打开过 #me 的设备只看数字，不算进去
  let counts = [], asked = false, busy = false, wait = 0, tries = 0; const has = i => !!(me.mask >> i & 1);
  async function talk(post) {
    if (busy) return; busy = true; const seq = me.seq, stop = new AbortController(), late = setTimeout(() => stop.abort(), 20000); let good = false;
    try {
      const r = await fetch(URL, post ? { method: 'POST', signal: stop.signal, headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id: me.id, seq, mask: me.mask & ~me.base }) } : { signal: stop.signal }), d = r.ok && await r.json();
      if (Array.isArray(d?.counts)) { good = true; counts = d.counts; if (post) { me.sent = seq; save(); } api.changed?.(); }
    } catch (e) { }
    clearTimeout(late); busy = false; if (good) tries = 0; if (me.seq > me.sent && !own && (good || tries++ < 2)) later(good ? 900 : 6000 * tries);
  }
  const later = ms => { clearTimeout(wait); wait = setTimeout(talk, ms, true); };
  if (me.seq > me.sent && !own) later(6000);
  addEventListener('pagehide', () => { if (!own && me.seq > me.sent) navigator.sendBeacon?.(URL, new Blob([JSON.stringify({ id: me.id, seq: me.seq, mask: me.mask & ~me.base })], { type: 'application/json' })); });
  const api = {
    has, changed: null, among: list => list.filter(has).length,
    toggle(i) { me.mask ^= 1 << i; me.seq++; save(); if (!own) later(900); if (typeof window.track === 'function') window.track(has(i) ? 'move_learned' : 'move_unlearned', { move: PAGES.of(i, 0) }); return has(i); },
    people: i => counts[i] >= ENOUGH ? counts[i] : 0,
    ask() { if (!asked) { asked = true; if (own || me.seq <= me.sent) talk(false); } }, // 要显示人数时才去问，每次打开网页只问一次
  };
  return api;
})();
