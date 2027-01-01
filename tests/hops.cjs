// 跳跃的练习：人离开雪面以后只受重力。逐个量空中的重心加速度，必须等于重力；落地时雪的支撑力不能出现负数，也不能大得离谱。
// 只查写了 com（重心路线）的动作；新加跳跃时在 drills.js 用 leap 或 across2，这里会自动查到
global.THREE = require('../src/three.min.js');
const fs = require('fs'), path = require('path');
(0, eval)(['pose.js', 'lessons.js', 'drills.js'].map(f => fs.readFileSync(path.join(__dirname, '../src', f), 'utf8')).join('\n').replace(/^const |^let /gm, 'var '));
const N = 800, K = 8, G = 9.8; let bad = 0, runs = 0;
LEVELS.flatMap(l => l.c.flatMap(c => c.drills || [])).forEach(d => {
  const m = MOVES[d.mv]; if (!m.hop) return; runs++; if (!m.com) { bad++; console.log('没有写重心路线', d.t); return; }
  const dt = m.half * 2 / N, th = rad(m.slope), L = pathAt(m, 2 * Math.PI).z, S = Array.from({ length: N }, (_, i) => { const p = i / N * 2 * Math.PI, s = solve(d.mv, p, 0, th); return { y: s.com.y, z: s.com.z + s.path.z, hop: m.hop(p) }; });
  const at = i => { const k = Math.floor(i / N), s = S[i - k * N]; return { ...s, z: s.z + k * L }; }, acc = (i, k) => (at(i + K)[k] + at(i - K)[k] - 2 * at(i)[k]) / (K * dt) ** 2;
  let y = 0, z = 0, n = 0, top = 0, lo = 9, hi = -9;
  for (let i = 0; i < N; i++) {
    const w = [-K, 0, K].map(k => at(i + k).hop); top = Math.max(top, w[1]);
    if (w.every(v => v > .002)) { y += acc(i, 'y'); z += acc(i, 'z'); n++; } else if (w.every(v => v < 1e-4)) { const f = (acc(i, 'y') / Math.cos(th) + G) / G; lo = Math.min(lo, f); hi = Math.max(hi, f); }
  }
  y /= n; z /= n; const g = -G * Math.cos(th), ok = Math.abs(y - g) < .8 && (!m.yaw || Math.abs(z - G * Math.sin(th)) < .8) && lo > 0 && hi < 5; if (!ok) bad++; // 横对山坡跳的那几个，往山下的加速度也要对
  console.log(ok ? '通过' : '不像真的跳', d.t, `滞空 ${m.fly} 秒，板离雪 ${(top * 100).toFixed(0)} 厘米，空中加速度 ${y.toFixed(1)}（重力 ${g.toFixed(1)}），支撑力 ${lo.toFixed(1)} 到 ${hi.toFixed(1)} 倍体重`);
});
process.exit(bad || !runs ? 1 : 0);
