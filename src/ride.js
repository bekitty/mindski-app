// 单板的姿态计算，和 pose.js 的 solve 给出同样的东西：骨骼、两只脚、雪板位置、重心、受力。
// 单板只有一块板：两脚一前一后站着，人侧对滑行方向。左脚在前（regular）时脚尖朝右，前刃在右边、后刃在左边。右脚在前就整体镜像。
// 人往哪边倾不是逐个动作写死的：由路线算出加速度，再加上坡的重力，得出雪面要往哪边托着人（psi），重心就摆在板刃沿这个方向的连线上，所以每一刻都站得住
const BD = { half: .125, st: .265, foot: rad(15), rear: rad(-9), tip: .78, edge: .6 }; // 板腰半宽、两脚离板中心、前后固定器角度、板长一半、有效边刃一半
const boardCut = z => .125 + .019 * Math.min(1, Math.abs(z) / BD.edge) ** 2, boardRise = z => .058 * (Math.max(0, Math.abs(z) - .57) / .21) ** 2, boardBend = (z, f, b) => { const k = Math.abs(z) / BD.edge; return (z > 0 ? f : b) * (k > 1 ? 1 + 1.6 * (k - 1) : k * k); };
let GOOFY = false; // 右脚在前
const sgnS = (x, k = .2) => x / Math.sqrt(x * x + k * k); // 圆滑的正负号
const perOf = m => m.A && !m.board ? Math.PI : 2 * Math.PI; // 动作多久重复一次。单板前刃弯和后刃弯不一样，要一整圈
// 板头朝哪、往哪走
const rideYaw = (m, p, ew = {}) => (m.yaw ? m.yaw(p) : pathRaw(m, p).h - rad(m.skid || 0) * shapeOf(p + .2)) - (m.A ? rad(36) * (ew.btail || 0) * shapeOf(p + .25) * (.4 + .6 * (1 - upper(p))) + rad(30) * (ew.bskid || 0) * shapeOf(p + .35) + rad(42) * (ew.bbrake || 0) * shapeOf(p) * (1 - upper(p)) ** 2 : 0) + (m.gone ? m.gone(p) * (ew.brun || 0) : 0);
const ridePath = (m, p) => { const a = pathRaw(m, p); return GOOFY ? { x: -a.x, z: a.z, h: -a.h } : a; };
const pathRaw = (m, p) => m.trk ? trackAt(m, p) : { x: m.A * Math.sin(p), z: m.wave * p / (2 * Math.PI), h: Math.atan2(m.A * Math.cos(p), m.wave / (2 * Math.PI)) };
// 托力的方向：正数朝脚尖（前刃），负数朝脚跟（后刃）
function psiOf(m, p, ew) {
  if (m.psi) return m.psi(p);
  const w2 = (Math.PI / m.half) ** 2 * (m.dyn ?? 1), b = rideYaw(m, p, ew), tx = -Math.cos(b), tz = Math.sin(b), sl = rad(m.slope); let ax, az = 0;
  if (m.trk) { const d = .06, q = [p - d, p + d].map(u => { const v = m.trk.v(u), h = m.trk.h(u); return [v * Math.sin(h), v * Math.cos(h)]; }); ax = (q[1][0] - q[0][0]) / 2 / d * w2; az = (q[1][1] - q[0][1]) / 2 / d * w2; } else ax = -m.A * Math.sin(p) * w2;
  const s = ax * tx + az * tz - 9.8 * Math.sin(sl) * tz * (m.grav ?? 1); return Math.atan2(s, 9.8 * Math.cos(sl)) * (m.psik ?? 1);
}
// 立刃角：在托力方向上再加踝、膝、髋弯出来的一份
const edgeOf = (m, p, ew = {}) => { const q = psiOf(m, p, ew), s = sgnS(q, .07), E = k => ew[k] || 0; let e = q * (1 - .55 * E('bskid') - .3 * E('btail')) + s * rad((s > 0 ? m.ang?.[0] ?? 6 : m.ang?.[1] ?? 6)) * (1 - .8 * E('bskid')) + (m.press ? m.press(p) : 0); if (m.gone) e *= 1 - .75 * E('brun') * Math.min(1, Math.abs(m.gone(p)) * 3); if (E('bcatch')) e -= E('bcatch') * s * rad(17) * catchAt(m, p); return e; };
const catchAt = (m, p) => { const u = p - (m.trap ?? .35 * Math.PI), w = u - 2 * Math.PI * Math.round(u / (2 * Math.PI)); return ss(-.55, -.05, w) * (1 - ss(.25, .8, w)); }; // 卡刃的那一下
// 一圈里每一刻的压力和雪往哪边飞，雪花用
function rideAt(m, p) {
  const T = m.tab_ ??= (() => { const N = 192, a = []; for (let i = 0; i < N; i++) { const q = i / N * 2 * Math.PI, s = psiOf(m, q), h = pathRaw(m, q).h, b = rideYaw(m, q), v = m.trk ? m.trk.v(q) * Math.PI / m.half : Math.hypot(m.A * Math.cos(q), m.wave / 2 / Math.PI) * Math.PI / m.half; a.push([Math.min(1, Math.abs(Math.sin(s)) * 1.75 * (m.dust ?? 1) * Math.min(1, v / 2.4)), sgnS(s, .1), b, Math.abs(Math.sin(b - h)), 1 - (m.up ? Math.min(1, m.up(q) / .05) : 0)]); } return a; })();
  const u = ((p / (2 * Math.PI)) % 1 + 1) % 1 * T.length, i = Math.floor(u) % T.length, j = (i + 1) % T.length, t = u - Math.floor(u), k = GOOFY ? -1 : 1, a = T[i], b = T[j], f = n => a[n] + (b[n] - a[n]) * t, sb = Math.sin(a[2]) + (Math.sin(b[2]) - Math.sin(a[2])) * t, cb = Math.cos(a[2]) + (Math.cos(b[2]) - Math.cos(a[2])) * t;
  return { press: f(0) * f(4), side: f(1), fx: k * sb, fz: cb, tx: -k * cb, tz: sb, slip: f(3) }; // f 板头方向，t 脚尖方向
}
function flexBoard(m, g, z0, base) { // 和 flexSki 一样：反推板头板尾弯多少，板刃才一直咬着雪
  const want = [.58, -.58].map(z => { const w = boardCut(z), q = [-1, 1].map(e => { const p = g.base.clone().addScaledVector(g.xl, e * w).addScaledVector(g.up, e * w * g.twist * z + boardRise(z)).addScaledVector(g.zl, z); return under0(m, p.x, z0 + p.z) + (m.deep ? base : 0) - g.pen * .85 - p.y; }); return smax(q[0], q[1], .004) / Math.max(.35, g.up.y); });
  const on = 1 - g.air, lim = v => { const F = .13, q = Math.tanh(v / F); return F * q * (q < 0 ? 1 / (1 - 2 * q) : 1); }; g.flexF = (m.deep ? .06 : on * lim(want[0])) + (m.noseUp || 0); g.flexB = m.deep ? .02 : on * lim(want[1]);
}
// 满天飞小游戏的人：h 离雪多高，v 往上的速度，s 平着转、f 翻着转了多少，k 屈膝，p 前倾，air 手张开多少，g 和 pose 是在天上摆的姿势，loose 是摔了以后板子滑到哪。都由 sky.js 每帧算好
const FLY = { h: 0, v: 0, s: 0, f: 0, k: 44, p: 20, air: 0, g: 0, pose: 0, wave: 0, look: .72, n: 0, loose: null }, TILT = [[-34, 0], [0, -42], [0, 42], [78, 0], [0, 0], [0, -14]]; // 每个姿势整个人往哪边倒：绕板的长边、板头抬多高
const lagR = {};
function ride(level, phase, err = 0, probe = false) {
  const m = MOVES[level], n = V(0, 1, 0), ew = typeof err === 'number' ? (err ? { [m.err]: err } : {}) : err, E = k => ew[k] || 0, P = pathRaw(m, phase), sh = shOf(m, phase), a = sabs(sh);
  const yaw = rideYaw(m, phase, ew), fb = V(Math.sin(yaw), 0, Math.cos(yaw)), t = V(-Math.cos(yaw), 0, Math.sin(yaw)), psi0 = psiOf(m, phase, ew), psi = psi0 * (1 - .22 * E('breach')) + (E('bcatch') ? -sgnS(psi0, .07) * rad(16) * E('bcatch') * catchAt(m, phase) : 0) - sgnS(psi0, .1) * -rad(13) * E('bhill');
  const ek = .06 + .34 / m.half ** 2, toe = .5 + .5 * sgnS(psi0, .1 + ek), fx0 = (Math.sqrt(psi0 * psi0 + ek * ek * .3) - ek * .55) / rad(m.top || 30), full = Math.max(0, fx0 / (1 + Math.max(0, fx0) ** 4) ** .25), up1 = m.up ? m.up(phase) : 0, u = ((phase / Math.PI) % 1 + 1) % 1;
  // 板：前后脚的立刃可以差一点（扭板），前脚先换刃
  const tw = m.twist ?? .1, eF = edgeOf(m, phase + tw * (1 - E('bflat')), ew), eR = edgeOf(m, phase - tw * (1 - E('bflat')), ew), edge = (eF + eR) / 2, twist = Math.max(-.3, Math.min(.3, (eF - eR) / (2 * BD.st)));
  const w0 = Math.PI / m.half, spd = m.trk ? m.trk.v(phase) * w0 : Math.hypot(m.A * Math.cos(phase), m.wave / 2 / Math.PI) * w0, slip = Math.abs(Math.sin(yaw - P.h)), foot = V(P.x, 0, 0), ub = m.bump || m.deep ? underSki(m, P.x, P.z, fb, floatOf(m, phase)) : { y: 0, k: 0 };
  const shock = E('bstiff') * Math.max(0, m.shake ?? 1) * .012 * Math.sin(phase * m.half * 7) * full; foot.y = ub.y + up1 + (m.bump ? 0 : Math.max(0, shock));
  const nt = V(-fb.x * ub.k, 1, -fb.z * ub.k).normalize(), nose = m.nose ? m.nose(phase) : 0;
  const B = {}; B.air = up1 > 0 ? Math.min(1, up1 / .03) : 0; B.pen = sinkAt(m, full, 1, slip) * (1 - B.air); B.up = nt.clone().multiplyScalar(Math.cos(edge)).addScaledVector(t, Math.sin(edge)); if (nose) B.up.multiplyScalar(Math.cos(nose)).addScaledVector(fb, -Math.sin(nose)).normalize();
  B.zl = fb.clone().addScaledVector(B.up, -fb.dot(B.up)).normalize(); B.xl = V().crossVectors(B.up, B.zl).normalize(); /* 朝脚跟 */ B.twist = twist; B.base = foot.clone().addScaledVector(n, BD.half * (Math.hypot(Math.sin(edge), .07) - .07) - B.pen); if (nose) B.base.addScaledVector(n, (Math.hypot(Math.sin(nose), .06) - .06) * .52 * Math.exp(-up1 / .15));
  if (!m.deep || 1) flexBoard(m, B, P.z, floatOf(m, phase));
  const tl = B.xl.clone().negate(), onBoard = (z, x) => B.base.clone().addScaledVector(B.zl, z).addScaledVector(tl, x).addScaledVector(B.up, boardBend(z, B.flexF, B.flexB));
  const legs = [1, -1].map(s => {
    const z = s * BD.st * (m.wide || 1), e2 = s * twist * BD.st, up = B.up.clone().multiplyScalar(Math.cos(e2)).addScaledVector(tl, Math.sin(e2)), an = s > 0 ? BD.foot : BD.rear, free = s < 0 && m.rear ? m.rear(phase) : null;
    const g = { s, front: s > 0, out: 1, air: B.air, float: 0, slip, pen: B.pen, yaw, sf: fb, sl: t.clone().negate(), xl: B.xl, zl: B.zl, base: B.base, up: B.up, flexF: B.flexF, flexB: B.flexB, twist: B.twist, edge, bite: .85, side: 0 };
    let fd = tl.clone().multiplyScalar(Math.cos(an)).addScaledVector(B.zl, Math.sin(an)), sole = onBoard(z, 0).addScaledVector(up, .012);
    if (free) { g.seat = { sole: sole.clone(), fd: fd.clone(), up: up.clone() }; // 单脚滑行时没固定的后脚：k 是离开板的程度，a 前后、c 脚尖侧、y 离雪高度（都从板中心量）
      const on = onBoard(-.115, .0).addScaledVector(B.up, -.004), off = foot.clone().addScaledVector(fb, free.a).addScaledVector(t, free.c).addScaledVector(n, free.y - .004 - .024 * (free.down || 0)), k = free.k; sole = on.lerp(off, k).addScaledVector(n, .11 * 4 * k * (1 - k)); const f2 = t.clone().multiplyScalar(Math.cos(free.ang)).addScaledVector(fb, Math.sin(free.ang)); fd = fd.lerp(f2, k).normalize(); up.lerp(n.clone().addScaledVector(fd, -(free.tip || 0)), k).normalize(); g.free = k; g.drag = free.drag;
    }
    g.fup = up; g.fd = fd.addScaledVector(up, -fd.dot(up)).normalize(); g.sole = sole; if (g.seat) { const q = g.seat, f = q.fd.addScaledVector(q.up, -q.fd.dot(q.up)).normalize(); q.at = q.sole.addScaledVector(q.up, ANKLE_H - .004).addScaledVector(f, -.03); q.x = V().crossVectors(q.up, f); } g.ankle = sole.clone().addScaledVector(up, ANKLE_H - .004).addScaledVector(g.fd, -.03); return g;
  });
  if (probe === 4) return GOOFY ? flipLegs(legs) : legs;
  // 身体
  const bend = m.bend ? m.bend(phase) : 0, kb = m.pump ? .5 - .5 * Math.cos(2 * (phase - m.pump)) : full, hi = up1 ? Math.min(1, up1 / .25) : 0;
  let knee = rad(mix(m.knee0, m.knee1 + (m.kneeH || 0) * (1 - toe), kb) + bend + 14 * E('bback')); knee = mix(knee, rad(m.bump ? 30 : 9 + 5 * full), .92 * E('bstiff')); knee = mix(knee, rad(14), .9 * E('bpop') * (1 - full)); if (m.knees) knee = rad(m.knees(phase));
  const LEN = k => Math.sqrt(FEMUR ** 2 + SHIN ** 2 + 2 * FEMUR * SHIN * Math.cos(k)), dist = LEN(knee);
  // 肩先转向要去的那边，髋晚一点跟上：前刃弯朝脚尖合上，后刃弯朝板头打开。一整圈才一次，前刃和后刃不一样
  const loose = (1 - .85 * E('bstiff')) * (1 - .8 * E('bfollow')) * (1 - .7 * E('bback')) * (1 - .6 * E('bpop')) * (1 - .6 * E('bbow')) * (1 - .6 * E('blook')), wind = rad(m.wind ?? (m.A ? 13 : 0)), turnC = -wind * Math.sin(phase + .5) * loose, turnH = -wind * .85 * Math.sin(phase + .12) * loose, open = rad(m.open ?? 24), swing = rad(44) * E('bswing') * (m.A ? Math.sin(phase + .5) : m.sway ? m.sway(phase) : Math.sin(phase)) * (1), sep = m.sep || 0, tw2 = (m.spin ? m.spin(phase) : 0);
  // 上身朝向：默认跟着板，略微朝板头打开。小弯和陡坡里上身留在山下方向（sep）
  const away = Math.atan2(Math.sin(yaw), Math.cos(yaw)) * (sep * (1 - E('bfollow')) - 1.05 * E('bfollow')), faceT = rad(m.turnT || 0) * ((1 + Math.sin(phase + .1)) / 2) ** 2 * loose, hipY = yaw - Math.PI / 2 + faceT * .5 + open * mix(.55, .7, loose) + turnH - away * .42 - swing * .35 + tw2 * .45, cheY = yaw - Math.PI / 2 + open + faceT + turnC - away - swing + tw2;
  const pit = m.pitch ? m.pitch(phase) : mix(m.pitH ?? 26, m.pitT ?? 12, toe) + (m.hinge ?? 9) * loose * (m.A || m.trk ? kb : 0), tors = rad(pit + (m.bump ? -.18 * bend : 0) + 40 * (m.bow ?? 1) * E('bbow') * mix(.75, 1, toe) - 7 * E('bstiff') + 8 * E('bback') + 13 * E('blook')) + psi * mix(m.trH ?? .3, m.trT ?? .62, toe) + psi * .85 * (m.bow ?? 1) * E('breach');
  const roll = (m.roll ? m.roll(phase) : 0) + (E('bback') * -.3), even = m.even ?? (m.A ? .8 : .92), frame = (y, ti, ro) => { const F = V(Math.sin(y), 0, Math.cos(y)), q = F.dot(t), to = t.clone().lerp(F.clone().multiplyScalar(q < 0 ? -1 : 1), even * ss(0, .5, Math.abs(q))).normalize(), upv = n.clone().multiplyScalar(Math.cos(ti)).addScaledVector(to, Math.sin(ti)).addScaledVector(fb, ro).normalize(); return basis(upv, F); }; // 往前倾是顺着胸口的方向倾，两个肩膀才一样高
  const pelT = mix(psi * .75, tors, mix(.66, .5, E('bstiff'))) + rad(8) * E('bbow') * toe, tip = (m.A ? .075 : 0) * Math.sin(2 * phase - .3) * loose, pelvisR = frame(hipY, pelT, roll * .5 + tip), chestR = frame(cheY, tors, roll - tip * .5), midR = new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromRotationMatrix(pelvisR).slerp(new THREE.Quaternion().setFromRotationMatrix(chestR), .5));
  const look = m.look ? m.look(phase) : m.trk ? P.h : P.h - rad(12) * sh, rel = (d => Math.atan2(Math.sin(d), Math.cos(d)))(look - cheY), relS = 1.32 * Math.tanh(rel / 1.05), headR = frame(cheY + relS, tors * .22 + rad(40) * E('blook') + rad(9) * E('bbow'), roll * .3 + .0), down = rad(4 + 34 * E('blook') + (m.gaze || 0));
  { const f = V(0, 0, 1).applyMatrix4(headR), y = V(0, 1, 0).applyMatrix4(headR); headR.copy(basis(y.multiplyScalar(Math.cos(down)).addScaledVector(f, Math.sin(down)), f)); }
  const neckR = new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromRotationMatrix(chestR).slerp(new THREE.Quaternion().setFromRotationMatrix(headR), .5));
  const at = (o, R0, k, base) => o.clone().add(R(k).sub(R(base)).applyMatrix4(R0)), hipOff = [1, -1].map(s => V(s * REST.hip[0], 0, 0).applyMatrix4(pelvisR));
  const trunk = [[V(0, .06, 0).applyMatrix4(pelvisR), .15]]; let lumO, cheO, necO, heaO; { lumO = at(V(), pelvisR, 'lumbar', 'pelvis'); cheO = at(lumO, midR, 'chest', 'lumbar'); necO = at(cheO, chestR, 'neck', 'chest'); heaO = at(necO, neckR, 'head', 'neck'); trunk.push([V(0, .07, 0).applyMatrix4(midR).add(lumO), .13], [V(0, .14, 0).applyMatrix4(chestR).add(cheO), .22 + .098], [V(0, .07, 0).applyMatrix4(headR).add(heaO), .08]); }
  const side = sgnS(edge, .07 + ek * .6), cE = foot.clone().addScaledVector(t, BD.half * Math.cos(edge) * sgnS(edge, .07 + ek * 1.3)), fore = (m.fore ? m.fore(phase) : (m.fa ?? .035) * Math.sin(2 * phase)) - .22 * E('bback') + .19 * E('bnose');
  const LW = legs.map(g => g.free ? g.free : 0), pel = foot.clone().addScaledVector(n, dist * .93 + .12), sup = m.stand ? m.stand(phase) : [.5, .5]; // stand：两条腿各决定骨盆多高
  let com = V(); const lean = psi * (m.bal ?? 1), ax = n.clone().multiplyScalar(Math.cos(lean)).addScaledVector(t, Math.sin(lean)), ac = t.clone().multiplyScalar(Math.cos(lean)).addScaledVector(n, -Math.sin(lean)); pel.copy(foot).addScaledVector(ax, dist * .93 + .12);
  for (let i = 0; i < 9; i++) {
    for (let k = 0; k < 4; k++) { let d = 0; legs.forEach((g, j) => { const v = pel.clone().add(hipOff[j]).sub(g.ankle), L = v.length(); d += sup[j] * (dist - L) / Math.max(.6, v.dot(ax) / L); }); pel.addScaledVector(ax, Math.max(-.15, Math.min(.15, d))); }
    com.set(0, 0, 0); trunk.forEach(([o, q]) => com.addScaledVector(o, q).addScaledVector(pel, q)); legs.forEach((g, j) => { const h = pel.clone().add(hipOff[j]), kn = h.clone().lerp(g.ankle, .5).addScaledVector(g.fd, .5 * Math.sqrt(Math.max(0, FEMUR * FEMUR - .25 * h.distanceToSquared(g.ankle)))); com.addScaledVector(h.lerp(kn, .43), .1).addScaledVector(kn.lerp(g.ankle, .45), .0465).addScaledVector(g.ankle, .0145); });
    const c = com.clone().sub(cE), y = com.y - foot.y, wantA = (m.shift ? m.shift(phase) : 0) - sgnS(psi, .08) * .1 * E('bbow') * toe, wantF = fore + ub.k * y * .5; pel.addScaledVector(ac, wantA - c.dot(ac)).addScaledVector(fb, wantF - com.clone().sub(foot).dot(fb));
  }
  { // 两腿够不够得着：离得太远就把骨盆放低
    for (let k = 0; k < 5; k++) { let d = 0; legs.forEach((g, j) => { const v = pel.clone().add(hipOff[j]).sub(g.ankle), L = v.length(), M = (FEMUR + SHIN) * .992; d = Math.max(d, smax(L - M, 0, .01) - .004); }); pel.addScaledVector(ax, -d); }
  }
  const lum = pel.clone().add(lumO), che = pel.clone().add(cheO), nec = pel.clone().add(necO), hea = pel.clone().add(heaO), bones = [], T = (i, j, r, k) => bones[i] = skinMat(j, r, R(k)); T(0, pel, pelvisR, 'pelvis'); T(1, lum, midR, 'lumbar'); T(2, che, chestR, 'chest'); T(3, nec, neckR, 'neck'); T(4, hea, headR, 'head');
  const Fz = V(0, 0, 1), cf = V(0, 0, 1).applyMatrix4(chestR), cl = V(1, 0, 0).applyMatrix4(chestR), cu = V(0, 1, 0).applyMatrix4(chestR);
  legs.forEach((g, j) => { const h = pel.clone().add(hipOff[j]); g.kneeAt = h.clone().lerp(g.ankle, .5).addScaledVector(g.fd, .5 * Math.sqrt(Math.max(0, FEMUR * FEMUR - .25 * h.distanceToSquared(g.ankle)))); });
  legs.forEach((g, i) => {
    const o = 5 + i * 6, s = g.s, r = k => R(k, s); g.hip = pel.clone().add(hipOff[i]); { const q = ik(g.hip, g.ankle, FEMUR, SHIN, g.fd.clone().addScaledVector(fb, s * (.16 - .75 * E('bpinch')) + (m.drive ? m.drive(phase) : 0))); g.knee = q.mid; g.n = q.n; }
    const tu = g.hip.clone().sub(g.knee), su = g.knee.clone().sub(g.ankle); bones[o] = skinMat(g.hip, basis(tu, g.n), r('hip'), basis(r('hip').sub(r('knee')), Fz)); bones[o + 1] = skinMat(g.knee, basis(su, g.n.clone().lerp(g.fd, .5)).multiply(new THREE.Matrix4().makeRotationY(-s * TOE * .45)), r('knee'), basis(r('knee').sub(r('ankle')), Fz));
    g.ski = basis(g.fup, g.fd); bones[o + 2] = skinMat(g.ankle, g.ski.clone().multiply(new THREE.Matrix4().makeRotationY(-s * TOE)), r('ankle')); g.cuff = basis(su, g.fd);
    g.cop = g.sole.clone().addScaledVector(g.fd, .035 + .085 * side * (g.free ? 1 - g.free : 1));
    const gr = chestR.clone().multiply(new THREE.Matrix4().makeRotationY(-s * .2)), sc = che.clone().add(r('sc').sub(R('chest')).applyMatrix4(chestR)); bones[17 + i] = skinMat(sc, gr, r('sc')); const shd = sc.clone().add(r('sh').sub(r('sc')).applyMatrix4(gr));
    g.shoulder = shd; if (probe === 3) { g.h0 = shd; return; }
    const lag = armLagB(level, phase, err, m, shd.clone().sub(V(P.x, 0, 0)), i).multiplyScalar(1 - (m.calm || 0));
    // 手：松松地放在板头、板尾的上方，弯里跟着多打开一点。reach 是伸手去够雪，bswing 是甩手
    const q = m.hand ? m.hand(phase, s, { shd, fb, t, n, cf, cl, cu, board: B, onBoard, pel, legs, aim: V(Math.sin(look), 0, Math.cos(look)) }) : null, old = E('bstiff'), A = armAt(m, phase, i, m.up ? 0 : ss(rad(48), rad(100), knee)), hang = n.clone().multiplyScalar(-Math.cos(lean * .5)).addScaledVector(t, -Math.sin(lean * .5)), put = (o, f, d) => shd.clone().addScaledVector(cl, s * o).addScaledVector(cf, f).addScaledVector(hang, d);
    // 手臂自然垂着，肘只弯一点；弯里两只手各干各的，见 armAt。腿绷直那个错误才把两只手端在腰前
    let hand = put(A.o, A.f, A.d).lerp(put(.2, .2, .28), old), dir = hand.clone().sub(shd).normalize().addScaledVector(cf, .22).addScaledVector(cl, s * -.08).lerp(cl.clone().multiplyScalar(s * .75).addScaledVector(cf, .55).addScaledVector(n, -.32), old), palm = cl.clone().multiplyScalar(-s * .8).addScaledVector(cf, -.45).addScaledVector(n, -.15), elbow = cl.clone().multiplyScalar(s * (.12 + .5 * A.o)).addScaledVector(cf, -1).addScaledVector(hang, .5), curl = .42, give = 1;
    legs.forEach(l => { const h = pel.clone().add(hipOff[legs.indexOf(l)]), v = l.kneeAt.clone().sub(h), w = hand.clone().sub(h), u = Math.max(0, Math.min(1, w.dot(v) / v.lengthSq())), r = w.addScaledVector(v, -u), L = r.length(); hand.addScaledVector(r, (smax(.125 - L, 0, .12)) / Math.max(.05, L)); }); // 手不穿过大腿
    if (E('breach')) { const k = E('breach') * ss(.3, .95, full), down = shd.clone().addScaledVector(t, sgnS(psi0) * .2).addScaledVector(n, -.47); hand.lerp(down, k * (m.touch ? (i ? toe : 1 - toe) : toe > .5 ? 1 : i ? .9 : .2)); dir.lerp(n.clone().negate(), k * .7 * (m.touch ? (i ? toe : 1 - toe) : 1)); }
    if (E('bswing')) hand.addScaledVector(n, .2 * E('bswing')).addScaledVector(cl, s * .1 * E('bswing')).addScaledVector(cf, .06);
    if (E('bcatch')) { const k = catchAt(m, phase) * E('bcatch'); hand.addScaledVector(n, .34 * k).addScaledVector(cl, s * .16 * k); }
    if (q) { const k = q.k ?? 1; hand.lerp(q.hand, k); if (q.dir) dir.lerp(q.dir, k); if (q.palm) palm.lerp(q.palm, k); if (q.elbow) elbow.lerp(q.elbow, k); curl = mix(curl, q.curl ?? curl, k); give = 1 - (q.fix ?? 1) * k; }
    hand.addScaledVector(lag, .9 * give); dir.normalize().addScaledVector(lag, 2 * give).normalize(); elbow.normalize().addScaledVector(lag, 3); if (!m.up) hand.y = smax(hand.y, (m.deep ? m.deep : root0(m, P)) + (m.touch ? .02 : q ? .02 : .1), m.touch ? .04 : .05);
    const goal = hand.clone().addScaledVector(dir, -PALM), d = goal.clone().sub(shd), L = d.length(), M = UARM + FARM - .006, h = shd.clone().addScaledVector(d, (M - smax(M - L, 0, .05)) / L), e = ik(shd, h, UARM, FARM, elbow), real = e.mid.clone().add(h.clone().sub(e.mid).setLength(FARM));
    bones[o + 3] = skinMat(shd, basis(shd.clone().sub(e.mid), cf), r('sh'), basis(r('sh').sub(r('el')), Fz)); bones[o + 4] = skinMat(e.mid, basis(e.mid.clone().sub(real), cf), r('el'), basis(r('el').sub(r('wr')), Fz)); palm.addScaledVector(dir, -palm.dot(dir)).normalize();
    bones[o + 5] = skinMat(real, basis(dir.clone().negate(), palm), r('wr'), basis(r('el').sub(r('wr')), Fz)); g.grip = { dir, palm, curl, spread: .3 }; g.bare = true; g.wrist = real; g.elbow = e.mid; g.hand = real.clone().addScaledVector(dir, PALM); g.pole = dir.clone(); g.tip = g.hand.clone().addScaledVector(dir, m.touch ? .05 : 0); g.plant = 0; g.clear = 1; g.miss = 0;
  });
  if (probe) return legs;
  com.set(0, 0, 0); const add = (v, q) => com.addScaledVector(v, q); trunk.forEach(([o, q], i) => add(o.clone().add(pel), i === 2 ? .22 : q)); legs.forEach(g => { add(g.hip.clone().lerp(g.knee, .43), .1); add(g.knee.clone().lerp(g.ankle, .45), .0465); add(g.ankle, .0145); add(g.shoulder.clone().lerp(g.elbow, .5), .028); add(g.elbow.clone().lerp(g.wrist, .6), .021); });
  const rel2 = com.clone().sub(foot), al = Math.max(-1, Math.min(1, rel2.dot(fb) / (2 * BD.st))), fr = m.front ? m.front(phase) : Math.min(.96, Math.max(.04, .5 + al)); legs[0].share = fr; legs[1].share = 1 - fr;
  const load = B.air ? .001 + (1 - B.air) : (m.load ? m.load(phase) : 1) * Math.cos(rad(m.slope)) / Math.cos(psi), root = foot.clone(); if (!m.deep && !m.bump) root.y = up1;
  let st = { m, path: P, sh, a, brake: full, root, f: fb, l: t.clone().negate(), legs, outer: legs[fr >= .5 ? 0 : 1], inner: legs[fr >= .5 ? 1 : 0], bones, com, comLean: psi, load, lean: psi, edge: Math.abs(edge), chestYaw: cheY, back: E('bback'), bank: 0, knee, err, W: .5, u, toe, full, psi, yaw, contact: cE, rideEdge: edge, twistDeg: (eF - eR) * 180 / Math.PI };
  const cl0 = n.clone().cross(fb).normalize(); if (FLY.h > .001 || FLY.s || FLY.f) st = whirl(st, { q: new THREE.Quaternion().setFromAxisAngle(n, FLY.s).multiply(new THREE.Quaternion().setFromAxisAngle(fb, FLY.f + rad(TILT[FLY.pose][0]) * FLY.g)).multiply(new THREE.Quaternion().setFromAxisAngle(cl0, rad(TILT[FLY.pose][1]) * FLY.g)), o: V(0, FLY.h, 0) }); return GOOFY ? flip(st) : st;
}
// 一只手离肩多远：o 往外，f 往胸前，d 往下。参照教学画面：两只手松松地张在板头、板尾上方，肘弯一点，像走平衡木
// 后刃弯：人往后坐，前手压低伸向板头，后手抬起来配平。前刃弯：前手往弯里、往前伸，后手留在髋旁张开
// 前手比身体早一点动，把肩和髋带进弯；后手晚一点到，稳住躯干。fold：蹲低时手让到膝盖外面
const HANG = [{ o: .27, f: .13, d: .39 }, { o: .3, f: .05, d: .385 }], HEEL = [{ o: .3, f: .29, d: .29 }, { o: .46, f: .1, d: .07 }], TOES = [{ o: .31, f: .22, d: .32 }, { o: .37, f: -.04, d: .29 }], FLOAT = [{ o: .47, f: .1, d: .2 }, { o: .5, f: .03, d: .13 }], LOW1 = [{ o: .42, f: .19, d: .17 }, { o: .46, f: .05, d: .15 }], CALM = [{ o: .38, f: .26, d: .24 }, { o: .42, f: .05, d: .25 }]; // 手离肩最远 55 厘米：再远手臂就绷直，肘会猛地一弹
// calm：弯又短又急时手臂安静下来。肘一直弯着差不多的角度，整条手臂跟着肩走，前臂不自己上下扇
function armAt(m, p, i, fold) {
  const lead = m.guide ?? (m.A ? 1 : 0), q = p + (i ? -.3 : .28 * lead), top = rad(m.top || 30), ps = psiOf(m, q, {}), ek = .06 + .34 / m.half ** 2, F = Math.tanh(Math.max(0, (Math.sqrt(ps * ps + ek * ek * .3) - ek * .55) / top) * 1.15), T = .5 + .5 * sgnS(ps, .1 + ek), w = (m.wing ?? .55) * F, sway = m.sway ? m.sway(q) * (i ? -1 : 1) : 0, side = Math.max(0, sway) * (m.lift ?? .42), up = m.up ? (1 - Math.exp(-((m.up(q) / .3) ** 2))) * .8 : 0, H = HANG[i], calm = m.calm || 0, out = {};
  for (const k in H) { let v = H[k] + w * (1 - T) * (HEEL[i][k] - H[k]) + w * T * ((m.toes?.[i] || TOES[i])[k] - H[k]); v += side * (FLOAT[i][k] - v); v += up * (FLOAT[i][k] - v); v += fold * .8 * (1 - w * (1 - T) * .5) * (LOW1[i][k] - v); v += calm * (CALM[i][k] - v); out[k] = v; }
  const turn = lead * Math.sin(p + (i ? .35 : 1.15)); out.f += turn * (i ? -.05 : .07) * (1 - .8 * calm); out.d -= lead * .035 * (1 - calm) * Math.cos(2 * p + (i ? -.5 : .3)); return out; // 换刃时前手先划向新弯，立直时两手跟着浮起来一点
}
const root0 = (m, P) => m.bump ? bumpAt(m, P.x, P.z) : 0;
function armLagB(level, phase, err, m, now, i) {
  const c = lagR.phase === phase && lagR.err === err && lagR.level === level && lagR.v ? lagR : Object.assign(lagR, { level, phase, err, v: null }); if (!c.v) c.v = [.06, .13].map(d => { const q = phase - d * Math.PI / m.half, x = pathRaw(m, q).x, g = GOOFY; GOOFY = false; const r = ride(level, q, err, 3).map(k => k.h0.clone().sub(V(x, 0, 0))); GOOFY = g; return r; });
  const d = c.v[0][i].clone().multiplyScalar(.55).addScaledVector(c.v[1][i], .45).sub(now), L = Math.hypot(d.length(), .02) / .1; return d.multiplyScalar(.75 * Math.tanh(L) / L);
}
// 整个人连板一起转：满天飞用。绕着重心转 q，再挪 o
const LEGV = ['hip', 'knee', 'ankle', 'shoulder', 'elbow', 'wrist', 'hand', 'tip', 'cop', 'sole'], LEGD = ['n', 'fd', 'fup'];
function whirl(st, { q, o }) {
  const c = st.com.clone(), M = new THREE.Matrix4().makeRotationFromQuaternion(q), G = M.clone().setPosition(c.clone().sub(c.clone().applyQuaternion(q)).add(o)); st.bones = st.bones.map(b => G.clone().multiply(b));
  const B = st.legs[0], one = [['base', 1], ['up', 0], ['xl', 0], ['zl', 0]].map(([k, p]) => [k, p ? B[k].clone().applyMatrix4(G) : B[k].clone().applyQuaternion(q)]); st.legs.forEach(g => { LEGV.forEach(k => g[k].applyMatrix4(G)); LEGD.forEach(k => g[k].applyQuaternion(q)); one.forEach(([k, v]) => { g[k] = v; }); g.ski = M.clone().multiply(g.ski); g.cuff = M.clone().multiply(g.cuff); g.grip = { ...g.grip, dir: g.grip.dir.clone().applyQuaternion(q), palm: g.grip.palm.clone().applyQuaternion(q) }; g.pole.applyQuaternion(q); }); st.com = c.add(o); return st;
}
// 右脚在前：左右镜像。左边的骨头照着右边的位置摆，人体模型本身左右对称，所以不用另做一套
const XF = new THREE.Matrix4().makeScale(-1, 1, 1), fx = v => { const c = v.clone(); c.x = -c.x; return c; }, fm3 = b => XF.clone().multiply(b).multiply(XF);
function flipLegs(legs) { const B = legs[0], one = { base: fx(B.base), up: fx(B.up), zl: fx(B.zl), xl: fx(B.xl).negate(), sf: fx(B.sf), sl: fx(B.sl).negate() }; return legs.map(g => ({ ...g, ...one, seat: g.seat && { at: fx(g.seat.at), up: fx(g.seat.up), fd: fx(g.seat.fd), x: fx(g.seat.x).negate() }, yaw: -g.yaw, twist: -g.twist, edge: -g.edge })); }
function flip(st) {
  const L = flipLegs(st.legs).map((g, i) => { const o = st.legs[i], r = { ...g, s: -o.s, ski: fm3(o.ski), cuff: fm3(o.cuff), grip: { ...o.grip, dir: fx(o.grip.dir), palm: fx(o.grip.palm) }, pole: fx(o.pole) }; LEGV.concat(LEGD).forEach(k => { r[k] = fx(o[k]); }); return r; }), b = st.bones, B = [];
  for (let i = 0; i < 5; i++) B[i] = fm3(b[i]); for (let k = 0; k < 6; k++) { B[5 + k] = fm3(b[11 + k]); B[11 + k] = fm3(b[5 + k]); } B[17] = fm3(b[18]); B[18] = fm3(b[17]);
  return { ...st, bones: B, legs: [L[1], L[0]], outer: L[st.legs.indexOf(st.outer)], inner: L[st.legs.indexOf(st.inner)], path: { x: -st.path.x, z: st.path.z, h: -st.path.h }, root: fx(st.root), f: fx(st.f), l: fx(st.l), com: fx(st.com), contact: fx(st.contact), sh: st.sh, chestYaw: -st.chestYaw };
}
// 单板每个动作的参数。knee0/knee1：换刃时和弯中的屈膝角；kneeH：后刃多弯多少；ang：前刃、后刃比身体倾斜多立多少；pitT/pitH：前刃、后刃时上身前倾；
// trT/trH：上身跟着身体一起倾多少；open：上身朝板头打开多少；sep：板转时上身留在山下方向的比例；fa：入弯靠前脚、出弯靠后脚移多少米；psik/dyn：托力方向的缩放
const RIDE = (() => {
  const { sin, cos, PI, sqrt, abs } = Math, sq = (x, k = .15) => sin(x) * sqrt(1 + k) / sqrt(sin(x) ** 2 + k), pulse = (x, w = 2) => ((1 + cos(x)) / 2) ** w, D = PI / 180, wrap = u => u - 2 * PI * Math.round(u / (2 * PI)), win = (p, a, b, c, d) => { const u = ((p / 2 / PI) % 1 + 1) % 1; return ss(a, b, u) * (1 - ss(c, d, u)); };
  const add = o => { const m = { board: 1, A: 0, wave: 12, half: 2.5, lean: 0, w: .12, wedge: 0, wedge1: 0, sep: 0, share: .5, slope: 10, knee0: 40, knee1: 52, err: 'bback', ...o }; if (m.trk && !o.wave) { let z = 0; for (let i = 0; i < 360; i++) { const q = i * D; z += m.trk.v(q) * cos(m.trk.h(q)) * D; } m.wave = Math.max(1, z); } return MOVES.push(m) - 1; };
  // 单脚滑行：蹬两下，后脚踩上板，滑，后脚尖拖雪减速
  const push = (p, c) => { const u = wrap(p - c); return ss(-.78, -.26, u) * (1 - ss(.2, .8, u)); }, P1 = .75, P2 = 2.25, gone1 = p => 1.4 * p - .6 * cos(p - 1), HOLD = .17, // 蹬雪的脚踩住的那一小段（HOLD）钉在雪上不动，人和板从它旁边滑过去
    swing = (u, P) => { const at = v => gone1(P + v) - gone1(P), d = Math.max(-HOLD, Math.min(HOLD, u)), r = u - d; return -.05 - at(d) - sgn0(r) * .17 * (1 - Math.exp(-abs(r) * 7.4)); }, sgn0 = r => r < 0 ? -1 : 1, drag = p => win(p, .7, .79, .9, .985);
  const oneFoot = add({ half: 5.2, slope: 4, knee0: 34, knee1: 34, open: 46, pitT: 18, pitH: 18, psik: .7, twist: 0, trk: { h: () => 0, v: p => 1.4 + .6 * sin(p - 1) }, press: () => 0, ang: [0, 0], dust: 0, bend: p => 12 * (push(p, P1) + push(p, P2)), look: () => 0,
    rear: p => { const a = push(p, P1), b = push(p, P2), d = drag(p), q = ss(PI, 4.2, p - 2 * PI * Math.floor(p / 2 / PI)), u = p - 2 * PI * Math.floor(p / 2 / PI), n = ss(1.35, 1.65, u), u1 = wrap(u - P1), u2 = wrap(u - P2), z = mix(swing(u1, P1), swing(u2, P2), n), far1 = Math.min(abs(u1), abs(u2)), off = ss(HOLD, HOLD + .3, far1) * (1 - q), back = ss(-.05, .25, n < .5 ? u1 : u2); return { k: Math.min(1, a + b + d), a: mix(z, -.2, q), c: mix(.3, .19, q), y: .05 * off, ang: mix(.45, .05, q), tip: mix(.45 * back, .3, q), down: 1 - off, drag: d > .02 && q > .9 }; },
    fore: p => .15 * (push(p, P1) + push(p, P2)) + .05 * drag(p) + .06, stand: p => { const k = Math.min(1, push(p, P1) + push(p, P2) + .8 * drag(p)); return [.5 + .42 * k, .5 - .42 * k]; } });
  const go = p => .5 + .5 * sq(p + .4, .25); // 推坡：1 放行，0 刹住
  const slipM = s => add({ half: 2.8, slope: 13, knee0: 48, knee1: 48, kneeH: 12, yaw: () => s * PI / 2, trk: { h: () => 0, v: p => .06 + 1.5 * go(p) }, press: p => -s * D * (7 - 13 * go(p)), ang: [5, 5], bend: p => 12 * (1 - go(p)), open: 14, pitH: 30, pitT: 10, top: 13, twist: 0, dust: 1.6, fore: () => 0, trH: .2, gaze: 6, sway: p => .5 * sin(p), shake: 1 });
  // 落叶飘：板一直横着，往板头走一段，再往板尾走一段
  const leafM = s => add({ half: 4, slope: 14, knee0: 50, knee1: 50, kneeH: 10, yaw: p => s * (PI / 2) - 15 * D * sin(p), trk: { h: p => 66 * D * sq(p, .5), v: p => 1.35 * (.3 + .7 * abs(sq(p, .3)) ** 1.5) }, ang: [6, 6], press: p => -s * D * (3 - 5 * abs(sin(p)) ** 1.5), open: 12, pitH: 30, pitT: 11, top: 14, twist: 0, dust: 1.4, trH: .2, fore: p => s * .06 * sq(p, .5), look: p => 62 * D * sq(p, .5), sway: p => sin(p), gone: p => -s * -38 * D * ss(0, 1, sin(p)), err: 'bswing' });
  // 半个弯：后刃放、收两次，换到另一边，前刃再做两次
  const dip = p => pulse(2 * p - 2 * .62 * 1, 1), gh = p => { const u = Math.cos(p), base = 74 * D * sq(p + PI / 2, .22), k = pulse(4 * p, 1.4) * ss(.3, .62, abs(u)); return base * (1 - .6 * k); };
  const garland = add({ fine: 448, A: 0, half: 7.2, slope: 12, knee0: 46, knee1: 52, kneeH: 8, trk: { h: gh, v: () => 1.75 }, skid: 0, yaw: p => gh(p + .02) + 9 * D * (gh(p) > 0 ? 1 : -1) * 0, ang: [6, 6], dyn: .5, open: 18, pitH: 27, pitT: 11, top: 13, twist: .1, dust: 1.5, fore: p => .05 * sin(4 * p + PI / 2 - .5), sway: p => sin(4 * p), gone: p => 0, err: 'bflat' });
  const basicS = add({ wing: .7, wind: 11, A: 3, half: 4.2, slope: 10, trk: { h: p => 66 * D * cos(p), v: () => 2.6 }, skid: 20, dyn: .42, knee0: 32, knee1: 56, kneeH: 10, ang: [7, 7], open: 24, pitH: 27, pitT: 11, top: 12, twist: .17, fa: .05, dust: 1.3, pump: .55, trap: .42 * PI, err: 'bcatch' });
  const linked = add({ calm: 0.4, wing: .68, wind: 13, A: 2.7, wave: 18.5, half: 2.15, slope: 14, skid: 17, knee0: 34, knee1: 58, kneeH: 10, ang: [8, 8], open: 24, pitH: 27, pitT: 12, top: 30, twist: .13, fa: .045, pump: .12, far: 1.14, err: 'bbrake' });
  const carve1 = add({ wing: .72, A: 3, wave: 24, half: 2.5, slope: 8, knee0: 40, knee1: 56, kneeH: 8, ang: [7, 8], open: 22, pitH: 28, pitT: 12, top: 25, twist: .04, fa: .02, dust: .75, far: 1.14, carve: 1, err: 'bskid' });
  const carve2 = add({ calm: 0.4, wing: .85, wind: 14, A: 4.4, wave: 27, half: 2.05, slope: 14, knee0: 52, knee1: 66, kneeH: 8, ang: [9, 9], open: 22, pitH: 32, pitT: 14, trH: .42, trT: .7, top: 42, twist: .04, fa: .03, dust: .9, far: 1.32, carve: 1, err: 'bskid' });
  const carve3 = add({ calm: 0.85, wing: 1, wind: 15, A: 1.75, wave: 14.5, half: 1.32, slope: 15, knee0: 88, knee1: 50, kneeH: 12, ang: [9, 9], open: 26, pitH: 34, pitT: 20, trH: .34, trT: .5, top: 42, sep: .25, twist: .04, fa: .03, dust: .9, far: 1.08, carve: 1, err: 'bpop' });
  const euro = add({ wing: 1, wind: 12, touch: 1, toes: [{ o: .33, f: -.12, d: .3 }, { o: .4, f: .2, d: .3 }], turnT: 30, roll: p => sin(p) ** 2 * (.09 - .19 * sin(p)), A: 5, wave: 27, half: 1.76, slope: 15, knee0: 78, knee1: 62, kneeH: 33, ang: [9, 7], open: 20, pitH: 32, pitT: 12, trH: .66, trT: .95, bow: .5, top: 55, twist: .03, fa: .02, dust: 1, far: 1.34, carve: 1, arm: .12, err: 'breach',
    // 摸雪的是弯里那只手：上身转向滑行方向后，前刃弯里是后手，后刃弯里是前手。只是碰着，不撑；另一只手抬在外面配平
    hand: (p, s, c) => { const q = sin(p - .06), k = ss(.3, 1, -s * q), h = c.shd.y - .03, r = Math.sqrt(smax(.3 - h * h, .02, .1)), side = c.t.clone().multiplyScalar(-s * (s < 0 ? .85 : .75)).addScaledVector(c.fb, s < 0 ? .5 : .66).normalize(); return { k, hand: c.shd.clone().addScaledVector(side, r).addScaledVector(c.n, -h), dir: side.clone().multiplyScalar(.8).addScaledVector(c.n, s < 0 ? -.4 : -.62), palm: c.n.clone().negate(), curl: .12, fix: .6 }; } });
  const shortT = add({ calm: 0.85, wing: .75, wind: 9, A: 1.0, wave: 9.2, half: 1.18, slope: 19, skid: 30, knee0: 74, knee1: 52, kneeH: 12, ang: [9, 9], open: 30, sep: .8, pitH: 32, pitT: 18, top: 32, twist: .12, fa: .03, err: 'bfollow' });
  const powder = add({ wing: .7, wind: 11, A: 1.6, wave: 14, half: 1.62, slope: 21, skid: 8, knee0: 72, knee1: 46, kneeH: 8, ang: [2, 2], open: 26, sep: .3, pitH: 26, pitT: 16, top: 30, twist: .08, deep: .3, noseUp: .03, far: 1.12, fore: p => -.055 + .015 * cos(2 * p), pump: .05, err: 'bback' });
  const steep = add({ calm: 0.8, wing: .75, wind: 10, A: 2, half: 1.9, slope: 33, trk: { h: p => 68 * D * cos(p), v: p => 2.15 * (1 - .22 * cos(2 * p)) }, dyn: .88, skid: 24, knee0: 70, knee1: 58, kneeH: 14, ang: [6, 6], open: 28, sep: .55, pitH: 34, pitT: 16, top: 36, twist: .13, fa: .04, far: 1.12, err: 'bhill' });
  const BUMP = MOVES[11].bump, mogul = add({ calm: 0.85, wing: .7, wind: 7, A: .62, wave: 96 / 14, half: 1.12, slope: 20, skid: 24, bump: BUMP, knee0: 100, knee1: 46, kneeH: 10, bend: null, ang: [5, 5], open: 30, sep: .85, pitH: 30, pitT: 22, top: 30, twist: .1, fa: .02, far: 1.06, pump: .001, bal: .8, err: 'bstiff' }); delete MOVES[mogul].bend;
  // 15 以后的八招，只为好玩。hop：一圈跳两次或一次，c 是离地时刻，w 是滞空多久
  const hop = (h, c, w) => p => { const u = wrap(p - c) / w; const x = 1 - u * u; return x > 0 ? h * x * x / (x + .14) * 1.14 : 0; }, tuck = (c, w, a = 46, b = 40) => p => { const u = wrap(p - c) / w, air = ss(1.05, .5, abs(u)) , load = pulse(p - c + w * 1.45, 5), hit = pulse(p - c - w * 1.35, 5); return a + b * Math.max(air, .75 * load, .9 * hit); }, straight = { funny: 1, half: 1.7, slope: 12, trk: { h: () => 0, v: () => 2.2 }, psi: () => 0, press: () => 0, ang: [0, 0], twist: 0, dust: .2, open: 30, pitH: 22, pitT: 22, look: () => 0 };
  const sw = add({ funny: 1, A: 2.7, wave: 18.5, half: 2.15, slope: 12, yaw: p => PI + Math.atan2(2.7 * cos(p), 18.5 / 2 / PI) + rad(17) * Math.sin(p + .2), knee0: 36, knee1: 56, kneeH: 8, ang: [8, 8], open: -24, pitH: 26, pitT: 12, top: 28, twist: -.12, fa: -.04, pump: .12, far: 1.14, look: p => .75 * cos(p) });
  const butter = add({ ...straight, half: 2.4, nose: p => .3 * sq(p, .3), fore: p => -.27 * sq(p + .12, .3), bend: p => 14 * sin(p) ** 2, yaw: p => .5 * sin(p + .5), far: 1.02 });
  const ollie = add({ ...straight, up: hop(.5, PI, .62), nose: p => .42 * pulse(wrap(p - PI + .72), 9), fore: p => -.12 * pulse(wrap(p - PI + .85), 6), knees: tuck(PI, .62), far: 1.08 });
  const half1 = p => { const k = Math.floor(p / PI), u = p - k * PI; return PI * (k + ss(PI / 2 - .5, PI / 2 + .5, u)); }, flat180 = add({ ...straight, half: 1.9, up: p => hop(.34, PI / 2, .46)(p) + hop(.34, 1.5 * PI, .46)(p), knees: p => Math.max(tuck(PI / 2, .46, 44, 36)(p), tuck(1.5 * PI, .46, 44, 36)(p)), yaw: half1, open: 0, far: 1.05 });
  const air = o => add({ ...straight, half: 1.9, slope: 16, trk: { h: () => 0, v: () => 3 }, up: hop(1.5, PI, 1.05), knees: tuck(PI, 1.05, 48, 34), far: 1.3, ...o });
  const straightAir = air({ nose: p => .16 * sin(wrap(p - PI) * 1.4) * -pulse(p - PI, 1) });
  const grab = air({ knees: tuck(PI, 1.05, 48, 84), pitch: p => 20 + 40 * pulse(p - PI, 2.2), hand: (p, s, c) => s < 0 ? { k: pulse(p - PI, 2.2), hand: c.onBoard(-.02, .15).addScaledVector(c.board.up, .02), dir: c.t.clone().multiplyScalar(-.7).addScaledVector(c.n, -.6), palm: c.n.clone().multiplyScalar(-1), curl: .75 } : { k: pulse(p - PI, 2.2) * .9, hand: c.shd.clone().addScaledVector(c.cl, .42).addScaledVector(c.n, .24), dir: c.cl.clone().addScaledVector(c.n, .5), palm: c.cf, curl: .1 } });
  const spin3 = air({ up: hop(1.9, PI, 1.15), knees: tuck(PI, 1.15, 50, 50), yaw: p => { const k = Math.floor(p / 2 / PI), u = p - 2 * PI * k; return 2 * PI * (k + ss(PI - 1.2, PI + 1.15, u)); }, open: 8, look: null }); delete MOVES[spin3].look;
  const rail = add({ ...straight, half: 2.1, up: p => { const u = abs(wrap(p - PI)); return .42 * (1 - ss(1.1, 1.75, u)); }, yaw: p => PI / 2 * (1 - ss(1.05, 1.7, abs(wrap(p - PI)))), knees: p => 52 + 16 * pulse(p - PI + 1.9, 5) + 20 * pulse(p - PI - 1.9, 5), open: 20, look: () => 0, far: 1.12 });
  // 小游戏里手放哪：平时张开找平衡，摆姿势时抓板或耍宝。s 正数是前手
  const POSE = [
    (s, c) => s < 0 ? grip(c, -.02, .15) : wide(s, c, .3), // 抓脚尖那一侧
    (s, c) => s > 0 ? grip(c, .6, 0) : wide(s, c, .25), // 摸板头
    (s, c) => s < 0 ? grip(c, -.6, 0) : wide(s, c, .25), // 揪板尾
    (s, c) => wide(s, c, .12, .56), // 大字
    (s, c) => ({ hand: c.shd.clone().addScaledVector(c.cl, -s * .13).addScaledVector(c.cf, .02).addScaledVector(c.n, .56), dir: c.n.clone().addScaledVector(c.cl, -s * .12), palm: c.cl.clone().multiplyScalar(-s), curl: .05, elbow: c.cl.clone().multiplyScalar(s) }), // 蹲着，两手举过头顶合十
    (s, c) => s > 0 ? { hand: c.shd.clone().addScaledVector(c.cl, .3 + .16 * sin(FLY.wave)).addScaledVector(c.n, .42).addScaledVector(c.cf, .1), dir: c.n.clone().addScaledVector(c.cl, .5 * sin(FLY.wave)), palm: c.cf, curl: .05 } : wide(s, c, -.1), // 招手
  ], grip = (c, z, x) => { const q = c.onBoard(z, x).addScaledVector(c.board.up, .03); return { hand: q, dir: q.clone().sub(c.shd).normalize(), palm: c.n.clone().multiplyScalar(-1), curl: .75 }; }, wide = (s, c, up, out = .45) => ({ hand: c.shd.clone().addScaledVector(c.cl, s * out).addScaledVector(c.n, up).addScaledVector(c.cf, .12), dir: c.cl.clone().multiplyScalar(s).addScaledVector(c.n, up), palm: c.n.clone().multiplyScalar(-1), curl: .12 });
  const show = add({ ...straight, show: 1, half: 1.9, slope: 14, dust: 0, trk: { h: () => 0, v: () => 5.2 }, knees: () => FLY.k, pitch: () => FLY.p, open: 26, twist: 0, far: 1, hand: (p, s, c) => {
    const a = wide(s, c, .1), k = Math.max(FLY.air * .85, FLY.g); if (FLY.g > .001) { const b = POSE[FLY.pose](s, c), u = FLY.g / k; a.hand.lerp(b.hand, u); a.dir.lerp(b.dir, u); a.palm.lerp(b.palm, u); a.curl = mix(a.curl, b.curl, u); } return { ...a, k };
  } });
  return { show, sw, butter, ollie, flat180, straightAir, grab, spin3, rail, add, sq, pulse, wrap, win, oneFoot, slipHeel: slipM(1), slipToe: slipM(-1), leafHeel: leafM(1), leafToe: leafM(-1), garland, basicS, linked, carve1, carve2, carve3, euro, shortT, powder, steep, mogul };
})();

// 单板的肌肉用力（示意）。前刃靠小腿后侧和臀，后刃靠小腿前侧和大腿前侧；重的那条腿用力多
function effortB(k, g, st) {
  const L = g ? g.share * st.load : .5, F = st.full, T = st.toe, H = 1 - T, deep = Math.min(1, st.knee / 1.6), fold = Math.max(0, st.knee - .9) * (1 - F), tw = Math.min(1, Math.abs(st.chestYaw - st.yaw + Math.PI / 2 - .5) * .8);
  return { quadriceps: .1 + .5 * L * (.45 + .75 * deep) + .16 * H * F + .4 * st.back, gluteal: .1 + .36 * L * (.4 + .8 * F) + .18 * F * deep, hamstrings: .1 + .28 * L + .08 * T * F, adductors: .14 + .2 * F + .3 * tw, calf: .1 + T * F * (.36 + .52 * L), shin_muscles: .1 + H * F * (.4 + .5 * L) + .3 * st.back, iliopsoas: .14 + .75 * fold + .12 * H * F, back_muscles: .26 + .3 * F, abdominal_muscles: .3 + .26 * F + .3 * fold + .3 * tw }[k];
}
