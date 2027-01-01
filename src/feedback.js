// 反馈框：课程页和小测试共用。页面上任何带 data-fb 的按钮都能打开它，地址后面加 #feedback 会直接打开
(() => {
  const words = {
    zh: { open: '提意见', kinds: ['没看懂', '动作不对', '出故障', '想看更多'], hint: '哪里不好用？', reach: '微信或邮箱（选填）', send: '发送', busy: '发送中', close: '关闭', done: '收到，谢谢', ok: '好', empty: '先写一句', many: '今天发太多了，明天再来', fail: '没发出去，再点一次', quiz: '小测试' },
    en: { open: 'Feedback', kinds: ['Unclear', 'Wrong', 'Broken', 'More'], hint: 'What should we fix?', reach: 'Email (optional)', send: 'Send', busy: 'Sending', close: 'Close', done: 'Got it, thanks', ok: 'OK', empty: 'Write something first', many: 'That’s a lot for today. Try again tomorrow', fail: 'Didn’t send. Tap again', quiz: 'Quiz' },
  };
  const lang = () => document.documentElement.lang.startsWith('zh') ? 'zh' : 'en', w = () => words[lang()];
  const KINDS = ['unclear', 'wrong', 'broken', 'more'];
  document.head.insertAdjacentHTML('beforeend', `<style>
#fb{--ink:#0a1222;--hot:#ff6a45;position:fixed;inset:auto 0 var(--kb,0px);width:100%;max-width:none;max-height:var(--vh,100%);margin:0;padding:8px 20px max(20px,env(safe-area-inset-bottom));border:0;border-radius:26px 26px 0 0;background:#f3f5fb;color:var(--ink);color-scheme:light;overflow:auto;overscroll-behavior:contain;font-size:16px;line-height:1.55;box-shadow:0 -20px 60px #050b1a66}
#fb::backdrop{background:#0a122299}#fb[open]{animation:fb .32s cubic-bezier(.2,.75,.25,1)}@keyframes fb{from{transform:translateY(40px);opacity:0}}
#fb *{box-sizing:border-box}#fb button{min-height:44px;color:var(--ink)!important}#fb .hd{display:flex;align-items:center;justify-content:space-between;gap:12px}#fb h2{margin:0;font-family:inherit;font-size:21px;font-weight:700;line-height:1.3}
#fb .x{flex:none;width:44px;height:44px;margin-right:-10px;display:grid;place-items:center}
#fb .kinds{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin:8px 0 14px}#fb .kinds button{padding:0 4px;white-space:nowrap;min-height:40px;border-radius:12px;background:#dfe4f0;font-size:15px}#fb .kinds [aria-pressed=true]{background:var(--ink);color:#fff!important;font-weight:700}
#fb textarea,#fb input{display:block;width:100%;margin:0;border:1.5px solid #c6cde0;border-radius:14px;background:#fff;color:var(--ink);font:inherit;font-size:16px;padding:12px 14px;outline:0;-webkit-appearance:none}#fb textarea{height:118px;resize:none}#fb input{margin-top:10px;height:50px}#fb :is(textarea,input):focus{border-color:var(--ink)}#fb ::placeholder{color:#6b7691;opacity:1}
#fb .er{margin:12px 2px 0;font-size:15px;color:#b3260a}#fb .er:empty{display:none}
#fb .send{width:100%;min-height:54px;margin-top:14px;border-radius:16px;background:var(--hot);font-size:17px;font-weight:700}#fb .send:disabled{opacity:.6}#fb .end{padding:22px 0 0;text-align:center}#fb :is(.end,h2):focus{outline:0}#fb [hidden]{display:none!important}
#fbo{display:none}@media(min-width:1160px){.desk #fbo{display:block;order:3;flex:none;white-space:nowrap;font-size:15px}}
@media(min-width:700px) and (min-height:521px){#fb{inset:0;margin:auto;width:460px;height:max-content;padding:16px 26px 26px;border-radius:24px}}
@media(prefers-reduced-motion:reduce){#fb[open]{animation:none}}
</style>`);
  const box = document.createElement('dialog'); box.id = 'fb'; box.className = 'ph-no-capture'; box.setAttribute('aria-labelledby', 'fbt');
  box.innerHTML = `<form novalidate><div class="hd"><h2 id="fbt" tabindex="-1" autofocus></h2><button type="button" class="x"><svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="M3 3l12 12M15 3L3 15" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button></div><div class="kinds">${KINDS.map(k => `<button type="button" data-kind="${k}" aria-pressed="false"></button>`).join('')}</div><textarea maxlength="2000"></textarea><input maxlength="120" autocomplete="off" autocapitalize="off"><p class="er" role="alert"></p><button class="send"></button></form><div class="end" tabindex="-1" hidden><h2></h2><button type="button" class="send ok"></button></div>`;
  document.body.append(box);
  const q = s => box.querySelector(s), form = q('form'), text = q('textarea'), reach = q('input'), er = q('.er'), send = q('form .send'); let kind = '', draft = null; // 同一条反馈重发时用同一个 id，不会存成两条

  // 用户正在看哪里，和反馈一起发过来，省得再问
  const where = () => {
    if (window.__quiz) return `${w().quiz}${new URLSearchParams(location.search).get('t') ? ' · ' + (document.title) : ''}`;
    if (!window.__app) return 'MindSki';
    try { const S = window.__app.S, c = LEVELS[S.lv].c[S.ch], x = c.faults?.[S.fi] || c.drills?.[S.fi] || c.tiers?.[S.fi]; return [LEVELS[S.lv].name, `${S.ch + 1} ${CHAPTERS[c.drills ? 6 : S.ch]}`, x && (x.name || x.t)].filter(Boolean).join(' · '); } catch (e) { return 'MindSki'; }
  };
  const say = () => {
    const t = w(); q('#fbt').textContent = t.open; q('.x').setAttribute('aria-label', t.close); [...q('.kinds').children].forEach((b, i) => b.textContent = t.kinds[i]);
    for (const [e, s] of [[text, t.hint], [reach, t.reach]]) { e.placeholder = s; e.setAttribute('aria-label', s); }
    send.textContent = t.send; q('.end h2').textContent = t.done; q('.ok').textContent = t.ok;
  };
  const open = () => { if (box.open) return; window.track?.('feedback_opened'); form.hidden = false; q('.end').hidden = true; er.textContent = ''; say(); box.showModal(); if (matchMedia('(pointer:fine)').matches) text.focus(); };
  // 手机键盘弹出来时，把框抬到键盘上方
  const v = window.visualViewport, lift = () => { box.style.setProperty('--kb', Math.max(0, innerHeight - v.height - v.offsetTop) + 'px'); box.style.setProperty('--vh', v.height + 'px'); }; if (v) { v.addEventListener('resize', lift); v.addEventListener('scroll', lift); lift(); }

  document.addEventListener('click', e => { if (e.target.closest('[data-fb]')) open(); });
  addEventListener('hashchange', () => { if (location.hash === '#feedback') open(); });
  box.addEventListener('keydown', e => e.stopPropagation()); box.addEventListener('click', e => { if (e.target === box && !text.value) box.close(); });
  q('.x').onclick = q('.ok').onclick = () => box.close();
  q('.kinds').onclick = e => { const b = e.target.closest('button'); if (!b) return; kind = kind === b.dataset.kind ? '' : b.dataset.kind; [...q('.kinds').children].forEach(x => x.setAttribute('aria-pressed', x.dataset.kind === kind)); };
  form.onsubmit = async e => {
    e.preventDefault(); if (send.disabled) return; const t = w(); er.textContent = ''; if (!text.value.trim()) { er.textContent = t.empty; return text.focus(); }
    draft ||= { since: Date.now(), id: Math.random().toString(36).slice(2, 10).padEnd(8, '0') };
    send.disabled = true; send.textContent = t.busy; let status = 0; const stop = new AbortController(), late = setTimeout(() => stop.abort(), 30000);
    try {
      const r = await fetch('/api/feedback', { method: 'POST', signal: stop.signal, headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...draft, kind, text: text.value, contact: reach.value, where: where(), lang: lang(), device: `${matchMedia('(pointer:coarse)').matches ? 'phone' : 'desktop'} ${innerWidth}×${innerHeight}` }) });
      status = r.status; if (r.ok && !(await r.json()).ok) status = 0;
    } catch (x) { status = 0; }
    clearTimeout(late); send.disabled = false; send.textContent = t.send;
    if (status === 200) { window.track?.('feedback_sent', { kind: kind || 'none' }); draft = null; text.value = ''; kind = ''; [...q('.kinds').children].forEach(x => x.setAttribute('aria-pressed', false)); form.hidden = true; q('.end').hidden = false; q('.end').focus(); } else er.textContent = status === 429 ? t.many : t.fail;
  };

  // 电脑端入口：右上角
  const set = document.getElementById('mset'); if (set) { const b = document.createElement('button'); b.id = 'fbo'; b.dataset.fb = ''; set.before(b); }
  const name = () => { document.querySelectorAll('#fbo,#fbq').forEach(b => b.textContent = w().open); if (box.open) say(); }; name(); new MutationObserver(name).observe(document.documentElement, { attributeFilter: ['lang'] });
  if (location.hash === '#feedback') open();
})();
