// 雪痕：把雪板每一刻的真实形状压进一张高度图，雪面按这张图凹下去、翻起雪沿。
// 沟有多宽多深、雪堆在哪边，都由雪板的位置和立刃得出；不管什么动作，雪板下面的雪一定被压开，不会穿模。
// 每个动作的雪痕是一圈一圈重复的，先整圈画好一张（far），每帧只重画人身边 3.6 米（near），所以很省电。
const PATCH = 1.8, ROWS = 4;
// 某一时刻雪板对雪的压力（0 到 1）。立刃刚建立就开始上升，弯中最大
const pressOf = (m, q) => m.A ? Math.min(1, Math.abs(shOf(m, q - .06 / (m.turns || 1)))) ** .8 : brakeOf(m, q);
const pressAt = (m, q, ew = {}) => m.board ? rideAt(m, q).press : (1 - .75 * (ew.pivot || 0) * upper(q)) * pressOf(m, q) * (m.hop ? 1 - airOf({ hop: m.hop }, q) : 1);
// 接触表：一圈里每一刻两只雪板的位置、朝向、弯曲和压力。换成动作捕捉的数据时，只要能填这张表
const contacts = {};
function contactOf(level, err) {
  return contacts[level + '|' + err + (MOVES[level].board && GOOFY ? 'g' : '')] ??= (() => {
    const m = MOVES[level], T = 2 * Math.PI, L = pathAt(m, T).z - pathAt(m, 0).z, N = m.fine || Math.round(Math.min(224, Math.max(112, L / .12))), boot = !!m.rear, touch = !!m.touch, poles = m.hands === 'drag' || !!m.deep || touch, H = ROWS * 2 + (poles || boot ? 2 : 0), d = new Float32Array(N * H * 4), ew = err ? { [err]: 1 } : {}, at = [], tips = [[], []];
    for (let i = 0; i < N; i++) {
      const q = i / N * T, z = pathAt(m, q).z, st = poles ? solve(level, q, ew, 0) : null, legs = st ? st.legs : solve(level, q, ew, 0, 4), P = pressAt(m, q, ew), put = (r, x, y, z, w) => d.set([x, y, z, w], (r * N + i) * 4);
      legs.forEach((g, k) => {
        const o = k * ROWS, sw = ss(.03, .2, g.slip), pr = P * (m.A ? mix(mix(.45, 1, ss(-.4, .4, g.out)), .85, m.wedge ? 0 : sw) : 1) * (1 - g.air), loose = m.bump ? 1.25 : 1, dp = m.deep ? Math.max(0, m.deep - g.base.y) : 0;
        put(o, g.base.x, g.base.y, g.base.z + z, pr); put(o + 1, g.up.x, g.up.y, g.up.z, g.flexF); put(o + 2, g.zl.x, g.zl.y, g.zl.z, g.flexB);
        if (m.deep) put(o + 3, dp * (.06 + .2 * pr), dp * .05, g.twist || 0, 0); else put(o + 3, loose * (.004 + pr * mix(.026, .05, sw)), .003 + pr * mix(.02, 0, sw), g.twist || 0, 0); // 雪沿：板底推着雪的那一侧高，板刃那一侧低；粉雪被推开得多
        if (touch) { const c = 1 - ss(.044, .072, g.tip.y); put(ROWS * 2 + k, g.tip.x, mix(.012, -.016, c), g.tip.z + z, 0); tips[k].push(V(g.tip.x, c, g.tip.z + z)); } // 大立刃：手离雪面够近才划出痕，慢慢变深，再慢慢变浅
        else if (poles) { put(ROWS * 2 + k, g.tip.x, g.tip.y, g.tip.z + z, 0); tips[k].push(V(g.tip.x, g.tip.y, g.tip.z + z)); }
        else if (boot) { const f = g.free || 0, sx = GOOFY ? -1 : 1; const on = f > .985 && g.sole.y < -.012, r = g.drag ? .17 : .03; put(ROWS * 2 + k, sx * (g.sole.x + g.fd.x * r), on ? g.sole.y - (g.drag ? .002 : .014) : 9, g.sole.z + g.fd.z * r + z, Math.atan2(sx * g.fd.x, g.fd.z) + (g.drag ? 100 : 0)); } // 单脚滑行：没固定的那只脚踩下去、拖过去，雪上都有印
      }); at.push([legs[0].base.x + legs[1].base.x, z, legs[0].yaw, legs[1].yaw]);
    }
    let v = 0; for (let i = 0; i < N; i++) { const a = at[i], b = at[(i + 1) % N], dz = b[1] - a[1] + (i === N - 1 ? L : 0); v = Math.max(v, Math.hypot((b[0] - a[0]) / 2, dz) + .4 * Math.max(Math.abs(b[2] - a[2]), Math.abs(b[3] - a[3]))); }
    const tex = new THREE.DataTexture(d, N, H, THREE.RGBAFormat, THREE.FloatType); tex.needsUpdate = true;
    return { tex, N, L, poles: poles || boot, boot, touch, at, tips, step: .016 * T / N / v }; // step：相邻两次压雪隔多少相位，板最多挪 1.6 厘米
  })();
}
// 雪包地形，和 pose.js 的 bumpAt 是同一条公式
const f1 = v => v.toFixed(5), [BH, BL, BX] = MOVES[11].bump, BUMP_GL = `
float laneE(vec2 p){float k=floor(p.x/${f1(BX)}),e=0.;for(int i=0;i<2;i++){float d=(p.x-k*${f1(BX)}-${f1(LANE.a)}*sin(${f1(2 * Math.PI / LANE.w)}*p.y+k*1.5707963))/${f1(LANE.s)};e+=exp(-d*d*1.6);k+=1.;}return min(e,1.);} // 有多靠近被滑出来的沟
float bumpH(vec2 p){float c=cos(${f1(2 * Math.PI / BL)}*p.y)*cos(${f1(Math.PI / BX)}*p.x),k=floor(p.x/${f1(BX)}),e=0.;for(int i=0;i<2;i++){float d=(p.x-k*${f1(BX)}-${f1(LANE.a)}*sin(${f1(2 * Math.PI / LANE.w)}*p.y+k*1.5707963))/${f1(LANE.s)};e+=exp(-d*d);k+=1.;}
float u=clamp((abs(p.x)-7.)/3.5,0.,1.),t=max(0.,c);return (${f1(BH)}*c+(1.-e)*(${f1(LANE.r)}+${f1(LANE.top)}*t*t))*(1.-u*u*u*(u*(6.*u-15.)+10.));}\n`;
const SKI_GL = `
uniform float brd; // 1 是单板：板腰 25 厘米，两头一样圆
float skiW(float z){if(brd>.5){float a=abs(z),q=min(1.,a/.6),t=clamp((a-.6)/.18,0.,1.);return (.125+.019*q*q)*(a>.78?.02:pow(max(.02,1.-pow(t,2.2)),.5));}float k=min(1.,z>.02?(z-.02)/.72:(.02-z)/.78),t=clamp((z-.795)/.085,0.,1.),e=clamp((-.77-z)/.03,0.,1.);return (.042+(z>.02?.0225:.013)*k*k-.004*smoothstep(.74,.82,z))*pow(max(.02,1.-pow(t,2.4)),.4545)*max(.3,1.-.7*e*e*e);}
float skiY(float z,float f,float b){if(brd>.5){float a=abs(z),k=a/.6,u=max(0.,a-.57)/.21;return (z>0.?f:b)*(k>1.?1.+1.6*(k-1.):k*k)+.058*u*u;}float k=(z-.02)/(z>.02?.72:.78),up=max(0.,z-.68)/.2,dn=max(0.,-.7-z)/.1;return (z>.02?f:b)*(k>1.?1.+.8*(k-1.):k*k)+.04*pow(up,2.2)+.011*dn*dn;}\n`;
// 雪面材质里读高度图的部分。hfAt 的四个数：高度、被压开的程度、压力、雪沿的高度
const LOW = '3.', HF_GL = `
uniform highp sampler2D tFar,tNear;uniform vec4 farR,nearR;uniform vec4 now;uniform vec2 farPx;uniform float gild;
vec4 hfOf(vec4 c){float w=smoothstep(0.,-.005,c.r);return vec4(min(c.r,0.)+c.a*(1.-w),w,-c.g,c.a*(1.-w));}
vec4 hfNear(vec2 p){return hfOf(texture2D(tNear,(p-nearR.xy)/nearR.z*.5+.5));}
float hfLow(vec2 p){return hfOf(textureLod(tNear,(p-nearR.xy)/nearR.z*.5+.5,${LOW})).x;} // 给网格用：先抹平到网格那么粗，边缘才不会有锯齿
float hfFlat(vec2 p){return hfOf(textureLod(tFar,vec2((p.x-farR.x)*farR.y,(p.y+now.x)*farR.z),2.)).x;}
vec4 hfFar(vec2 p,vec2 gx,vec2 gy){return hfOf(textureGrad(tFar,vec2((p.x-farR.x)*farR.y,(p.y+now.x)*farR.z),gx,gy));}
float seen(vec2 p){vec2 u=vec2((p.x-farR.x)*farR.y,fract((p.y+now.x)*farR.z))*farPx-.5;ivec2 i=ivec2(floor(u)),n=ivec2(farPx);float d=9.;for(int a=0;a<4;a++){ivec2 k=i+ivec2(a&1,a>>1);k.y=(k.y+n.y)%n.y;k.x=clamp(k.x,0,n.x-1);d=min(d,texelFetch(tFar,k,0).b);}
return smoothstep(0.,.02,now.y-6.2831853*(p.y+now.x)*farR.z-d)*(1.-smoothstep(28.,42.,-p.y));}\n`;
// 老浏览器只有 WebGL1，读不了高度图：雪面照常画，只是没有雪痕
const HF_FLAT = `
uniform vec4 farR,nearR;uniform vec4 now;uniform vec2 farPx;uniform float gild;
vec4 hfNear(vec2 p){return vec4(0.);}float hfLow(vec2 p){return 0.;}float hfFlat(vec2 p){return 0.;}vec4 hfFar(vec2 p,vec2 gx,vec2 gy){return vec4(0.);}float seen(vec2 p){return 0.;}\n`;
// 雪板此刻压着的地方，雪面不能高过板底：网格比雪板粗，不压一下，雪沿会从板面冒出来
const UNDER_GL = `
uniform vec4 skiP[8];
float under(float h,vec2 p,int i){vec4 a=skiP[i*4],u=skiP[i*4+1],z=skiP[i*4+2],x=skiP[i*4+3];vec2 d=p-a.xz,n=normalize(x.xz),f=normalize(z.xz);float s=dot(d,f)/length(z.xz);if(s<-.86||s>.93)return h;
float y=skiY(s,u.w,z.w);d-=u.xz*y;s=clamp(dot(d,f)/length(z.xz),-.8,.88);float t=dot(d,n)/length(x.xz),w=skiW(s),e=max(abs(t)-w,0.),b=a.y+x.y*clamp(t,-w,w)+z.y*s+u.y*(y+x.w*s*clamp(t,-w,w))-.009;return min(h,b+max(e-.018,0.)*3.);}\n`;
function makeSnow(R3, light) {
  const ok = R3.capabilities.isWebGL2 && (R3.extensions.has('EXT_color_buffer_float') || R3.extensions.has('EXT_color_buffer_half_float'));
  const rt = (w, h, wrap) => new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, wrapT: wrap ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping });
  const FW = light ? 640 : 1024, FH = 2048, NS = light ? 768 : 1024, far = ok ? [0, 1].map(() => ({ rt: rt(FW, FH, true), key: '', used: 0 })) : [], near = ok ? [0, 1].map(() => rt(NS, NS, false)) : [];
  const U = { tFar: { value: null }, tNear: { value: null }, farR: { value: new THREE.Vector4() }, nearR: { value: new THREE.Vector4() }, now: { value: new THREE.Vector4() }, farPx: { value: new THREE.Vector2(FW, FH) }, gild: { value: 0 }, brd: { value: 0 }, skiP: { value: Array.from({ length: 8 }, () => new THREE.Vector4(0, 9, 0, 0)) } };
  // 压雪：一块雪板形状的薄片，在过去每一刻的位置各画一次，每个点只留最低的高度
  const u = { t0: { value: null }, t1: { value: null }, t2: { value: null }, w: { value: new THREE.Vector2() }, N: { value: 1 }, L: { value: 1 }, q: { value: 0 }, step: { value: 0 }, box: { value: new THREE.Vector4() }, z0: { value: 0 }, bumps: { value: 0 }, deep: { value: 0 }, boot: { value: 0 }, brd: U.brd };
  const TAB = `uniform highp sampler2D t0,t1,t2;uniform vec2 w;uniform float N,L,q,step_,z0,bumps,deep,boot;uniform vec4 box;attribute vec2 inst;
vec4 one(int c,int r){vec4 a=texelFetch(t0,ivec2(c,r),0);if(w.x>0.)a+=w.x*(texelFetch(t1,ivec2(c,r),0)-texelFetch(t0,ivec2(c,r),0));if(w.y>0.)a+=w.y*(texelFetch(t2,ivec2(c,r),0)-texelFetch(t0,ivec2(c,r),0));return a;}
vec4 tab(int r,float f,bool pos){int n=int(N),i=int(floor(f)),j=i+1;vec4 a=one(i,r),b=one(j==n?0:j,r);if(pos&&j==n)b.z+=L;return mix(a,b,f-floor(f));}\n`;
  const blend = { depthTest: false, depthWrite: false, side: THREE.DoubleSide, transparent: true, blending: THREE.CustomBlending, blendEquation: THREE.MinEquation, blendEquationAlpha: THREE.MaxEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor };
  const uni = { ...u, step_: u.step }; delete uni.step;
  // 粉雪：板头刚切开的雪壁很陡，往后慢慢塌成斜坡（v.x）
  const mat = pole => new THREE.ShaderMaterial({ ...blend, uniforms: uni, vertexShader: TAB + BUMP_GL + SKI_GL + `varying vec4 e;varying vec2 h,rim;varying vec2 v;varying float toe;
float over(vec3 p){return p.y-deep-(bumps>.5?bumpH(vec2(p.x,p.z)):0.);}
void main(){float Q=q-inst.x*step_,k=floor(Q/6.2831853),f=clamp((Q/6.2831853-k)*N,0.,N-.001);int r=int(inst.y);vec3 dz=vec3(0.,0.,k*L);
${pole ? `vec4 a=tab(${ROWS * 2}+r,f,true);vec3 p=a.xyz+dz;h=vec2(over(p)+(deep>0.?.03:0.));vec2 o=position.xy*(deep>0.?.2:.05);if(boot>.5){float tip=step(50.,a.w),g=a.w-100.*tip;o=position.xy*vec2(.1,.22);float s=sin(g),c=cos(g);toe=tip;p.xz+=vec2(o.x*c+o.y*s,-o.x*s+o.y*c);}else{if(boot<-.5)o=position.xy*.1;p.xz+=o;}e=vec4(o.x,0.,boot>.5?.6:.3,0.);rim=vec2(.012);v=o;`
    : `int o=r*${ROWS};vec4 a=tab(o,f,true),b=tab(o+1,f,false),c=tab(o+2,f,false),d=tab(o+3,f,false);vec3 y=normalize(b.xyz),x=normalize(cross(y,c.xyz)),z=cross(x,y);
float s=position.x,wd=skiW(s),sd=sign(position.y);vec3 m=a.xyz+dz+z*s+y*skiY(s,b.w,c.w),P=m+x*wd+y*d.z*s*wd,M=m-x*wd-y*d.z*s*wd;h=vec2(over(M),over(P));vec3 p=m+x*wd*sd;float ap=abs(position.y)>1.5?.12+deep*1.25:0.;p.xz+=normalize(x.xz)*sd*ap;
e=vec4(sd*(wd+ap),wd,a.w,0.);rim=d.xy;v=vec2(3.*smoothstep(-.1,.85,s),0.);`}
e.w=Q-6.2831853*p.z/L;gl_Position=vec4((p.x-box.x)*box.y,(p.z-box.z)*box.w,0.,1.);}`,
    fragmentShader: `uniform float deep,boot;varying vec4 e;varying vec2 h,rim;varying vec2 v;varying float toe;void main(){
${pole ? `float c=h.x+(boot>.5?(toe>.5?length(v)*1.1:max(0.,length(max(vec2(abs(v.x)-(.006+.012*smoothstep(-.03,.05,v.y)-.004*smoothstep(-.09,-.04,v.y)),abs(v.y)-.125),0.))-.034)*1.6):boot<-.5?max(0.,length(v)-.016)*.46:deep>0.?max(0.,length(v)-.05)*1.5:length(v)*1.4),amp=(boot<-.5?.006:.011)*smoothstep(0.,-.004,h.x),t=c/.03;`
      : `float s=max(abs(e.x)-e.y,0.),c=mix(h.x,h.y,clamp(e.x/max(e.y,.001)*.5+.5,0.,1.))+s*(deep>0.?1.25+v.x:1.7),hi=smoothstep(-.006,.006,(h.y-h.x)*sign(e.x)),lo=min(h.x,h.y),amp=mix(rim.y,rim.x,hi)*smoothstep(0.,-.01,lo),t=c/(.05+1.6*amp);`}
float berm=amp*smoothstep(0.,.3,t)*(1.-smoothstep(.35,1.,t));${pole ? '' : 'if(s<=0.)berm=min(berm,max(c,0.));'}bool on=c<-.0004||berm>.0004;gl_FragColor=vec4(min(c,0.),c<-.0004?-e.z:0.,on?e.w:9.,berm);}` });
  const grid = (xs, ys) => { const p = [], ix = []; xs.forEach(x => ys.forEach(y => p.push(x, y, 0))); for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < ys.length - 1; j++) { const a = i * ys.length + j; ix.push(a, a + 1, a + ys.length, a + 1, a + ys.length + 1, a + ys.length); } const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); const n = new Float32Array(CAP * 4); for (let i = 0; i < CAP; i++) n.set([i, 0, i, 1], i * 4); g.setAttribute('inst', new THREE.InstancedBufferAttribute(n, 2)); return g; };
  const CAP = 2400, STA = light ? 13 : 18, sta = Array.from({ length: STA }, (_, i) => -.8 + 1.68 * (1 - Math.cos(Math.PI * i / (STA - 1))) / 2), scene = new THREE.Scene(), cam = new THREE.Camera();
  const clear = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, blending: THREE.NoBlending, vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'void main(){gl_FragColor=vec4(0.,0.,9.,0.);}' })); clear.renderOrder = -1;
  const skis = new THREE.Mesh(grid(sta, [-2, -1, 1, 2]), mat(false)), poles = new THREE.Mesh(grid([-1, 0, 1], [-1, 0, 1]), mat(true)); [clear, skis, poles].forEach(o => { o.frustumCulled = false; scene.add(o); }); clear.renderOrder = -1; skis.material.transparent = poles.material.transparent = true; clear.material.transparent = true;
  const stamp = (target, n, T) => { skis.geometry.instanceCount = poles.geometry.instanceCount = Math.min(CAP, n) * 2; poles.visible = T.poles; const old = R3.getRenderTarget(), au = R3.shadowMap.autoUpdate, nu = R3.shadowMap.needsUpdate; R3.shadowMap.autoUpdate = R3.shadowMap.needsUpdate = false; R3.setRenderTarget(target); R3.render(scene, cam); R3.setRenderTarget(old); R3.shadowMap.autoUpdate = au; R3.shadowMap.needsUpdate = nu; };
  let clock = 0;
  return {
    ok, U, GL: ok ? HF_GL : HF_FLAT,
    seat(legs) { legs.forEach((g, i) => { const p = U.skiP.value, a = (k, v, w) => p[i * 4 + k].set(v.x, v.y, v.z, w); a(0, g.base, 0); a(1, g.up, g.flexF); a(2, g.zl, g.flexB); a(3, g.xl, g.twist || 0); }); },
    // 每帧调用：level 动作，ew 错误程度，q 相位，z0 人在坡上的位置，view 左右并排时分别用一张
    update(level, m, ew, q, z0, cx, view) {
      if (!ok || m.show) { U.nearR.value.w = 0; U.farR.value.w = 0; return; }
      U.brd.value = m.board ? 1 : 0; const PI2 = 2 * Math.PI, ks = Object.keys(ew).filter(k => k[0] !== '_' && ew[k] > .004).sort((a, b) => ew[b] - ew[a]).slice(0, 2), T = contactOf(level, ''), E = ks.map(k => contactOf(level, k)), ws = ks.map(k => ew[k]), turn = Math.floor(q / PI2);
      u.t0.value = T.tex; u.t1.value = (E[0] || T).tex; u.t2.value = (E[1] || T).tex; u.w.value.set(ws[0] || 0, ws[1] || 0); u.N.value = T.N; u.L.value = T.L; u.bumps.value = m.bump ? 1 : 0; u.deep.value = m.deep || 0; u.boot.value = T.boot ? 1 : T.touch ? -1 : 0;
      const step = Math.min(T.step, ...E.map(e => e.step));
      // 整圈的雪痕：动作或错误变了才重画
      const key = level + (m.board && GOOFY ? 'g' : '') + ks.map((k, i) => k + ws[i].toFixed(2)).join(), blend = ws.some(w => w < .995); let f = far.find(f => f.key === key); if (!f) f = far.reduce((a, b) => a.used < b.used ? a : b);
      if (!f.key || f.key !== key) {
        let a = 9, b = -9; [T, ...E].forEach(t => t.at.forEach(p => { a = Math.min(a, p[0] / 2); b = Math.max(b, p[0] / 2); })); a -= 1.6; b += 1.6; f.key = key; f.x = [a, b]; const pad = PI2 * 1.1 / T.L + .8;
        const s = Math.max(step * (blend ? 2 : 1), (PI2 + 2 * pad) / CAP); u.step.value = s; u.q.value = PI2 + pad; u.box.value.set((a + b) / 2, 2 / (b - a), T.L / 2, 2 / T.L); stamp(f.rt, Math.ceil((PI2 + 2 * pad) / s), T);
      } f.used = ++clock;
      U.tFar.value = f.rt.texture; U.farR.value.set(f.x[0], 1 / (f.x[1] - f.x[0]), 1 / T.L, 1); U.now.value.set(z0 - turn * T.L, q - turn * PI2, z0 % LANE.w, 0);
      // 人身边：从现在往回画，直到雪板离开这一块
      const px = 2 * PATCH / NS, c = [Math.round(cx / px) * px, Math.round(z0 / px) * px]; let n = 0, i = Math.floor((q / PI2 - turn) * T.N), k = turn; const dq = PI2 / T.N; for (; n < 3 * T.N; n++) { const p = T.at[i]; if (Math.max(Math.abs(p[0] / 2 - cx), Math.abs(p[1] + k * T.L - z0)) > PATCH + (T.touch ? 1.8 : 1.1)) break; if (--i < 0) { i = T.N - 1; k--; } }
      const back = (n + 1) * dq, s = Math.max(step, back / CAP), q0 = q - turn * PI2, top = Math.floor(q0 / s) * s; u.step.value = s; u.box.value.set(c[0], 1 / PATCH, c[1] - turn * T.L, 1 / PATCH); u.q.value = top; stamp(near[view], Math.ceil(back / s) + 1, T);
      U.tNear.value = near[view].texture; U.nearR.value.set(c[0], c[1] - z0, PATCH, 1);
    }
  };
}
