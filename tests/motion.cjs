// 动作要顺滑：每个阶段的正确动作和课程里列出的每一种错误，关节加速度（m/s²）不能出现新的尖峰，也不能算出坏值
global.THREE = require('../src/three.min.js');
const fs = require('fs'), path = require('path');
(0, eval)(['pose.js', 'lessons.js', 'drills.js', 'ride.js', 'ride-lessons.js'].map(f => fs.readFileSync(path.join(__dirname, '../src', f), 'utf8')).join('\n').replace(/^const |^let /gm, 'var '));
const DRILL_LIMIT = 100, first = Math.min(...LEVELS.flatMap(l => l.c.flatMap(c => l.board ? [] : (c.drills || []).map(d => d.mv)))); // 练习的动作排在课程动作后面，共用一个上限（最快的是跳跃转板）

const kinds = level => [...new Set((LEVELS[level]?.board ? [] : LEVELS[level]?.c || []).flatMap(c => (c.faults || []).map(f => f.k)).filter(Boolean))];

// 上限是 2026-12-28 这一版实测最大值的约 1.2 倍。有意把动作改快时，看过画面再调高
const LIMIT = JSON.parse(fs.readFileSync(path.join(__dirname, 'motion-limits.json'), 'utf8'));
const N = 800, JOINTS = ['knee', 'ankle', 'hip', 'hand', 'elbow'], update = process.argv.includes('--update');
let bad = 0;
// 单板的动作按名字记上限，不按编号，前面加了双板动作也不会错位。错误从用到这个动作的课里找
const RIDES = Object.fromEntries(Object.entries(RIDE).filter(([, i]) => Number.isInteger(i) && MOVES[i]?.board).map(([k, i]) => [i, k])), wrong = level => [...new Set(LEVELS.filter(l => l.board).flatMap(l => l.c.flatMap(c => (c.faults || []).filter(f => (f.mv ?? l.mv) === level).map(f => f.k))))];
MOVES.forEach((move, level) => {
  const drill = move.board ? !!move.drill : level >= first;
  for (const err of drill ? [0] : move.board ? [0, ...wrong(level)] : [0, 1, ...kinds(level)]) {
    const dt = move.half * 2 / N, tracks = {};
    for (let i = 0; i < N; i++) {
      const s = solve(level, i / N * 2 * Math.PI, typeof err === 'string' ? { [err]: 1 } : err);
      s.legs.forEach(g => JOINTS.forEach(j => (tracks[j + s.legs.indexOf(g)] ??= []).push(g[j].clone().sub(s.root))));
    }
    let max = 0, where = '';
    for (const k in tracks) for (let i = 0; i < N; i++) {
      const q = tracks[k], a = q[(i + 1) % N].clone().add(q[(i + N - 1) % N]).addScaledVector(q[i], -2).length() / dt / dt;
      if (!(a <= max)) { max = a; where = `${k} @${(i / N * 2).toFixed(2)}π`; }
      if (Number.isNaN(a)) { max = NaN; break; }
    }
    const key = `${move.board ? '单板 ' + RIDES[level] : level}/${err}`;
    if (drill) { if (!(max <= DRILL_LIMIT)) { bad++; console.log('不顺滑', '练习', LEVELS.flatMap(l => l.c.flatMap(c => c.drills || [])).find(d => d.mv === level).t, max, where); } continue; }
    if (update) LIMIT[key] = Math.ceil(max * 1.2);
    if (LIMIT[key] == null) console.log('还没有上限，看过画面后运行 --update');
    const ok = max <= LIMIT[key];
    if (!ok) bad++;
    console.log(ok ? '通过' : '不顺滑', `动作 ${key}`, `最大加速度 ${max.toFixed(1)}，上限 ${LIMIT[key]}`, where);
  }
});
if (update) fs.writeFileSync(path.join(__dirname, 'motion-limits.json'), JSON.stringify(LIMIT, null, 2) + '\n');
for (const k in RIDE_EN) if (!RIDE_EN[k] || /[\u4e00-\u9fff]/.test(RIDE_EN[k])) { bad++; console.log('单板缺英文', k); }
for (const k in DRILL_EN) if (!DRILL_EN[k] || /[\u4e00-\u9fff]/.test(DRILL_EN[k])) { bad++; console.log('练习缺英文', k); }
LEVELS.forEach(l => l.c.forEach(c => (c.drills || []).forEach(d => { if (!d.src.length || !d.ok || !d.where) { bad++; console.log('练习缺来源、过关或场地', d.t); } })));
console.log(`练习动作 ${MOVES.filter((m, i) => m.board ? m.drill : i >= first).length} 套，不顺滑的写在上面`);
process.exit(bad ? 1 : 0);
