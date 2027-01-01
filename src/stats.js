// 统计：谁来了、看了哪一节、停多久、在哪里离开。别的脚本只调用 track(名字, 属性)，不碰统计服务，以后换服务只改 service 这一段。
// 统计出任何问题都不能影响网页。不记反馈的内容和联系方式（反馈框带 ph-no-capture，自动记录会跳过它），/inbox/ 不加载这个文件
(() => {
  const test = window.__stats, KEY = test ? test.key : 'phc_mvSZSeaM9iHbg4ZfpwgvBBDdwW2PVdYZXKkxMgHKguKf'; // PostHog 的公开 key（phc_ 开头），本来就会出现在网页里，不是密码
  const API = location.origin + '/api/m', NAMES = null; // 课程的中文名，打包时填进来，网页换成英文也按中文名统计
  const store = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) { } } };
  if (location.hash === '#me') store.set('mindski-me', '1'); // 用自己的手机或电脑打开 mindski.pro/#me，这台设备以后都不算进数据
  if (!KEY || !(test || /(^|\.)mindski\.pro$/.test(location.hostname)) || store.get('mindski-me') || navigator.doNotTrack === '1') { window.track = () => { }; return; }

  const id = store.get('mindski-visitor') || (() => { const v = 'v-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 12); store.set('mindski-visitor', v); return v; })();
  let ready = null, early = false; const queue = [];
  const service = {
    // 等画面出来再加载，不和 3D 抢网速
    start(done) {
      const s = document.createElement('script'); s.async = true; s.src = '/stats-sdk.js'; s.onload = () => {
        window.posthog.init(KEY, {
          api_host: API, ui_host: 'https://us.posthog.com', defaults: '2026-08-30', bootstrap: { distinctID: id }, persistence: 'localStorage', person_profiles: 'identified_only', respect_dnt: true,
          autocapture: { capture_copied_text: false }, capture_heatmaps: { flush_interval_milliseconds: 5000 }, rageclick: true, capture_pageview: false, capture_pageleave: true, capture_performance: { web_vitals: true, network_timing: false },
          disable_session_recording: true, // 每一帧都在改标签和连线，录屏会让手机发热，而且录不到 3D 画面
          disable_surveys: true, disable_product_tours: true, disable_conversations: true, disable_web_experiments: true, capture_dead_clicks: false, capture_exceptions: false, advanced_disable_feature_flags: true,
          loaded: p => { ['lesson', 'part', 'topic'].forEach(k => p.unregister(k)); done(); }, // 清掉上次停在哪一节
        });
      }; document.head.append(s);
    },
    // 不攒着一起发：攒的几秒里人走了，就漏记了
    send: (name, props) => window.posthog.capture(name, props, document.hidden ? { send_instantly: true, transport: 'sendBeacon' } : { send_instantly: true }), always: props => window.posthog.register(props),
    // 画面没出来就走了，这时统计脚本还没加载，直接发
    last(events) {
      const now = Date.now(), t = now.toString(16).padStart(12, '0'), r = crypto.getRandomValues(new Uint8Array(10)), h = [...r].map(b => b.toString(16).padStart(2, '0')).join(''), session = `${t.slice(0, 8)}-${t.slice(8)}-7${h.slice(0, 3)}-a${h.slice(3, 6)}-${h.slice(6, 18)}`;
      navigator.sendBeacon(API + '/batch/', new Blob([JSON.stringify({ api_key: KEY, batch: events.map(([event, properties]) => ({ event, timestamp: new Date(now).toISOString(), properties: { distinct_id: id, $session_id: session, $current_url: location.href, $host: location.host, $pathname: location.pathname, $referrer: document.referrer || '$direct', $screen_width: screen.width, $process_person_profile: false, ...properties } })) })], { type: 'application/json' }));
    },
  };
  const safe = f => (...a) => { try { return f(...a); } catch (e) { } };
  const track = window.track = safe((name, props) => { if (ready) service.send(name, props); else if (queue.length < 50) queue.push([name, props]); });

  // 现在看到哪里。没有课程的页面（小测试）返回 null
  const front = () => /^\/(en\/?)?$/.test(location.pathname);
  const where = () => {
    if (!window.__app || !NAMES) return null; const map = document.getElementById('map'); if (map && !map.hidden) return { lesson: front() ? '首页（路线图）' : '进阶路线图', part: '进阶路线图', topic: '' };
    const S = window.__app.S, l = NAMES.lessons[S.lv], c = l.parts[S.ch]; return { lesson: front() ? `首页（${l.name}）` : l.name, part: c.name, topic: c.subs[S.fi] || (c.steps ? `第 ${S.pg + 1} 步` : '') };
  };
  let place = null, key = '', since = 0, shown = 0, sent = false, page = '';
  const leave = () => { if (sent && place && shown >= 1) track('lesson_time', { ...place, seconds: Math.round(shown) }); shown = 0; };
  const look = safe(() => {
    if (location.pathname !== page) { page = location.pathname; track('$pageview'); }
    const w = where(), k = w && Object.values(w).join('|'), now = performance.now();
    if (k !== key) { leave(); key = k; place = w; sent = false; since = now; if (w) service.always(w); return; }
    shown += Math.min(5, (now - since) / 1000); since = now; if (place && !sent && shown >= .9) { sent = true; track('lesson_viewed', place); } // 快速翻过去的不算看过
  });
  const go = () => service.start(safe(() => { ready = true; if (early) page = location.pathname; queue.splice(0).forEach(([n, p]) => service.send(n, p)); look(); }));

  const load = document.getElementById('load'), secs = () => Math.round(performance.now() / 100) / 10; const boot = () => ({ seconds: secs(), retries: window.__boot?.tries || 0, why: window.__boot?.why || '' }); // 自动重试过几次，最后一次是因为什么
  let started = false, failed = false;
  const tick = safe(() => {
    if (document.hidden) return;
    if (!started) {
      if (load && !load.hidden) { if (!failed && document.querySelector('#wait button')) { failed = true; track('load_failed', boot()); started = true; go(); } return; }
      if (!load && document.readyState !== 'complete') return;
      started = true; if (load) track('site_loaded', boot()); setTimeout(go, 1200); // 让第一段动画先放顺
    } else if (ready) look();
  });
  setInterval(tick, 1000);
  document.addEventListener('visibilitychange', safe(() => {
    if (!document.hidden) { since = performance.now(); return; }
    if (ready) { look(); leave(); } else if (!early) { early = true; const ev = [['$pageview', {}]]; if (load && !started) ev.push(['left_while_loading', boot()]); service.last([...ev, ...queue.splice(0)]); }
  }));
})();
