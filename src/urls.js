// 每节课、每个错误、每个练习的网址，例如 /carving/mistakes/banking。放在 lang.js 前面，用中文原文算，换语言不影响。
// 网址发出去就不能改：改名或删掉的，要在 OLD 里写上新网址。tests/urls.txt 是已经公开的清单
// 英文版每一页的网址都多一层 /en：/en/carving。这样分享出去，对方的软件抓到的标题和简介也是英文
const PAGES = (() => {
  const LESSON = { 直滑降: 'straight-run', 犁式刹车: 'wedge-stop', 犁式转弯: 'wedge-turn', 半犁式转弯: 'wedge-christie', 基础平行: 'parallel', 搓雪大弯: 'long-turns', 搓雪小弯: 'short-turns', 卡宾大弯: 'carving', 卡宾中弯: 'carving-medium', 卡宾小弯: 'carving-short', 陡坡: 'steeps', 蘑菇: 'moguls', 粉雪和野雪: 'powder' };
  const PART = ['', 'start', 'muscles', 'bones', 'forces', 'mistakes', 'drills', ''], TIER = ['', 'steady-speed', 'advanced'];
  const MISTAKE = {
    back: 'back-seat', bow: 'bent-over', loose: 'flat-skis', pinch: 'pinched-knees', cross: 'crossed-tips', side: 'one-sided', rotate: 'shoulders-first', inside: 'leaning-in', huge: 'wedge-too-wide', block: 'inside-ski-stuck',
    vski: 'v-skis', stem: 'stem', aframe: 'a-frame', hipback: 'hip-behind', pivot: 'twisting', flat: 'low-edge', park: 'edging-too-fast', bank: 'banking', follow: 'body-follows-skis', popup: 'popping-up', arms: 'hands-behind',
    noroll: 'no-edge-change', lift: 'lifting-the-ski', late: 'late-match', brake: 'late-braking', lag: 'late-edge', dump: 'hip-dump', stiff: 'stiff-legs', split: 'skis-apart', single: 'one-ski',
    bback: 'back-seat', bbow: 'bent-over', bbrake: 'back-foot-brake', bcatch: 'edge-catch', bflat: 'low-edge', bfollow: 'body-follows-board', bhill: 'leaning-uphill', blook: 'looking-down', bnose: 'front-heavy', bpop: 'popping-up', breach: 'reaching-for-the-snow', brun: 'riding-off', bskid: 'skidding', bstiff: 'stiff-legs', bswing: 'shoulders-first', btail: 'kicking-the-tail',
  };
  const slug = s => s.toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const list = [], add = (path, lv, ch, fi = 0) => list.push({ path, lv, ch, fi });
  LEVELS.forEach((l, lv) => {
    const top = '/' + (l.slug || LESSON[l.name]);
    l.c.forEach((c, ch) => {
      const part = c.fun ? 7 : c.drills ? 6 : ch, here = PART[part] ? `${top}/${PART[part]}` : top; add(here, lv, ch);
      if (c.tiers) c.tiers.forEach((t, i) => i && add(l.board ? `${here}/${slug(RIDE_EN[t.name])}` : `${top}/${TIER[i]}`, lv, ch, i)); // 单板的肌肉、骨骼、受力分前刃、后刃两页
      if (c.fun) c.fun.forEach((f, i) => add(`${top}/${slug(RIDE_EN[f.name])}`, lv, ch, i));
      if (c.faults) c.faults.forEach((f, i) => add(`${here}/${MISTAKE[f.k]}`, lv, ch, i));
      if (c.drills) c.drills.forEach((d, i) => add(`${here}/${slug(l.board ? RIDE_EN[d.t] : DRILL_EN[d.t])}`, lv, ch, i));
    });
  });
  const OLD = Object.fromEntries(['', '/switch', '/presses', '/ollie', '/flat-one-eighty', '/straight-air', '/grab', '/spin', '/boxes-and-rails'].map(p => ['/sky' + p, '/skytime' + p])); // '/旧网址': '/新网址'。满天飞的英文名后来定为 Skytime
  const english = p => /^\/en(\/|$)/.test(p), clean = p => { p = p.replace(/^\/en(?=\/|$)/, '').replace(/\/(index\.html)?$/, '') || '/'; return OLD[p] || p; };
  return {
    list, OLD, english,
    home: p => clean(p) === '/',
    at: (path, l) => l === 'en' ? '/en' + path : path, // 换成这种语言的网址
    find: p => list.find(x => x.path === clean(p)),
    of: (lv, ch, fi = 0) => list.filter(x => x.lv === lv && x.ch === ch && x.fi === fi).at(-1)?.path, // 有自己名字的优先：第一个错误是 /mistakes/xxx，不是 /mistakes
    // 标题和简介：先写最具体的那个名字。chapters、levels 传当前语言的
    text({ lv, ch, fi }, levels, chapters, whole) {
      const l = levels[lv], c = l.c[ch], subs = c.faults || c.drills || c.tiers || c.fun, x = !whole && subs?.[fi], s = x || c, part = c.fun ? '' : chapters[c.drills ? 6 : ch], own = x && !(c.tiers && !fi) && (x.name || x.t);
      const about = [x && x.do ? '' : s.t, s.do || s.d].filter(v => v?.trim()), end = /[。.!?！？]$/;
      return { title: [own || (ch ? part : ''), l.board ? (/[\u4e00-\u9fff]/.test(l.name) ? '单板' : 'Snowboard: ') + l.name : l.name, 'MindSki'].filter(Boolean).join(' · '), about: about.length ? about.map(v => end.test(v) ? v : v + (/[\u4e00-\u9fff]/.test(v) ? '。' : '. ')).join('') : l.goal };
    },
  };
})();
