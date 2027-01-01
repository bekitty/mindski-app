// 姿态计算：由相位、等级参数、错误程度，算出全身关节和受力。单位为米，坐标在雪面上：x 横向，y 垂直雪面，z 滚落线。
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const rad = d => d * Math.PI / 180, mix = (a, b, t) => a + (b - a) * t;
const REST = {
  hip: [.0957, .8943, -.024], knee: [.0755, .4495, -.025], ankle: [.0872, .0658, -.037],
  sh: [.166, 1.3945, -.02], el: [.2102, 1.1238, -.0317], wr: [.2526, .8911, .0138],
  pelvis: [0, .8943, -.024], lumbar: [0, 1.005, -.035], chest: [0, 1.11, -.045], neck: [0, 1.46, -.04], head: [0, 1.56, -.02], sc: [.025, 1.405, .015]
};
const R = (k, s = 1) => V(REST[k][0] * s, REST[k][1], REST[k][2]);
const FEMUR = R('hip').distanceTo(R('knee')), SHIN = R('knee').distanceTo(R('ankle'));
const UARM = R('sh').distanceTo(R('el')), FARM = R('el').distanceTo(R('wr'));
const TOE = 17 * Math.PI / 180, ANKLE_H = .107, SKI_HALF = .042, FIST = .085, PALM = .07, POLE = 1.0;
const ss = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * x * (x * (6 * x - 15) + 10); };
// 光滑版的绝对值、取正、取大值：没有折角，速度才连续
const sabs = x => (Math.sqrt(x * x + .09) - .3) / .74403, spos = x => (x + Math.sqrt(x * x + .04)) / 2.0198, smax = (x, y, k) => (x + y + Math.sqrt((x - y) ** 2 + k * k)) / 2;
const segDist = (p, q, a, b) => { // 两线段最近距离
  const d1 = q.clone().sub(p), d2 = b.clone().sub(a), r = p.clone().sub(a), A = d1.dot(d1), e = d2.dot(d2), f = d2.dot(r), c = d1.dot(r), B = d1.dot(d2), D = A * e - B * B, cl = v => Math.min(1, Math.max(0, v));
  let s = D > 1e-9 ? cl((B * f - c * e) / D) : 0, t = (B * s + f) / e; if (t < 0) { t = 0; s = cl(-c / A); } else if (t > 1) { t = 1; s = cl((B - c) / A); }
  return p.clone().addScaledVector(d1, s).distanceTo(a.clone().addScaledVector(d2, t));
};

// 练习的手臂。hand 是手掌中心，elbow 是肘朝哪边弯，pole 是雪杖方向；不拿雪杖时（bare）手腕单独活动：dir 是手指朝向，palm 是掌心朝向，curl 手指弯多少，spread 手指张多开
// c.d 是手臂因为惯性落后身体的位移（见 armLag），give 决定这个姿势跟着让多少：扶着东西的手不动，由肘和肩去让
const at3 = (o, ...v) => { const p = o.clone(); for (let i = 0; i < v.length; i += 2) p.addScaledVector(v[i], v[i + 1]); return p; }, vec = (...v) => at3(V(), ...v);
const bootReach = c => at3(c.g.knee.clone().lerp(c.g.ankle, .55), c.cl, c.s * .1, c.n, .06);
const HANDS = {
  // 两臂平展像机翼，外侧低、内侧高。肘留一点弯，弯中伸得更开，手掌朝下，指尖自然下垂一点
  wing: c => { const t = -.5 * c.s * c.sh, L = .5 + .035 * c.a, out = vec(c.cl, c.s * Math.cos(t), c.n, Math.sin(t)); return { hand: at3(c.shd, out, L, c.n, .015 - .02 * c.a, c.cf, .09), dir: at3(out, c.n, -.16, c.cf, .16), palm: vec(c.n, -1, c.cf, .18), curl: .1, spread: .55, elbow: vec(c.n, -.7, c.cf, -.7), give: .8, bare: 1 }; },
  hips: c => ({ hand: c.pel.clone().add(V(c.s * .185, .085, .055).applyMatrix4(c.pelvisR)), dir: vec(c.cf, .85, c.cl, -c.s * .42, c.n, -.42), palm: vec(c.cl, -c.s, c.cf, -.25), curl: .32, spread: .25, elbow: vec(c.cl, c.s, c.cf, -.45), give: 0, bare: 1 }),
  knees: c => ({ hand: at3(c.g.knee, c.g.sf, .045, c.n, .075, c.cl, c.s * .012), dir: vec(c.g.sf, .72, c.n, -.62, c.cl, -c.s * .12), palm: vec(c.g.sf, -.6, c.n, -.8), curl: .42, spread: .35, elbow: vec(c.cl, c.s, c.n, -.3, c.cf, -.25), give: 0, bare: 1 }),
  // 两支杖并在一起，横端在胸前。两只手一起动，杖才是直的
  tray: c => { const m = at3(c.shd, c.cl, -c.s * REST.sh[0]); return { hand: at3(m, c.cl, c.s * .22, c.cf, .41 + c.s * .012, c.n, -.19 + c.s * .012), pole: vec(c.cl, -c.s), elbow: vec(c.cl, c.s * .9, c.n, -.75), both: .7 }; },
  // 双手松松地放在身前，外侧手随弯多伸一点
  free: c => ({ hand: at3(c.shd, c.cf, .33 + .04 * c.outA + .06 * c.brake, c.cl, c.s * (.08 + .05 * c.outA + .05 * c.brake), c.n, -.26 + .06 * c.brake), dir: vec(c.cf, 1, c.n, -.1, c.cl, -c.s * .3), palm: vec(c.cl, -c.s * .8, c.n, -.6), curl: .42, spread: .15, elbow: vec(c.cl, c.s * .7, c.n, -.85), give: 1, bare: 1 }),
  // 外侧手去够外侧雪靴，内侧手向外抬，帮着平衡
  boot: c => {
    const k = ss(.15, .85, c.s * c.sh), q = ss(.15, .85, -c.s * c.sh), blend = (a, b, d) => at3(V(), a, (1 - k) * (1 - q), b, k, d, q);
    return { hand: at3(c.shd, c.cf, .33, c.cl, c.s * .16, c.n, -.26).lerp(bootReach(c), k).lerp(at3(c.shd, c.cf, .2, c.cl, c.s * .4, c.n, -.02), q), dir: blend(vec(c.cf, .95, c.n, -.25), vec(c.n, -.9, c.cf, .35, c.cl, c.s * .15), vec(c.cl, c.s * .85, c.cf, .45, c.n, .05)), palm: blend(vec(c.cl, -c.s * .8, c.n, -.6), vec(c.cl, -c.s, c.cf, -.2), vec(c.n, -1, c.cl, c.s * .15)), curl: .4 * (1 - k) - .1 * k - .1 * q + .05, spread: .2 + .3 * q, elbow: vec(c.cl, c.s, c.n, -.5, c.cf, -.2), give: 1 - .8 * k, bare: 1 };
  },
  cross: c => ({ hand: c.che.clone().add(V(-c.s * .125, .15 + c.s * .035, .2 + c.s * .03).applyMatrix4(c.chestR)), dir: vec(c.cl, -c.s * .95, c.n, .38, c.cf, -.25), palm: vec(c.cf, -1, c.cl, -c.s * .2), curl: .38, spread: .15, elbow: vec(c.cf, .5, c.cl, c.s * .5, c.n, -.6), give: .12, bare: 1 }),
  // 杖尖朝上立在身前，像两根门柱
  frame: c => ({ hand: at3(c.shd, c.cf, .44, c.cl, c.s * .07, c.n, -.08), pole: vec(c.n, 1, c.cl, c.s * .03), elbow: vec(c.cl, c.s * .7, c.n, -.9), both: .8, sway: .9 }),
  // 两支杖尖都轻拖在雪面上
  drag: c => { const h = at3(c.shd, c.cf, .16, c.cl, c.s * .38, c.n, -.3, c.d, .5); h.y = Math.max(.12, h.y - .1); const y = Math.min(.97, h.y / POLE), k = Math.sqrt(1 - y * y), d = vec(c.cl, c.s * .75, c.cf, -.66, c.d, 1.5); d.y = 0; d.normalize(); return { hand: h, pole: vec(c.n, -y, d, k), elbow: vec(c.cl, c.s, c.n, -.3, c.cf, -.4), give: 0, touch: .014 }; },
  // 换弯时双手举高、手指向上伸，弯中去摸外侧雪靴
  high: c => {
    const top = at3(c.shd, c.n, .5, c.cl, c.s * .14, c.cf, .16), k = ss(.06, .98, c.a), u = 1 - k, o = c.legs[c.sh >= 0 ? 0 : 1], q = c.s * c.sh > 0 ? bootReach(c) : at3(o.knee, c.cl, c.s * .02, c.cf, .12, c.n, .12), m = at3(c.shd, c.cf, .46, c.cl, c.s * .15, c.n, -.1), b = (x, y, z) => at3(V(), x, u * u, y, 2 * u * k, z, k * k);
    return { hand: b(top, m, q), dir: b(vec(c.n, 1, c.cl, c.s * .15), vec(c.cf, .9, c.n, .1), vec(c.n, -.85, c.cf, .5)), palm: b(vec(c.cf, .6, c.cl, -c.s * .8), vec(c.n, -.7, c.cl, -c.s * .7), vec(c.cl, -c.s, c.cf, -.3)), curl: .12 + .5 * u * k, spread: .5 * u + .15, elbow: vec(c.cl, c.s, c.n, -.4, c.cf, .15), give: .8 * u + .15, bare: 1 };
  },
  tuck: c => ({ hand: at3(c.shd, c.cf, .37, c.cl, -c.s * .09, c.n, -.15), pole: vec(c.cf, -1, c.cl, c.s * .27, c.n, .02), elbow: vec(c.n, -1, c.cl, c.s * .4), both: .45 })
};
// 每个等级的动作参数。knee0/knee1：换刃时与弯中的外腿屈膝角；sep：上下身分离；share：弯中外侧承重比例
const MOVES = [
  { elbowIn: .55, A: 0, wave: 13, half: 2.6, lean: 0, w: .2, spread: .19, wedge: 7, wedge1: 21, open: .8, knee0: 26, knee1: 38, sep: 0, share: .5, pitch: 15, track: .2, arms: [-.06, .17, -.12], splay: .55, err: 'back' },
  { trim: -0.03, elbowIn: .55, A: 2.3, wave: 17, half: 2.4, lean: -5.5, roll: .9, pump: .3, w: .34, wedge: 17, wedge1: 17, open: .8, knock: .12, knee0: 37, knee1: 54, sep: .35, share: .7, pitch: 15, track: .2, arms: [-.06, .17, -.12], reach: .05, splay: .55, err: 'rotate' },
  { skid: 11, A: 2.9, wave: 19, half: 1.9, lean: 33, w: .13, wedge: 0, wedge1: 0, knee0: 40, knee1: 50, sep: .4, share: .78, pitch: 32, track: .15, plant: 1.3, plantC: .12, roll: .3, elbow: .7, raise: .06, drop: .06, tip: .62, wide: .2, trail: [36, 24], reach: .2, err: 'aframe' },
  { trim: 0.07, A: 4.8, wave: 25, half: 1.7, lean: 60, w: .15, wedge: 0, wedge1: 0, knee0: 66, knee1: 36, sep: .3, share: .82, pitch: 42, track: .035, roll: .42, reach: .26, elbow: .9, raise: .1, drop: .16, tip: .66, wide: .3, floor: .14, carve: 1, err: 'bank' },
  { skid: 13, trim: 0.11, A: .95, wave: 8.6, half: .85, lean: 33, w: .12, wedge: 0, wedge1: 0, knee0: 72, knee1: 46, sep: .9, share: .76, pitch: 38, track: .1, plant: 1.3, elbow: .4, trail: [36, 8], reach: .14, err: 'back' },
  // 5 直滑降，6 半犁式转弯，7 搓雪大弯，8 卡宾中弯，9 卡宾小弯
  { elbowIn: .5, A: 0, wave: 17, half: 2.4, lean: 0, w: .13, spread: 0, wedge: 0, wedge1: 0, knee0: 30, knee1: 40, sep: 0, share: .5, pitch: 20, track: .13, arms: [-.02, .12, -.06], splay: .4, err: 'back' },
  { skid: 5, A: 3.9, wave: 20, half: 3.1, lean: 25, w: .13, wedge: 0, wedge1: 0, christie: .62, pump: .88, knee0: 30, knee1: 60, sep: .5, share: .84, pitch: 24, track: .17, roll: .5, reach: .06, elbowIn: .15, arms: [.07, .15, -.12], splay: .5, err: 'rotate' },
  { skid: 12, A: 4.6, wave: 30, half: 2.7, lean: 35, w: .13, wedge: 0, wedge1: 0, knee0: 38, knee1: 46, sep: .34, share: .78, pitch: 32, track: .15, plant: 1.3, plantC: .1, roll: .3, elbow: .7, raise: .06, drop: .06, tip: .62, wide: .2, trail: [36, 24], reach: .2, err: 'inside' },
  { trim: .08, A: 3.2, wave: 18.5, half: 1.35, lean: 56, w: .14, wedge: 0, wedge1: 0, knee0: 68, knee1: 38, sep: .45, share: .82, pitch: 42, track: .035, roll: .4, reach: .24, elbow: .8, raise: .08, drop: .14, tip: .6, wide: .3, floor: .16, carve: 1, err: 'bank' },
  { trim: .1, A: 1.75, wave: 12, half: .95, lean: 50, w: .13, wedge: 0, wedge1: 0, knee0: 74, knee1: 42, sep: .7, share: .8, pitch: 40, track: .035, roll: .32, reach: .18, elbow: .6, raise: .05, drop: .1, tip: .4, wide: .3, floor: .2, carve: 1, err: 'back' },
  // 10 陡坡，11 蘑菇，12 粉雪和野雪。bump 是雪包：高、前后间距、左右间距；deep 是雪板陷进雪里的深度
  { skid: 29, grip: .75, trim: .1, A: 1.75, wave: 9.6, half: 1.05, lean: 34, w: .13, wedge: 0, wedge1: 0, knee0: 74, knee1: 44, sep: .92, share: .84, pitch: 25, track: .1, plant: 1.3, elbow: .4, trail: [36, 8], reach: .16, arms: [.06, 0, .02], err: 'inside' },
  { skid: 14, pump: .001, fold: 22, A: .62, wave: 96 / 14, half: .95, lean: 20, w: .1, wedge: 0, wedge1: 0, knee0: 108, knee1: 40, sep: .95, share: .68, pitch: 22, track: .1, plant: 1.3, elbow: .3, trail: [40, 7], reach: .12, arms: [.12, -.05, .02], swing: [-2.84, -.32, -.37, 1.26], hit: [.2, .51, .1, .49], fan: [26.5, .25, 0], bump: [.28, 96 / 28, 2.5], err: 'back' },
  { skid: 5, pump: .1, trim: .05, A: 1.35, wave: 11.5, half: 1.15, lean: 30, w: .105, wedge: 0, wedge1: 0, knee0: 66, knee1: 46, sep: .7, share: .58, pitch: 22, track: .1, plant: 1.3, elbow: .35, trail: [40, 1], reach: .16, arms: [.08, -.05, .02], swing: [-1.51, .3, -.4, 1.11], hit: [-.14, .38, .04], fan: [11, .07, .23], deep: .32, err: 'back' },
  // 陡坡的前两档。第三档就是上面的陡坡动作。圆弯过了滚落线继续转，快到横对山坡时最慢，再换弯
  { skid: 16, A: 2.9, wave: 16.4, half: 2.3, lean: 30, w: .13, wedge: 0, wedge1: 0, knee0: 44, knee1: 46, sep: .36, share: .8, pitch: 28, track: .13, plant: 1.3, plantC: .08, roll: .28, elbow: .6, raise: .04, drop: .04, trail: [36, 20], reach: .16, slope: 33, far: 1.34, trk: { h: p => rad(76) * Math.cos(p), v: p => 4 * (1 - .32 * Math.cos(2 * (p - .2))) }, err: 'inside' },
  { skid: 21, grip: .35, trim: .05, A: 2.5, wave: 12.6, half: 1.5, lean: 33, w: .13, wedge: 0, wedge1: 0, knee0: 60, knee1: 45, sep: .66, share: .82, pitch: 27, track: .11, plant: 1.3, elbow: .5, trail: [36, 14], reach: .16, arms: [.03, 0, .01], slope: 33, far: 1.22, err: 'inside' }
];
// 地形。雪包一前一后错开排列，人从包顶换弯，绕着包滑到沟里；粉雪里雪板在弯中陷得深，换弯时浮起来
// 滑手反复走同一条线，雪包之间磨出一条弯弯的沟：沟底就是人走的线，两侧堆高，包头最鼓。app.js 里的 BUMP_GL 是同一条公式，改一处要改两处
const LANE = { a: .62, w: 96 / 14, r: .2, s: .8, top: .16 };
const bumpAt = (m, x, z) => {
  if (!m.bump) return 0; const [H, L, B] = m.bump, c = Math.cos(2 * Math.PI * z / L) * Math.cos(Math.PI * x / B), k0 = Math.floor(x / B); let e = 0;
  for (let k = k0; k < k0 + 2; k++) { const d = (x - k * B - LANE.a * Math.sin(2 * Math.PI * z / LANE.w + k * Math.PI / 2)) / LANE.s; e += Math.exp(-d * d); }
  return H * c + (1 - e) * (LANE.r + LANE.top * Math.max(0, c) ** 2);
};
const floatOf = (m, p) => m.deep ? m.deep * .3 * (1 + Math.cos(2 * (p - .15))) : 0;
const snowTop = (m, x, z) => m.deep || bumpAt(m, x, z); // 雪面高度：粉雪以雪板最深处为 0，雪面在上方
/* 雪板和雪的接触。所有动作共用这一套，只看雪板的位置、立刃和压力，不按动作调：
   1. sinkAt 按压力和滑法算脚下切进雪里多深；2. underSki 让雪板架在起伏的雪面上；3. flexSki 求板头和板尾要弯多少，板刃才会从板头到板尾都咬住雪；
   4. snow.js 用同一块雪板的形状在雪上压出沟和雪沿。以后换成动作捕捉的数据，只要给出每一刻的雪板位置，后面三步不用改 */
const FLEX = .1, SHOVEL = .74, TAIL = -.76; // 板头、板尾最多弯起多少；板头和板尾最宽的地方。bite 是板头切入的深度占脚下的几成：入弯时板头先咬雪，之后压力移到脚下
const under0 = (m, x, z) => m.bump ? bumpAt(m, x, z) : 0;
const underSki = (m, x, z, sf, y) => {
  if (!m.bump) return { y, k: m.deep ? .1 : 0 };
  const h = [-.7, -.35, 0, .35, .7].map(d => bumpAt(m, x + sf.x * d, z + sf.z * d)), k = (h[4] * 2 + h[3] - h[1] - h[0] * 2) / 3.5;
  const over = v => { v -= FLEX; return (v + Math.sqrt(v * v + .003)) / 2; }; // 沟底太弯、雪板弯不下去时，板头和板尾先切进两边的雪包，剩下的把脚托高
  return { y: h[2] + .45 * Math.max(0, smax(over(h[4] - k * .7 - h[2]), over(h[0] + k * .7 - h[2]), .04) - .02), k };
};
// 切进雪里的深度：平放时浅，立刃加压后深；卡宾刻得深，搓雪刮得浅，蘑菇的雪松一些
const sinkAt = (m, t, out, slip) => m.deep ? 0 : (m.bump ? .016 : .009) + t * mix(.62, 1, ss(-.4, .4, out)) * mix(.036, m.bump ? .03 : .02, ss(.02, .2, slip));
// 现代全山板的轮廓：板头 129、板腰 84、板尾 110 毫米，板头圆钝，只在最前面 20 厘米平缓翘起，板尾接近平直。FS 是立刃时板刃的半宽
const sideCut = z => .042 + (z > .02 ? .0225 * Math.min(1, (z - .02) / .72) ** 2 : .013 * Math.min(1, (.02 - z) / .78) ** 2);
const skiRise = z => { const up = Math.max(0, z - .68) / .2, dn = Math.max(0, -.7 - z) / .1; return .04 * up ** 2.2 + .011 * dn * dn; };
const skiBend = (z, f, b) => { const k = (z - .02) / (z > .02 ? .72 : .78); return (z > .02 ? f : b) * (k > 1 ? 1 + .8 * (k - 1) : k * k); }; // 板头板尾弯起的高度
function flexSki(m, g, z0, base) {
  const want = [[SHOVEL, g.bite], [TAIL, .85]].map(([z, share]) => { // 把板刃放到该在的深度，反推要弯多少。立得越高，要弯得越多才贴得住雪
    const w = sideCut(z), q = [-1, 1].map(e => { const p = g.base.clone().addScaledVector(g.xl, e * w).addScaledVector(g.zl, z).addScaledVector(g.up, skiRise(z)); return under0(m, p.x, z0 + p.z) + (m.deep ? base : 0) - g.pen * share - p.y; });
    return smax(q[0], q[1], .004) / Math.max(.35, g.up.y);
  });
  const on = (1 - g.air) * (1 - (g.float || 0)), lim = v => { const q = Math.tanh(v / FLEX / 1.25); return FLEX * 1.25 * q * (q < 0 ? 1 / (1 - 2 * q) : 1); }; // 往上弯得多，往下垂得少：过包顶时板头板尾悬空
  g.flexF = m.deep ? .067 : on * lim(want[0]); g.flexB = m.deep ? .067 : on * lim(want[1]);
}
const shapeOf = p => { const s = Math.sin(p); return 1.35 * s / Math.sqrt(1 + .8225 * s * s); };
// 错误动作里雪板比行进方向多转出去的角度：直接拧板（pivot）在入弯时最大，立刃不够（flat）全程有一点
const upper = p => .5 + .5 * Math.cos(2 * (p - .5)); // 上半弯为 1，下半弯为 0
// grip（前搓后卡）：上半弯照常搓雪，过了滚落线少搓、立刃更大。陡坡水平越高越明显，依据 NZSIA：陡坡上立刃来得更晚，弯尾立刃最大
const late = (m, p) => (m.grip || 0) * (1 - upper(p));
const skidOf = (p, ew, m) => m.yaw ? pathAt(m, p).h - m.yaw(p) : rad(m.skid || 0) * (1 - late(m, p)) * shapeOf(p + .2) + rad(30) * (ew.pivot || 0) * shapeOf(p + .5) * (.35 + .65 * upper(p)) + rad(11) * (ew.flat || 0) * shapeOf(p + .2) + rad(15) * (ew.lag || 0) * shapeOf(p + .3) * upper(p) + (ew.brake || 0) * (rad(34) * shapeOf(p) * (1 - upper(p)) - rad(m.skid || 0) * .75 * shapeOf(p + .2) * upper(p));
// 每条腿在自己当外侧腿的那个弯里，入弯段的权重（A 板和半犁式在这时把板尾推开）
const earlyOf = (p, s) => { let u = p - (s > 0 ? 0 : Math.PI); u -= 2 * Math.PI * Math.round(u / (2 * Math.PI)); return ss(-1.15, 0, u) * (1 - ss(.35, 1.5, u)); };
// 半犁式（PSIA、NZSIA 标准，时机对照奥地利指导员示范视频）：换弯后两板一起打开小犁式，都用内刃；带着犁式过滚落线；
// 然后内侧板从内刃慢慢放平、边转边扫回来，换到外刃，变成平行。turns 把前后几个弯的同一段动作加起来，跨弯时不断开
const turns = (p, f) => { const q = Math.PI, n = Math.floor(p / q); let v = 0; for (let k = n - 1; k <= n + 1; k++) v += f(p / q - k, k % 2 ? -1 : 1); return v; }; // f(弯内进度 0 到 1，外侧脚)
const christieAt = (m, p, s, ew = {}) => m.christie ? m.christie * turns(p, (u, o) => { const l = ew.late || 0, d = .3 * l + (m.match || 0); return ss(.05, .38, u) * (1 - ss(.52 + d, .82 + d, u)) * (o === s ? 1 : 1 + .7 * l); }) : 0;
// 内侧板用内刃的程度：1 是内刃，降到约 0.7 时板底放平，0 是和外侧板一样用外刃
const innerAt = (p, s, late) => turns(p, (u, o) => o === s ? 0 : ss(-.2, .26, u) * (1 - ss(.42 + .32 * late, .84 + .3 * late, u)));
const wedgeIn = (p, no) => turns(p, u => ss(.05, .36, u) * (1 - ss(.9, 1.25, u)) * (1 - no * ss(.5, .75, u))); // 犁式还没打开时，内侧板先放平
const outerAt = (p, s) => turns(p, (u, o) => o === s ? ss(.05, .34, u) * (1 - ss(.36, .6, u)) : 0);
// 雪板朝向和行进方向的夹角（正值表示板头偏向 -x）：犁式来自内八，搓雪错误来自拧板。有夹角时，雪痕是整条板刃扫过的面
const slipOf = (m, q, s, ew) => skidOf(q, ew, m) + s * rad(19) * christieAt(m, q, s, ew) + s * toeOf(m, q, ew);
// 两脚离中线多远、两板内八多少度。雪痕和雪花也用这两个数，错误动作的痕迹才对得上雪板
const brakeOf = (m, p) => m.A ? 0 : m.brake ? m.brake(p) : (1 - Math.cos(p)) / 2;
const wideOf = (m, p, ew = {}) => { const b = brakeOf(m, p); return (m.stance ? m.stance(p) : m.w + (m.spread || 0) * b) + .045 * (ew.noroll || 0) + (.03 + .2 * b) * (ew.split || 0) + (m.bump || m.deep ? .13 : 0) * (ew.split || 0) - .235 * b * (ew.cross || 0) + .2 * (ew.huge || 0); };
const toeOf = (m, p, ew = {}) => { const b = brakeOf(m, p); return rad((m.toe ? m.toe(p) : m.wedge ? mix(m.wedge, m.wedge1, b) : m.wedge1 * b) - (2 + 5 * b) * (ew.split || 0) + 13 * (ew.huge || 0)); };
// 半犁式里把内侧板抬离雪面去并拢的时间段
const liftOf = (p, s, ew = {}) => { if (!ew.lift) return 0; const q = Math.PI; let u = p - (s > 0 ? q : 0); u -= 2 * q * Math.floor(u / (2 * q)); return ew.lift * ss(.44 * q, .64 * q, u) * (1 - ss(.78 * q, 1 * q, u)); };
// 练习可以有自己的路线：trk.h 是行进方向，trk.v 是速度，先积分成表再查；其余动作走正弦弯
const TRK = 720;
function trackAt(m, p) {
  const T = m.track_ ??= (() => {
    const x = [0], z = [0], d = 2 * Math.PI / TRK; for (let i = 0; i < TRK; i++) { const q = (i + .5) * d, v = m.trk.v(q) * d, h = m.trk.h(q); x.push(x[i] + v * Math.sin(h)); z.push(z[i] + v * Math.cos(h)); }
    const X = x[TRK], c = x.reduce((a, v, i) => a + v - X * i / TRK, 0) / (TRK + 1); return { x: x.map((v, i) => v - X * i / TRK - c), z };
  })();
  const u = p / (2 * Math.PI), k = Math.floor(u), i = Math.min(TRK - 1, Math.floor((u - k) * TRK)), t = (u - k) * TRK - i, d = 2 * Math.PI / TRK, v0 = m.trk.v(p - t * d) * d, v1 = m.trk.v(p - t * d + d) * d, h0 = m.trk.h(p - t * d), h1 = m.trk.h(p - t * d + d);
  const her = (a, b, da, db) => { const t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * a + (t3 - 2 * t2 + t) * da + (3 * t2 - 2 * t3) * b + (t3 - t2) * db; };
  return { x: her(T.x[i], T.x[i + 1], v0 * Math.sin(h0), v1 * Math.sin(h1)), z: k * T.z[TRK] + her(T.z[i], T.z[i + 1], v0 * Math.cos(h0), v1 * Math.cos(h1)), h: m.trk.h(p) };
}
// sh：往哪边转、转得多急；airOf：这只板离开雪面的程度（0 踩实，1 离雪）
const shOf = (m, p) => m.sh ? m.sh(p) : shapeOf(p);
const airOf = (m, p, s) => m.lift || m.hop ? Math.min(1, ((m.lift ? m.lift(p, s)[0] : 0) + (m.hop ? m.hop(p) : 0)) / .03) : 0;
const pathAt = (m, p) => m.board ? ridePath(m, p) : m.trk ? trackAt(m, p) : ({ x: m.A * Math.sin(p), z: m.wave * p / (2 * Math.PI), h: Math.atan2(m.A * Math.cos(p), m.wave / (2 * Math.PI)) });

function basis(up, fwd) { // 以 up 为主轴、fwd 为参考前向的旋转
  const y = up.clone().normalize(), x = V().crossVectors(y, fwd).normalize(), z = V().crossVectors(x, y);
  return new THREE.Matrix4().makeBasis(x, y, z);
}
const skinMat = (joint, rot, rest, restRot) => {
  const m = rot.clone(); if (restRot) m.multiply(restRot.clone().transpose());
  const t = rest.clone().applyMatrix4(m); m.setPosition(joint.clone().sub(t)); return m;
};
function ik(a, c, la, lb, pole) { // 两段骨骼的中间关节
  const d = c.clone().sub(a), L = Math.min(d.length(), (la + lb) * .999); d.normalize();
  const q = (la * la - lb * lb + L * L) / (2 * L), h = Math.sqrt(Math.max(0, la * la - q * q));
  const n = pole.clone().addScaledVector(d, -pole.dot(d)).normalize();
  return { mid: a.clone().addScaledVector(d, q).addScaledVector(n, h), n };
}

// 拖杖要向外让开腿多少：先沿整个动作算一遍，取局部最大值再平滑，查表使用
const sideTab = {};
const errs = (level, err) => typeof err === 'number' ? (err ? { [MOVES[level].err]: err } : {}) : err; // 错误种类 → 程度
function sideOf(level, leg, phase, err) {
  const N = 96, tab = e => sideTab[level + '_' + e] ??= (() => {
    const raw = Array.from({ length: N }, (_, i) => solve(level, i / N * 2 * Math.PI, e ? { [e]: 1 } : 0, 0, true).map(g => g.side));
    return [0, 1].map(k => { const mx = raw.map((_, i) => { let v = 0; for (let d = -6; d <= 6; d++) v = Math.max(v, raw[(i + d + N) % N][k]); return v; }); return mx.map((_, i) => { let s = 0, w = 0; for (let d = -9; d <= 9; d++) { const g = Math.exp(-d * d / 18); s += g * mx[(i + d + N) % N]; w += g; } return s / w; }); });
  })();
  const at = t => { const u = ((phase / (2 * Math.PI)) % 1 + 1) % 1 * N, i = Math.round(u), x = u - i, q = d => t[(i + d + N) % N]; return q(-1) * (.5 - x) ** 2 / 2 + q(0) * (.75 - x * x) + q(1) * (.5 + x) ** 2 / 2; };
  const b = at(tab(0)[leg]); let v = b; for (const k in err) if (err[k] > 1e-4) v += Math.min(1, err[k]) * (at(tab(k)[leg]) - b); return v;
}

// 点杖的时间窗（以弯的相位计）：杖尖在 a 触雪、在 b 离雪，中间钉在雪上不动，手从上方越过
const PL = { lead: .3, out: .4, tc: .05, fwd: -.05, side: .06, tin: .065, tout: .12 };
const coast = (e, T) => { const x = Math.min(1, e / T); return e > T ? e - T / 2 : T * (x ** 3 - x ** 4 / 2); }; // 窗口外杖尖相对雪面逐渐松开的距离
const plantAt = m => { const k = Math.PI / m.half, c = m.plantC || .05, h = PL.tc / 2 * k; return { a: c - h, b: c + h, c, k, reach: Math.hypot(m.A, m.wave / (2 * Math.PI)) * h }; };
// 手臂有重量：身体先动，手和肘晚一点跟上，再软软地到位。取肩膀 0.06 和 0.13 秒前相对身体的位置，差多少就落后多少；幅度封顶，不会乱晃
function armLag(level, phase, err, slope, m, now, i) {
  const old = m.lag_?.phase === phase && m.lag_.err === err ? m.lag_.v : (m.lag_ = { phase, err, v: [.06, .13].map(t => { const q = phase - t * Math.PI / m.half, x = pathAt(m, q).x, g = m.bump ? bumpAt(m, x, pathAt(m, q).z) : 0; return solve(level, q, err, slope, 3).map(k => k.h0.sub(V(x, g, 0))); }) }).v;
  const d = old[0][i].clone().multiplyScalar(.55).addScaledVector(old[1][i], .45).sub(now), L = Math.hypot(d.length(), .02) / .1; return d.multiplyScalar((m.com ? .3 : .75) * Math.tanh(L) / L);
}
function solve(level, phase, err = 0, slope = 0, probe = false) {
  if (MOVES[level].board) return ride(level, phase, err, probe); // 单板见 ride.js
  const m = MOVES[level], P = pathAt(m, phase), sh = shOf(m, phase), a = sabs(sh), ew = errs(level, err), E = k => ew[k] || 0;
  const slipH = P.h; if (m.yaw) P.h = m.yaw(phase); // 横滑时身体跟着雪板的方向站，不跟行进方向
  const n = V(0, 1, 0), f = V(Math.sin(P.h), 0, Math.cos(P.h)), l = V(Math.cos(P.h), 0, -Math.sin(P.h));
  const brake = m.brake ? m.brake(phase) : (1 - Math.cos(phase)) / 2, wedge = toeOf(m, phase, ew);
  const w = wideOf(m, phase, ew), hop = m.hop ? m.hop(phase) : 0, root = V(P.x, (m.bump ? bumpAt(m, P.x, P.z) : floatOf(m, phase)) + hop, 0), t = m.A ? a : brake;
  const back = Math.min(1, E('back') + .4 * E('hipback')), bank = Math.min(1, E('bank') + E('inside') + .35 * E('vski')), hb = E('hipback');
  const kt = m.pump ? .5 - .5 * Math.cos(2 * (phase - m.pump)) : t; // 犁式：入弯前伸直，弯的后半段屈到最低
  let knee = rad(mix(m.knee0, m.knee1, kt) + (m.bump ? 5 : 20) * back - 14 * bank * a - (m.carve ? (m.knee0 > 70 ? 34 : 25) : 44) * E('popup') * (1 - a) + 10 * E('flat') * a + (m.bend ? m.bend(phase) : 0));
  knee = mix(knee + rad(11) * E('huge') + rad(10) * E('dump') * a, m.bump ? rad(48) : m.deep ? rad(26) : rad(9), .92 * E('stiff'));
  // 入弯先后：骨盆的倾斜整体落后一点，脚踝和膝盖的立刃领先一点。两者都是连续曲线，换刃时没有跳变
  const wedged = m.wedge || !m.A, lag = wedged ? 0 : .12 / (m.turns || 1), lead = wedged || m.sh ? 0 : rad(m.lean) * .17 * Math.cos(phase) ** 3 * (1 - 1.6 * E('lag'));
  const lp = phase - lag - .5 * E('lag'), ls = Math.sin(lp), pk = E('park'), open = m.christie ? (christieAt(m, phase, 1) + christieAt(m, phase, -1)) / 2 / m.christie : 0, lean = (1 - .62 * open) * rad(m.lean + (m.wedge ? 12 - m.lean - 3 : 0) * E('rotate') + (m.wedge ? 13 - m.lean : m.christie ? 9 : 0) * E('inside')) * mix(shOf(m, lp), .98 * ls * 1.06 / Math.sqrt(ls * ls + .12), pk) * (1 + .22 * late(m, phase)) * (1 - .12 * bank) * (1 - .48 * E('flat')) * (1 - E('pivot') * (.12 + .3 * upper(phase)));
  const dist = Math.sqrt(FEMUR ** 2 + SHIN ** 2 + 2 * FEMUR * SHIN * Math.cos(knee));
  const hillAt = m.bump ? -underSki(m, P.x, P.z, f, 0).k : 0; // 包的坡度：板头朝下时，身体跟着往前
  const psi = Math.asin(FEMUR * Math.sin(knee) / dist), beta = rad(mix(17, 1, back));
  const aft = -dist * Math.sin(psi - beta) + (m.trim || 0) * (1 - back) * (m.trim > 0 ? 1 - a : 1) + (m.bump ? .62 * dist * hillAt : 0) + (m.rock ? m.rock(phase) : 0) - .07 * E('bow') - .1 * E('dump') * a;

  // 骨盆与躯干朝向
  const dir = (yaw, roll, pitch) => {
    const F = V(Math.sin(yaw), 0, Math.cos(yaw)), S = V(Math.cos(yaw), 0, -Math.sin(yaw));
    const U = n.clone().multiplyScalar(Math.cos(roll)).addScaledVector(S, -Math.sin(roll));
    const up = U.clone().multiplyScalar(Math.cos(pitch)).addScaledVector(F, Math.sin(pitch));
    return basis(up, F.clone().addScaledVector(U, -Math.tan(pitch)));
  };
  const rot = E('rotate') * -sh * rad(m.carve ? 26 : 38), sep = m.sep * (1 - E('follow') * .85), pitch = rad(m.pitch - 6 * back + 34 * E('bow') - 8 * E('stiff') + (m.fold ? -m.fold * (kt - .5) * (1 - E('stiff')) : m.pump ? 9 * (kt - .5) : 0) + (m.com ? .4 * (knee / rad(1) - 45) : 0));
  const tilt = -rad(15) * E('side'); // 重心偏到左脚
  const pelvisR = dir(P.h * (1 - sep * .45) + rot * .5 + sh * rad(30) * hb, lean * mix(.62, 1, bank) + tilt * .3, pitch * .55);
  const chestYaw = P.h * (1 - sep) + rot + sh * rad(20) * hb, chestR = dir(chestYaw, lean * (mix(m.roll || .22, 1.05, bank) + .3 * E('inside') - .3 * E('dump')) + tilt, pitch * 1.12);
  const midR = new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromRotationMatrix(pelvisR).slerp(new THREE.Quaternion().setFromRotationMatrix(chestR), .5));

  // 两只雪板：左 +1，右 -1
  const legs = [1, -1].map(s => {
    const out = s * sh, st = E('stem') * earlyOf(phase, s) + christieAt(m, phase, s, ew), li = m.lift ? m.lift(phase, s) : [0, 0, 0], yaw = P.h - (m.yaw ? 0 : skidOf(phase, ew, m)) + (li[2] || 0) - s * wedge - s * rad(19) * st + s * rad(17) * E('vski') * spos(-out); // out>0 为外侧
    const sf = V(Math.sin(yaw), 0, Math.cos(yaw)), sl = V(Math.cos(yaw), 0, -Math.sin(yaw));
    const foot = root.clone().addScaledVector(l, s * (w + .15 * st + .14 * christieAt(m, phase, s, ew) + (m.carve ? .075 : .035) * E('aframe') + .05 * E('vski') * spos(-out))).addScaledVector(f, m.wedge ? 0 : -out * .07);
    const u = underSki(m, foot.x, P.z + foot.z, sf, floatOf(m, phase)); if (m.bump || m.deep) foot.y = u.y + hop - (m.deep || 0) * (out * .4 + .04) * E('single') * a;
    const up = V(-sf.x * u.k, 1, -sf.z * u.k).normalize(), air = airOf(m, phase, s), slip = Math.abs(slipOf(m, phase, s, ew)), float = Math.min(1, liftOf(phase, s, ew) * 4 + (s > 0 ? E('cross') * brake : 0));
    foot.y += li[0] + 0.17 * liftOf(phase, s, ew) + (s > 0 ? .035 * E('cross') * brake : 0);
    return { up0: li[0], tilt: li[1] || 0, air, float, slip, pen: sinkAt(m, m.lift || m.hop ? .35 * t : t, m.A ? out : 1, slip), bite: m.A ? .7 + .4 * upper(phase) : .85, s, out, yaw, sf, sl, foot, nt: up, side: m.bump ? Math.atan((bumpAt(m, foot.x + sl.x * .1, P.z + foot.z + sl.z * .1) - bumpAt(m, foot.x - sl.x * .1, P.z + foot.z - sl.z * .1)) / .2) : 0, edge: 0 };
  });
  const outer = sh >= 0 ? legs[0] : legs[1], inner = sh >= 0 ? legs[1] : legs[0];
  const hipOf = (g, pel) => pel.clone().add(V(g.s * REST.hip[0], 0, 0).applyMatrix4(pelvisR));
  const place = (g, pel, side = 0) => {
    g.hip = hipOf(g, pel);
    for (let i = 0; i < 6; i++) {
      g.up = g.nt.clone().multiplyScalar(Math.cos(g.edge)).addScaledVector(g.sl, Math.sin(g.edge)); if (g.tilt) g.up.multiplyScalar(Math.cos(g.tilt)).addScaledVector(g.sf, Math.sin(g.tilt));
      g.base = g.foot.clone().addScaledVector(n, SKI_HALF * (Math.hypot(Math.sin(g.edge + g.side), .1) - .1) - g.pen);
      g.ankle = g.base.clone().addScaledVector(g.up, ANKLE_H);
      const r = ik(g.hip, g.ankle, FEMUR, SHIN, g.sf.clone().addScaledVector(g.sl, side)); g.knee = r.mid; g.n = r.n;
      const u = g.knee.clone().sub(g.ankle); g.edge = mix(g.edge, Math.atan2(u.dot(g.sl), u.dot(g.nt)), .8);
    }
  };
  const axis = n.clone().multiplyScalar(Math.cos(lean)).addScaledVector(l, -Math.sin(lean));
  // 左右腿各自求出骨盆高度，再按重心所在的一侧平滑过渡，外侧腿交接时不会突变
  let W = mix(ss(-.5, .5, sh), 1, m.A ? 0 : E('side')); const [liftL, liftR] = legs.map(g => m.lift ? ss(0, .09, g.up0) : 0);
  if (m.lift) { const p = (W + .02) * (1 - liftL) + .001, q = (1.02 - W) * (1 - liftR) + .001; W = p / (p + q); } // 抬起一只板时，由另一条腿决定身体高度
  const pelAt = h => root.clone().addScaledVector(l, .16 * E('side') - .09 * E('dump') * sh).addScaledVector(axis, h).addScaledVector(f, aft).addScaledVector(l, (liftR - liftL) * w * .85 * (m.over || 1 - .8 * a)); // 直滑抬板时，身体移到踩实的那只脚上方
  const need = legs.map(g => { let lo = m.bump ? .1 : .3, hi = 1.05; for (let i = 0; i < 20; i++) { const h = (lo + hi) / 2; place(g, pelAt(h)); g.hip.distanceTo(g.ankle) > dist ? hi = h : lo = h; } return (lo + hi) / 2; });
  const pel = pelAt(mix(need[1], need[0], W));
  if (m.com) { // 跳跃的练习：重心走哪条线由 m.com 定（空中只受重力），骨盆放到让重心正好落在线上的位置，膝和踝弯多少跟着来
    const c = m.com(phase), q = (R0, k, b, y = 0) => R(k).sub(R(b)).add(V(0, y, 0)).applyMatrix4(R0), lu = q(pelvisR, 'lumbar', 'pelvis'), ch = lu.clone().add(q(midR, 'chest', 'lumbar'));
    const top = q(pelvisR, 'pelvis', 'pelvis', .06).multiplyScalar(.15).addScaledVector(lu.clone().add(V(0, .07, 0).applyMatrix4(midR)), .13).addScaledVector(ch.clone().add(V(0, .14, 0).applyMatrix4(chestR)), .22).addScaledVector(ch.clone().add(q(chestR, 'head', 'chest', .07)), .08).addScaledVector(ch.clone().add(V(0, .12, .2).applyMatrix4(chestR)), .098);
    for (let i = 0; i < 4; i++) {
      const o = pel.clone().multiplyScalar(.678).add(top); legs.forEach(g => { place(g, pel); o.addScaledVector(g.hip.clone().lerp(g.knee, .43), .1).addScaledVector(g.knee.clone().lerp(g.ankle, .45), .0465).addScaledVector(g.ankle, .0145); });
      const d = V(P.x + (c.x || 0), c.y, c.z || 0).sub(o); if (c.x == null) d.set(0, d.y, 0).addScaledVector(f, root.clone().sub(o).dot(f) + c.f); pel.add(d);
    }
  }
  legs.forEach(g => place(g, pel, (m.knock ? -m.knock * sh : 0) + g.s * ((m.open || 0) + 2.6 * E('loose') - 2.1 * E('pinch')) * Math.tan(wedge) - g.s * 1.1 * E('block') * spos(-g.out))); // 犁式转弯：两膝一起转向弯内，外板内刃立得更多，内板放平
  if (!wedged) { // 两条小腿保持平行：共同的立刃角 = 自然角度 + 脚踝先行的部分
    const E0 = mix(legs[1].edge, legs[0].edge, W) - lead, af = E('aframe'), soft = m.christie ? Math.min(1, Object.keys(ew).reduce((t, k) => t + (k[0] === '_' ? 0 : ew[k]), 0)) : 0, lim = 2.4 + 5.6 * soft; // 半犁式的错误动作：内侧膝盖转到极限时缓缓停住，不突然卡死
    legs.forEach(g => {
      const out = g.s > 0 ? W : 1 - W; let goal = E0 * (1 + af * mix(m.carve ? -.36 : -.5, m.carve ? .02 : .1, out)) * (1 - .55 * E('pivot') * upper(phase));
      if (m.christie) { goal = mix(goal, -g.s * rad(11 * wedgeIn(phase, E('noroll')) + 1.5 * E('noroll')), innerAt(phase, g.s, E('late') + 1.5 * E('noroll'))); goal = mix(goal, -g.s * rad(20), .8 * outerAt(phase, g.s)); }
      let p = -lim, q = lim, c = 0;
      for (let i = 0; i < 20; i++) { c = (p + q) / 2; g.edge = goal; place(g, pel, c); g.edge < goal ? p = c : q = c; }
      if (soft && Math.abs(c) > 1.3) { const k = Math.abs(c) - 1.3; g.edge = goal; place(g, pel, Math.sign(c) * (1.3 + mix(k, Math.tanh(k), soft))); }
    });
  }

  legs.forEach(g => { g.xl = V().crossVectors(g.up, g.sf).normalize(); g.zl = V().crossVectors(g.xl, g.up); flexSki(m, g, P.z, floatOf(m, phase)); });
  if (probe === 4) { if (m.yaw) P.h = slipH; return legs; } // 只要雪板：给雪痕用

  // 躯干链
  const at = (o, R0, k, base) => o.clone().add(R(k).sub(R(base)).applyMatrix4(R0));
  const lum = at(pel, pelvisR, 'lumbar', 'pelvis'), che = at(lum, midR, 'chest', 'lumbar'), nec = at(che, chestR, 'neck', 'chest');
  const headR = dir(mix(chestYaw, P.h, .35) - sh * .12, lean * mix(.12, .8, bank), rad(8 + 30 * E('bow'))), neckR = dir(chestYaw, lean * .18, pitch * .6), hea = at(nec, neckR, 'head', 'neck');
  const bones = []; const T = (i, j, r, k) => bones[i] = skinMat(j, r, R(k));
  T(0, pel, pelvisR, 'pelvis'); T(1, lum, midR, 'lumbar'); T(2, che, chestR, 'chest'); T(3, nec, neckR, 'neck'); T(4, hea, headR, 'head');

  const Fz = V(0, 0, 1);
  legs.forEach((g, i) => {
    const o = 5 + i * 6, r = k => R(k, g.s);
    const tu = g.hip.clone().sub(g.knee), su = g.knee.clone().sub(g.ankle);
    bones[o] = skinMat(g.hip, basis(tu, g.n), r('hip'), basis(r('hip').sub(r('knee')), Fz));
    bones[o + 1] = skinMat(g.knee, basis(su, g.n).multiply(new THREE.Matrix4().makeRotationY(-g.s * TOE * .45)), r('knee'), basis(r('knee').sub(r('ankle')), Fz));
    g.ski = basis(g.up, g.sf);
    // 模型站立时脚尖外开约 17°；进雪鞋后脚的中轴要和雪板一致，小腿骨跟着转一部分
    bones[o + 2] = skinMat(g.ankle.clone().addScaledVector(g.sl, g.s * .004), g.ski.clone().multiply(new THREE.Matrix4().makeRotationY(-g.s * TOE)), r('ankle'));
    // 雪面反力的作用点：平时在足弓下方，后坐时退到脚跟
    g.cop = g.base.clone().addScaledVector(g.sf, mix(.05, -.03, back)); g.cuff = basis(su, g.sf);
    // 肩带与手臂：手向前伸时肩胛随之外展
    const gr = chestR.clone().multiply(new THREE.Matrix4().makeRotationY(-g.s * .26)), sc = che.clone().add(r('sc').sub(R('chest')).applyMatrix4(chestR));
    bones[17 + i] = skinMat(sc, gr, r('sc'));
    const shd = sc.clone().add(r('sh').sub(r('sc')).applyMatrix4(gr));
    const cf = V(Math.sin(chestYaw), 0, Math.cos(chestYaw)), cl = V(Math.cos(chestYaw), 0, -Math.sin(chestYaw));
    const outA = spos(g.out), innA = spos(-g.out);
    if (probe === 3) { g.h0 = shd; return; }
    const lagD = m.drill && (!probe || probe === 5) ? armLag(level, phase, err, slope, m, shd.clone().sub(V(P.x, m.bump ? bumpAt(m, P.x, P.z) : 0, 0)), i) : V(), up = m.hop ? .3 * m.hop(phase) : 0; // 起跳时手臂跟着向上带
    if (m.hands) { // 练习里手有专门的位置：平展、叉腰、端杖、不拿杖
      if (probe) { g.side = 0; g.h0 = shd.clone(); return; }
      const q = HANDS[m.hands]({ g, s: g.s, shd, che, chestR, pel, pelvisR, cf, cl, n, sh, a, outA, innA, legs, brake: m.A ? 0 : brake, d: lagD }), give = q.both ?? q.give ?? 1;
      q.hand.addScaledVector(lagD, give).addScaledVector(n, up * give); q.elbow.normalize().addScaledVector(lagD, 5); // 手被固定时，肘来吸收身体的起伏
      const reach = q.bare ? FARM : FARM + FIST, dir = (q.dir || V()).normalize().addScaledVector(lagD, 3 * give).normalize(), goal = q.bare ? q.hand.clone().addScaledVector(dir, -PALM) : q.hand;
      const d = goal.clone().sub(shd), L = d.length(), M = UARM + reach - .006, h = shd.clone().addScaledVector(d, (M - smax(M - L, 0, .06)) / L), e = ik(shd, h, UARM, reach, q.elbow), real = e.mid.clone().add(h.clone().sub(e.mid).setLength(FARM));
      bones[o + 3] = skinMat(shd, basis(shd.clone().sub(e.mid), cf), r('sh'), basis(r('sh').sub(r('el')), Fz)); bones[o + 4] = bones[o + 5] = skinMat(e.mid, basis(e.mid.clone().sub(real), cf), r('el'), basis(r('el').sub(r('wr')), Fz));
      if (q.bare) { g.grip = { dir, palm: q.palm.addScaledVector(dir, -q.palm.dot(dir)).normalize(), curl: q.curl, spread: q.spread }; bones[o + 5] = skinMat(real, basis(dir.clone().negate(), g.grip.palm), r('wr'), basis(r('el').sub(r('wr')), Fz)); }
      Object.assign(g, { clear: 1, wrist: real, elbow: e.mid, shoulder: shd, hand: q.bare ? real.clone().addScaledVector(dir, PALM) : h, miss: 0, pole: (q.pole || dir.clone()).addScaledVector(lagD, q.sway || 0).normalize(), bare: !!q.bare, plant: 0 }); if (q.touch) { const y = -Math.min(.97, (g.hand.y + q.touch) / POLE), k = Math.sqrt((1 - y * y) / (1 - g.pole.y ** 2)); g.pole.set(g.pole.x * k, y, g.pole.z * k); } /* 手的位置定了以后再定杖：杖尖一直划进雪里 1.4 厘米 */ g.tip = g.hand.clone().addScaledVector(g.pole, POLE); return;
    }
    // 两手在身前、手肘微屈。外手随弯向前、向外伸，停在肩下方，杖身留在外腿外侧
    const reach = m.reach || .1; let hand = shd.clone().addScaledVector(cf, mix(.37, .2, back) - .5 * reach * outA).addScaledVector(cl, g.s * (.17 + reach * outA + .06 * back + (m.drop || 0) * .5 * innA)).addScaledVector(n, -.24 + (.5 * reach + (m.raise || 0)) * outA - (m.drop || 0) * innA); // 外手抬高，内手放低靠近雪面
    if (m.arms) hand.addScaledVector(cl, g.s * m.arms[0]).addScaledVector(n, -m.arms[1]).addScaledVector(cf, m.arms[2]);
    if (m.plant) hand.addScaledVector(cl, g.s * (.1 * E('follow') + .06 * back + .05 * E('inside') + .05 * hb)); // 错误动作里杖也不能压到雪板
    if (m.drill && !m.plant) { // 练习里双手拿杖：手随惯性让，山上侧的手高一点靠前一点；m.arm 是这个练习自己的摆臂
      const w = m.arm ? m.arm(phase, g.s) : [0, 0, 0], hi = m.yaw ? innA : 0; hand.addScaledVector(lagD, .85).addScaledVector(n, up + w[1] + .07 * hi).addScaledVector(cl, g.s * w[0]).addScaledVector(cf, w[2] + .05 * hi);
    }
    if (ew.arms) hand.addScaledVector(cf, -.27 * ew.arms).addScaledVector(n, -.12 * ew.arms).addScaledVector(cl, g.s * .07 * ew.arms); // 手掉到身后
    hand.y = smax(hand.y, (m.floor || .3) + (m.deep || root.y), .06);
    // 拖杖：杖尖在身后离雪几厘米，遇到腿就向外让开
    const tipUp = mix(.1, m.tip || .1, outA); // 高速卡宾时外杖向后拖，杖尖离开雪面
    // swing 是杖向前摆、向后倒的起止时刻；fan 是杖摆到最前的角度、半路往外绕多少、点下时往外多少；hit 是杖尖踩实、离雪的时刻，点杖前手多抬的一点，杖尖用多久落下。0 是换弯那一刻
    // 蘑菇：人到包顶时才点，点在包的背坡（下山侧），杖尖停在原地，人从旁边滑过去。点早了会点在迎面坡上，手会被带到身后
    // 点杖级别：手握住杖，杖只随手腕前后摆。al 是杖尖的前后角度（正为在手前方），慢慢向前摆，触雪后随身体经过而向后倒
    let al = 0, beta2 = 0, gap = 0, low = 0, u = 0, go = 0;
    if (m.plant) {
      const o = g.s < 0 ? 0 : Math.PI, W2 = .3 + 1.2 / Math.hypot(m.A, m.wave / (2 * Math.PI)); u = phase - o; u -= 2 * Math.PI * Math.round(u / (2 * Math.PI));
      go = m.swing ? ss(m.swing[0], m.swing[1], u) * (1 - ss(m.swing[2], m.swing[3], u)) : ss(-2.5, -.3 * W2, u) * (1 - ss(-.35 * W2, .65 * W2, u)); al = rad(mix(-m.trail[0] - m.trail[1] * outA, (m.fan ? m.fan[0] : 13) - 10 * back, go));
      beta2 = ss(-2.2, -.4, u) * (1 - ss(.3, 2, u)); gap = .035 * (1 - ss(-.3 * W2, -.07 * W2, u) + ss(.8, 2.4, u));
      low = m.swing ? ss(m.hit[0] - (m.hit[3] || 1), m.hit[0], u) * (1 - ss(m.hit[1], m.hit[1] + .45, u)) : ss(-1.3, -.07 * W2, u) * (1 - ss(-.05 * W2, .1 * W2 + .5, u)); if (m.swing) hand.addScaledVector(n, m.hit[2] * ss(-2.4, -.6, u) * (1 - ss(-.2, 1.6, u)));
      hand.addScaledVector(cf, (m.plantC ? -.035 : .05) * beta2).addScaledVector(cl, -g.s * .03 * beta2);
    }
    const trail = m.plant ? side => n.clone().multiplyScalar(-Math.cos(al)).addScaledVector(cf, Math.sin(al)).addScaledVector(cl, g.s * side).normalize()
      : side => { const y = Math.min(.96, smax((hand.y - (m.deep || 0) - tipUp) / POLE, .1, .08)), k = Math.sqrt(1 - y * y), h = cf.clone().multiplyScalar(-1).addScaledVector(lagD, 2.5).addScaledVector(cl, g.s * (side + (m.wide || 0) * outA + (m.splay || 0))).normalize(); return n.clone().multiplyScalar(-y).addScaledVector(h, k); };
    if (probe === 2) { g.h0 = hand.clone().addScaledVector(cl, g.s * PL.side).addScaledVector(cf, PL.fwd); return; }
    const room = d => { const e = hand.clone().addScaledVector(d, POLE); let c = 9; legs.forEach(b => { c = Math.min(c, segDist(hand, e, b.hip, b.knee) - .125, segDist(hand, e, b.knee, b.ankle) - .13, segDist(hand, e, b.ankle, b.ankle.clone().addScaledVector(b.sf, .16)) - .1); }); return c; };
    if (probe && probe !== 5) { let k = m.plant ? .06 : .12; while (k < 2.4 && room(trail(k)) < .012) k += .03; g.side = k; return; }
    let dirP = trail(sideOf(level, i, phase, ew) + (m.fan ? m.fan[1] * 4 * go * (1 - go) + m.fan[2] * go : 0)), c0 = room(dirP);
    // 杖有长度：手的高度保证杖尖刚好到雪面，不会插进雪里
    let pin = null, pw = 0;
    if (m.plant && (m.bump || m.deep)) { // 粉雪和蘑菇的雪面离手近：手跟着肩膀走、不往上抬，杖从手腕往后、往外斜，杖尖就让开了雪
      const e = V().addScaledVector(cl, g.s).addScaledVector(cf, m.bump ? mix(-1.6, .5, go) : mix(-1, -.2, low)).setY(0).normalize(), base = dirP.clone(), h0 = base.x * e.x + base.z * e.z, flat = base.x * base.x + base.z * base.z;
      if (m.deep) hand.y -= low * smax(hand.y - m.deep + .1 - .97 * POLE, 0, .03); // 站得高、杖够不到雪时，手才往下放一点
      for (let k = 0; k < 4; k++) {
        const over = hand.y - snowTop(m, hand.x + dirP.x * POLE, P.z + hand.z + dirP.z * POLE) + (m.deep ? mix(-.03, .13, low * low) : mix(-.03, .03, low)), y = -smax(base.y, -over / POLE, m.bump ? .05 : .03), t = Math.sqrt(Math.max(0, h0 * h0 + 1 - y * y - flat)) - h0;
        dirP = V(base.x + e.x * t, -y, base.z + e.z * t);
      }
      const hold = m.bump && probe !== 5 ? ss(-.8, .06, u) * (1 - ss(.42, .95, u)) : 0; // 蘑菇：杖尖扎进雪里以后钉在原地，雪洞就开在这里。先算出停住那一刻杖尖的位置，再让杖一直指着它
      if (hold > 0) {
        const at = solve(level, phase - u + .27, err, slope, 5)[i].tip; at.z += pathAt(m, phase - u + .27).z - pathAt(m, phase).z; const d = at.sub(hand), far = d.length(); d.divideScalar(far); dirP = dirP.clone().lerp(d, hold).normalize(); hand.addScaledVector(d, .04 * Math.tanh(smax(far + .004 - POLE, 0, .02) / .04) * ss(-.55, .15, u) * (1 - ss(.4, .94, u)) * (1 - .8 * back)); // 够不到时手跟着往前送一两厘米
      }
      c0 = room(dirP);
    } else if (m.plant) {
      const y = -dirP.y * POLE + gap, h = mix(hand.y, y, low), w = plantAt(m); hand.y = smax(h, y, .014);
      pw = ss(w.a - PL.lead * w.k, w.a, u) * (1 - ss(w.b, w.b + PL.out * w.k, u));
      if (!m.plantC) pw = 0;
      if (pw > 0) {
        const d = pathAt(m, phase).z - pathAt(m, phase - u + w.c).z; pin = solve(level, phase - u + w.c, err, slope, 2)[i].h0; pin.z -= d;
        const fr = coast(Math.max(0, u - w.b), PL.tout * w.k) - coast(Math.max(0, w.a - u), PL.tin * w.k); pin.x += (g.s < 0 ? 1 : -1) * m.A * fr; pin.z += m.wave / (2 * Math.PI) * fr;
        hand.y = mix(hand.y, Math.sqrt(POLE * POLE - w.reach * w.reach - PL.side * PL.side), pw); // 手高不变，杖像钟摆一样扎进雪里再出来
      }
    }
    { const d = hand.clone().sub(shd), L = d.length(), M = UARM + FARM + FIST - .006, x = M - smax(M - L, 0, .02); hand = shd.clone().addScaledVector(d, x / L); }
    if (pin) { const f = V(mix(dirP.x, (pin.x - hand.x) / POLE, pw), 0, mix(dirP.z, (pin.z - hand.z) / POLE, pw)); f.y = -Math.sqrt(Math.max(.05, 1 - f.lengthSq())); dirP = f; }
    const lift = smax(dirP.y, ((m.deep || 0) - hand.y) / POLE, .008); if (!m.plant) { const k = Math.sqrt((1 - lift * lift) / Math.max(1e-4, 1 - dirP.y * dirP.y)); dirP = V(dirP.x * k, lift, dirP.z * k); }
    const wing = (m.elbow || 0) * outA; // 外侧手肘向外抬起，速度越快、倾斜越大越明显
    const e = ik(shd, hand, UARM, FARM + FIST, V().addScaledVector(n, -.75 + 1.15 * wing - .6 * beta2).addScaledVector(cl, g.s * (.95 + .15 * wing - .45 * beta2 - (m.elbowIn || 0))).addScaledVector(cf, -.4 + .1 * wing).addScaledVector(lagD, m.plant ? 0 : 5));
    const real = e.mid.clone().add(hand.clone().sub(e.mid).setLength(FARM));
    bones[o + 3] = skinMat(shd, basis(shd.clone().sub(e.mid), cf), r('sh'), basis(r('sh').sub(r('el')), Fz));
    bones[o + 4] = skinMat(e.mid, basis(e.mid.clone().sub(real), cf), r('el'), basis(r('el').sub(r('wr')), Fz));
    bones[o + 5] = bones[o + 4]; g.clear = c0;
    g.wrist = real; g.elbow = e.mid; g.shoulder = shd; g.hand = e.mid.clone().add(hand.clone().sub(e.mid).setLength(FARM + FIST)); g.miss = g.hand.distanceTo(hand); g.pole = dirP; g.tip = g.hand.clone().addScaledVector(dirP, POLE); g.high = g.tip.y - (m.bump ? bumpAt(m, g.tip.x, P.z + g.tip.z) : m.deep ? m.deep - .1 : 0); g.plant = m.plant && Math.abs(u) < .5 && g.high < .012 ? 1 : 0;
  });

  if (probe) return legs;

  // 重心：按常用体段质量比例估算
  const pt = (i, k, y = 0) => R(k).add(V(0, y, 0)).applyMatrix4(bones[i]);
  const com = V(); const addM = (v, q) => com.addScaledVector(v, q);
  addM(pt(0, 'pelvis', .06), .15); addM(pt(1, 'lumbar', .07), .13); addM(pt(2, 'chest', .14), .22); addM(pt(4, 'head', .07), .08);
  legs.forEach(g => { addM(g.hip.clone().lerp(g.knee, .43), .1); addM(g.knee.clone().lerp(g.ankle, .45), .0465); addM(g.ankle, .0145); addM(g.shoulder.clone().lerp(g.elbow, .5), .028); addM(g.elbow.clone().lerp(g.wrist, .6), .021); });
  legs.forEach(g => { const k = (mix(m.share, .5, E('bank') * 1.15) - .5) * (1 - .35 * open); g.share = .5 + k * g.out * (1 - 1.25 * E('rotate')) * (1 - .3 * E('aframe')) * (1 - 1.6 * E('inside')) * (1 - 1.3 * E('vski')) * (1 - .7 * hb) * (1 - .6 * E('stem')) * (1 - .55 * E('pivot') * upper(phase)) * (1 - .45 * E('flat')) * (1 - .3 * E('follow')) * (1 - .75 * E('block')) * (1 - .35 * E('late')) * (1 - .6 * E('dump')) * (1 + 4.5 * E('single')) * (1 - .4 * E('lag') * upper(phase)) + g.s * .25 * E('side'); });
  if (m.lift) { const [p, q] = legs.map(g => g.share * (1 - g.air) + 1e-4); legs[0].share = p / (p + q); legs[1].share = q / (p + q); }
  const rel = com.clone().sub(root), comLean = Math.atan2(-rel.dot(l), rel.y);
  const load = Math.cos(slope) / Math.cos(comLean) * (m.hop ? 1 - legs[0].air * legs[1].air : 1); if (m.yaw) P.h = slipH;
  return { m, path: P, sh, a, brake, root, f, l, legs, outer, inner, bones, com, comLean, load, lean, edge: Math.abs(outer.edge), chestYaw, back, bank, knee, err, W, u: ((phase / Math.PI) % 1 + 1) % 1 };
}

// 肌肉相对用力（0 到 1），教学示意
function effort(name, st) {
  const k = name.slice(0, -2), g = name.endsWith('_l') ? st.legs[0] : name.endsWith('_r') ? st.legs[1] : null;
  if (st.m.board) return Math.min(1, Math.max(0, effortB(name === 'abdominal_muscles' ? name : k, g, st) ?? .14));
  const L = g ? g.share * st.load : .5, out = g ? Math.max(0, g.out) : 0, inn = g ? Math.max(0, -g.out) : 0, wg = st.m.wedge ? 1 : 0, top = st.m.bump ? Math.max(0, st.root.y / st.m.bump[0]) : 0, dp = st.m.deep ? 1 : 0, br = st.m.A ? 0 : st.brake;
  const go = st.m.A ? ss(0, .1, st.u) * (1 - ss(.16, .42, st.u)) : 0; // 入弯时臀部带着大腿在髋里转，到弯中换成收紧维持
  const v = {
    quadriceps: .1 + .62 * L + .45 * st.back + .15 * br, gluteal: .05 + .5 * L + .25 * out * st.a + .12 * br + .22 * go, hamstrings: .05 + .42 * L + .32 * top - .15 * st.back,
    adductors: .14 + .4 * inn * st.a + .16 * out + .3 * wg + .24 * dp, calf: .1 + .4 * L - .2 * st.back, shin_muscles: .3 + .15 * L + .5 * st.back,
    iliopsoas: .16 + .6 * top + .55 * inn * st.a + .3 * st.back, back_muscles: .34 + .2 * st.a + .15 * st.back, trapezius: .22 + .08 * st.a, shoulder_muscles: .3 + .16 * st.a, rotator_cuff: .22, abdominal_muscle: .36 + .3 * st.a - .15 * st.bank
  }[name === 'abdominal_muscles' ? 'abdominal_muscle' : k];
  return Math.min(1, Math.max(0, v ?? .14));
}
