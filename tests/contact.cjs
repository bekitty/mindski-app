// 雪板和雪的接触：每个动作、每种错误、每一刻，从板头到板尾逐点量板刃离雪面多远。
// 压雪道上，板刃必须一直切在雪里，不能悬空，也不能陷太深；蘑菇里脚下不能悬空，板头板尾切进雪包有上限。加新动作不用改这里
global.THREE = require('../src/three.min.js');
const fs = require('fs'), path = require('path');
(0, eval)(['pose.js', 'lessons.js', 'drills.js', 'ride.js', 'ride-lessons.js'].map(f => fs.readFileSync(path.join(__dirname, '../src', f), 'utf8')).join('\n').replace(/^const |^let /gm, 'var '));
const N = 72, cm = v => (v * 100).toFixed(1) + ' 厘米'; let bad = 0, runs = 0;
// 单板：离地的时刻不算。板头板尾本来就翘起来，粉雪里换刃时板头会露出一点，所以只量有效板刃那一段；换刃那一刻板是平的，刚好贴着雪面
const onBoard = (m, level) => {
  const kinds = [...new Set(LEVELS.filter(l => l.board).flatMap(l => l.c.flatMap(c => (c.faults || []).filter(f => (f.mv ?? l.mv) === level).map(f => f.k))))];
  for (const err of [null, ...kinds]) {
    let high = -9, low = 9, at = ''; runs++;
    for (let i = 0; i < N; i++) {
      const p = i / N * 2 * Math.PI, z0 = pathAt(m, p).z, g = solve(level, p, err ? { [err]: 1 } : {}, .3, 4)[0]; if (g.air > .01 || m.nose && Math.abs(m.nose(p)) > .02) continue;
      for (const z of [-.55, -.3, 0, .3, .55]) { const w = boardCut(z), d = Math.min(...[-1, 1].map(e => { const q = g.base.clone().addScaledVector(g.xl, e * w).addScaledVector(g.zl, z).addScaledVector(g.up, boardBend(z, g.flexF, g.flexB) + boardRise(z) + e * w * (g.twist || 0) * z); return q.y - (m.deep || (m.bump ? under0(m, q.x, z0 + q.z) : 0)); })); if (!(d <= high)) { high = d; at = `${(p / Math.PI).toFixed(2)}π，离中间 ${z} 米`; } low = Math.min(low, d); }
    }
    const ok = m.deep ? high < .03 && low > -.4 : m.bump ? high < .09 && low > -.17 : high < .004 && low > -.075;
    if (!ok) { bad++; console.log('单板接触不对', `动作 ${level}/${err || '正确'}`, '最高', cm(high), at, '最深', cm(low)); }
  }
};
// 单板：手和前臂不能穿进大腿和躯干。抓板那一招手本来就要伸到腿边，不量
const near = (p, a, b) => { const v = b.clone().sub(a), u = Math.max(0, Math.min(1, p.clone().sub(a).dot(v) / v.lengthSq())); return [p.distanceTo(a.clone().addScaledVector(v, u)), u]; };
const arms = (m, level) => {
  if (level === RIDE.grab) return; let least = 9, at = ''; runs++;
  for (let i = 0; i < N; i++) {
    const p = i / N * 2 * Math.PI, st = solve(level, p, 0), mid = k => st.legs[0][k].clone().add(st.legs[1][k]).multiplyScalar(.5), hip = mid('hip'), top = hip.clone().lerp(mid('shoulder'), .8);
    st.legs.forEach((g, j) => { for (const u of [.35, .6, .8, 1, 1.12]) {
      const c = g.elbow.clone().lerp(g.hand, u), r = u > .75 ? .045 : .04, see = (d, what) => { if (!(d >= least)) { least = d; at = `${(p / Math.PI).toFixed(2)}π ${j ? '后' : '前'}手碰到${what}`; } };
      for (const l of st.legs) { const [d, v] = near(c, l.hip, l.knee); see(d - r - (.088 - .025 * v), '大腿'); } see(near(c, hip, top)[0] - r - .125, '躯干');
    } });
  }
  if (!(least > -.004)) { bad++; console.log('手穿进身体', `动作 ${level}`, cm(least), at); }
};
MOVES.forEach((m, level) => {
  if (m.board) { if (!m.drill) arms(m, level); return onBoard(m, level); }
  if (m.deep) { // 粉雪：脚下一直埋在雪里，不会低过最深处；杖尖点杖时插进雪里，其余时间离开雪面，不能一路拖着
    let top = -9, low = 9, inn = 0, deepest = 0; for (let i = 0; i < N; i++) for (const g of solve(level, i / N * 2 * Math.PI, {}, .3).legs) { top = Math.max(top, g.base.y - m.deep); low = Math.min(low, g.base.y); const d = g.tip.y - m.deep; if (d < 0) inn++; deepest = Math.min(deepest, d); }
    runs++; if (top > -.05 || low < -.02 || inn / N / 2 > .25 || m.plant && deepest > -.05 || deepest < -.14) { bad++; console.log('粉雪接触不对', `动作 ${level}`, '脚下最高', cm(top), '最低', cm(low), '杖在雪里的时间', (inn / N / 2).toFixed(2), '最深', cm(deepest)); } return;
  }
  const kinds = [...new Set((LEVELS[level]?.board ? [] : LEVELS[level]?.c || []).flatMap(c => (c.faults || []).map(f => f.k)).filter(Boolean))];
  for (const err of [null, ...kinds]) {
    let high = -9, low = 9, foot = -9, at = '', tip = 0; runs++;
    for (let i = 0; i < N; i++) {
      const p = i / N * 2 * Math.PI, z0 = pathAt(m, p).z, drag = m.hands === 'drag', st = solve(level, p, err ? { [err]: 1 } : {}, .3, drag ? false : 4);
      for (const g of drag ? st.legs : st) {
        if (drag) tip = Math.max(tip, Math.abs(g.tip.y + .014));
        if (g.air > .01 || g.float > .01) continue; // 故意抬起来的那只板不算
        for (const z of [TAIL, -.5, -.25, 0, .25, .5, SHOVEL]) {
          const w = sideCut(z), d = Math.min(...[-1, 1].map(e => { const q = g.base.clone().addScaledVector(g.xl, e * w).addScaledVector(g.zl, z).addScaledVector(g.up, skiRise(z) + skiBend(z, g.flexF, g.flexB)); return q.y - under0(m, q.x, z0 + q.z); }));
          if (!(d <= high)) { high = d; at = `${(p / Math.PI).toFixed(2)}π，离脚 ${z} 米`; } low = Math.min(low, d); if (z === 0) foot = Math.max(foot, d);
        }
      }
    }
    const ok = tip < .004 && (m.bump ? foot < .05 && low > -.15 : high < -.001 && low > -.06);
    if (!ok) { bad++; console.log('接触不对', `动作 ${level}/${err || '正确'}`, '最高', cm(high), at, '最深', cm(low), '脚下最高', cm(foot), '杖尖偏差', cm(tip)); }
  }
});
console.log(`雪板接触：${runs} 种动作，${bad} 种不对`);
process.exit(bad ? 1 : 0);
