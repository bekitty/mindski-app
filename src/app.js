{
THREE.ColorManagement.legacyMode = false; THREE.ColorManagement.enabled = true;
const $ = id => document.getElementById(id), PI = Math.PI, still = matchMedia('(prefers-reduced-motion: reduce)');
const S = { lv: 3, ch: 0, phase: PI * .5, play: !still.matches, speed: .5, err: 0, mode: 'both', fi: 0, ew: {}, layers: { skin: 1, mus: 0, bone: 0, force: 0 }, view: '', goal: null, deep: 0, loop: null, pv: 0, drag: false, pg: 0, peel: 0, grow: 1, seg: null, tour: null };
const SLOPE = [7, 9, 13, 15, 22, 5, 11, 14, 15, 18, 33, 21, 23].map(rad); MOVES.forEach((m, i) => { if (m.slope) SLOPE[i] = rad(m.slope); }); // 练习自带坡度

/* ---------- 渲染器与光 ---------- */
const upright = window.UPRIGHT, phone = window.PHONE; // 手机还是电脑布局，条件写在 index.html 开头
const gl = $('gl'), R3 = new THREE.WebGLRenderer({ canvas: gl, antialias: true });
 R3.shadowMap.enabled = true; R3.shadowMap.type = THREE.PCFSoftShadowMap;
R3.outputEncoding = THREE.sRGBEncoding; R3.toneMapping = THREE.ACESFilmicToneMapping;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, .1, 900), hill = new THREE.Group(), C = c => new THREE.Color(c); scene.add(hill);
const raw = c => { const k = C(c).convertLinearToSRGB(); return V(k.r, k.g, k.b); }; // 不经色调映射、直接上屏的颜色
// 两种氛围：外形用傍晚的暖阳，透视身体时天色转入深蓝
const MOOD = {
  top: ['#2a5796', '#050b18'], mid: ['#7ea3cd', '#0c1b36'], hor: ['#f0d9c8', '#22406b'], glow: ['#ffd3a1', '#2f5f9a'],
  snow: ['#a9c0e6', '#263753'], sky: ['#86aef0', '#8fa9cf'], ground: ['#7f9ed0', '#3a4c69'], sun: ['#ffc78f', '#ffe9d2'], rim: ['#ffe2c4', '#8fc0ff'], haze: ['#c5d0e2', '#16294b']
};
const M0 = {}, M1 = {}, now = {}; for (const k in MOOD) { const f = /top|mid|hor|glow|haze/.test(k) ? raw : c => { const q = C(c); return V(q.r, q.g, q.b); }; M0[k] = f(MOOD[k][0]); M1[k] = f(MOOD[k][1]); now[k] = V(); }
const setC = (c, v) => c.setRGB(v.x, v.y, v.z, THREE.LinearSRGBColorSpace);
scene.fog = new THREE.Fog('#fff', 30, 170);
const hemi = new THREE.HemisphereLight('#fff', '#fff', 1), sun = new THREE.DirectionalLight('#fff', 1), rim = new THREE.DirectionalLight('#fff', 1); scene.add(hemi, sun, sun.target, rim, rim.target);
const key = new THREE.DirectionalLight('#fff1e2', 0); scene.add(key, key.target);
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0005; sun.shadow.normalBias = .014; sun.shadow.radius = 5;
Object.assign(sun.shadow.camera, { left: -3.2, right: 3.2, top: 3.2, bottom: -3.2, near: 1, far: 18 });
const SUN = V(-.72, .5, .5).normalize();
const lit = [], std = o => { const m = new THREE.MeshStandardMaterial({ roughness: .75, ...o }); lit.push([m, m.envMapIntensity]); return m; };
const rnd = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(11);
const NOISE = `float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}\n`;

/* ---------- 天空与远山 ---------- */
const skyU = { top: { value: now.top }, mid: { value: now.mid }, hor: { value: now.hor }, glow: { value: now.glow }, sd: { value: SUN }, dk: { value: 0 } };
const dome = new THREE.Mesh(new THREE.SphereGeometry(700, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: skyU, vertexShader: 'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: NOISE + `varying vec3 d;uniform vec3 top,mid,hor,glow,sd;uniform float dk;void main(){vec3 n=normalize(d);float y=max(n.y,0.);vec3 c=mix(hor,mid,smoothstep(0.,.2,y));c=mix(c,top,smoothstep(.12,.75,y));
  float s=max(dot(n,normalize(vec3(sd.x,.12,sd.z))),0.);c=mix(c,glow,pow(s,6.)*.7*(1.-smoothstep(.0,.5,y)));
  float cl=vn(n.xz/(abs(n.y)+.22)*vec2(1.6,4.))*.6+vn(n.xz/(abs(n.y)+.22)*vec2(4.,11.)+7.)*.4;c=mix(c,mix(hor,vec3(1.),.35),smoothstep(.56,.9,cl)*.35*(1.-dk)*smoothstep(.02,.12,y)*(1.-smoothstep(.2,.5,y)));
  vec2 q=vec2(atan(n.x,n.z)*160.,n.y*220.);c+=dk*step(.9975,h1(floor(q)))*smoothstep(.5,.0,length(fract(q)-.5))*smoothstep(.06,.4,y)*.8;gl_FragColor=vec4(c+(h1(gl_FragCoord.xy)-.5)/200.,1.);}` })); dome.renderOrder = 50; /* 最后画：只填没被雪坡和山挡住的地方 */ scene.add(dome);
const hazeU = { value: now.haze };
{
  const A = 420, Rn = 54, p = [], ix = [], per = 6.28318;
  const n2 = (x, y, w) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, h = (a, b) => { const s = Math.sin((((a % w) + w) % w) * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); }, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return mix(mix(h(i, j), h(i + 1, j), u), mix(h(i, j + 1), h(i + 1, j + 1), u), v); };
  for (let i = 0; i <= A; i++) for (let j = 0; j <= Rn; j++) {
    const t = i / A, r = 210 + j / Rn * 330, a = t * per; let h = 0, am = 1, fr = 14; for (let o = 0; o < 6; o++) { const v = 1 - Math.abs(2 * n2(t * fr, j / Rn * fr * .32 + o * 7, fr) - 1); h += v * v * am; am *= .48; fr *= 2; }
    const e = Math.sin(PI * Math.min(1, j / Rn * 1.25)) ** .7; p.push(Math.sin(a) * r, -62 + e * (h * 92 - 22), Math.cos(a) * r);
  }
  for (let i = 0; i < A; i++) for (let j = 0; j < Rn; j++) { const a = i * (Rn + 1) + j, b = a + Rn + 1; ix.push(a, b, a + 1, a + 1, b, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); if (g.attributes.normal.getY(200) < 0) { ix.reverse(); g.setIndex(ix); g.computeVertexNormals(); }
  { const N = g.attributes.normal, o = A * (Rn + 1); for (let j = 0; j <= Rn; j++) { const v = V(N.getX(j) + N.getX(o + j), N.getY(j) + N.getY(o + j), N.getZ(j) + N.getZ(o + j)).normalize(); N.setXYZ(j, v.x, v.y, v.z); N.setXYZ(o + j, v.x, v.y, v.z); } } // 首尾接缝
  const m = std({ color: '#fff', roughness: 1, fog: false }); m.onBeforeCompile = s => { s.uniforms.haze = hazeU; s.vertexShader = 'varying vec3 wn;varying vec3 wp;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nwn=normal;wp=position;'); s.fragmentShader = 'uniform vec3 haze;varying vec3 wn;varying vec3 wp;\n' + NOISE + s.fragmentShader.replace('#include <color_fragment>', 'float st=normalize(wn).y+(vn(wp.xz*.12)+vn(wp.xy*.9)-1.)*.1;diffuseColor.rgb=mix(vec3(.13,.16,.22),vec3(.86,.9,.97),smoothstep(.36,.66,st));').replace('#include <dithering_fragment>', 'gl_FragColor.rgb=mix(gl_FragColor.rgb,haze,clamp(.34+(length(wp.xz)-210.)/900.+smoothstep(20.,-40.,wp.y)*.55,0.,1.));'); };
  // 分成 20 段，镜头外的不画
  const all = g.index.array, per2 = all.length / 20; for (let k = 0; k < 20; k++) { const q = new THREE.BufferGeometry(), src = all.slice(k * per2, (k + 1) * per2), map = new Map(), P = [], N = [], I = []; src.forEach(v => { if (!map.has(v)) { map.set(v, map.size); P.push(g.attributes.position.getX(v), g.attributes.position.getY(v), g.attributes.position.getZ(v)); N.push(g.attributes.normal.getX(v), g.attributes.normal.getY(v), g.attributes.normal.getZ(v)); } I.push(map.get(v)); }); q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); q.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); q.setIndex(I); scene.add(new THREE.Mesh(q, m)); }
}
const pm = new THREE.PMREMGenerator(R3), envs = [0, 1].map(k => { for (const c in now) now[c].copy(k ? M1[c] : M0[c]); const s = new THREE.Scene(), d = dome.clone(); s.add(d); const g = new THREE.Mesh(new THREE.CircleGeometry(600, 24).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ color: k ? '#1b2f52' : '#b4c6e2', toneMapped: false })); g.position.y = -8; s.add(g); return pm.fromScene(s, 0, .1, 1000).texture; });

/* ---------- 雪坡：60 米一段循环，中间压雪道，两侧是野雪和树林 ---------- */
const TILE = 96, tiles = [-1, 0, 1].map(k => { const g = new THREE.Group(); g.userData = { k, off: { value: 0 } }; hill.add(g); return g; });
const veil = []; // 肌肉渐隐渐出时，先只记深度的一份：透过去只看到骨骼，看不到里层的肌肉
const upV = { value: V(0, 1, 0) }, tanV = { value: V(1, 0, 0) }, fwdV = { value: V(0, 0, 1) }, time = { value: 0 };
const eyeAt = { value: V(0, 2, 9) }, seeAt = { value: V() }; // 镜头和人物的位置，给树用
const TREE_V = `vec3 tb=(modelMatrix*vec4(instanceMatrix[3].xyz,1.)).xyz;vec2 td=seeAt.xz-eyeAt.xz,tr=tb.xz-eyeAt.xz;float tl=max(length(td),.01),ta=dot(tr,td)/tl,tw=length(tr-td/tl*ta);
vKeep=1.-max((1.-smoothstep(tl-4.,tl+1.,ta))*(1.-smoothstep(tl*.3+3.,tl*.3+6.,tw)),1.-smoothstep(5.,9.,length(tr)));`;
const BEND = 'float dr=max(abs(hz)-26.,0.);mvPosition.xyz-=upV*dr*dr*.0042;gl_Position=projectionMatrix*mvPosition;';
const snow = makeSnow(R3, phone.matches); let patch, lane = null, snowMat; // 雪痕，见 snow.js
const land = { value: new THREE.Vector2() }, cut = { value: new THREE.Vector4() }; // 地形种类（雪包，粉雪有多深）；粉雪里跟着雪道走的细网格：摆幅、频率、相位、半宽
const wave = (x, z) => { const w = 2 * PI / TILE; return Math.sin(z * w * 3 + x * .31) * .5 + Math.sin(z * w * 7 - x * .53 + 1) * .3 + Math.sin(z * w * 13 + x * .9 + 2) * .2; };
const ground = (x, z) => { const a = Math.abs(x), t = Math.max(0, Math.min(1, (a - 9) / 7)); return t * t * (3 - 2 * t) * (.5 + .55 * wave(x, z)) + Math.max(0, a - 16) * .05; };
{
  const xs = []; for (let i = -42; i <= 42; i++) { const u = i / 42; xs.push(Math.sign(u) * (Math.abs(u) * 14 + Math.abs(u) ** 4 * 120)); }
  const NZ = 96, p = [], ix = []; for (let j = 0; j <= NZ; j++) for (const x of xs) { const z = (j / NZ - .5) * TILE; p.push(x, ground(x, z), z); }
  const W = xs.length; for (let j = 0; j < NZ; j++) for (let i = 0; i < W - 1; i++) { const a = j * W + i; ix.push(a, a + W, a + 1, a + 1, a + W, a + W + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals();
  tiles.flat = g;
  // 雪坡和人身边那一小块用同一种雪面；小块的网格更细，沟和雪沿真的高低起伏
  snowMat = (off, near, deep) => {
    const m = std({ color: '#fff', roughness: .82, envMapIntensity: .25 }); m.customProgramCacheKey = () => deep ? 'snow-deep' : near ? 'snow-near' : 'snow';
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, { upV, tanV, fwdV, off, land, cut }, snow.U); const top = 'uniform vec2 land;varying vec3 sp;varying vec2 hp;\n';
      s.vertexShader = 'uniform vec3 upV;uniform float off;uniform vec4 cut;\n' + top + BUMP_GL + (near ? snow.GL + SKI_GL + UNDER_GL : '') + (deep ? s.vertexShader.replace('#include <begin_vertex>', `
        hp=vec2(cut.x*sin(cut.z+position.z*cut.y)+position.x*cut.w,position.z);vec2 pp=abs(hp-nearR.xy)/nearR.z;float far=smoothstep(.9,1.,max(pp.x,pp.y)),e=abs(position.x),end=smoothstep(1.4,1.1,hp.y),hy=0.;
        if(far<1.)hy+=hfLow(hp)*(1.-far);if(far>0.&&farR.w>.5)hy+=hfFlat(hp)*seen(hp)*far;hy*=(1.-smoothstep(.86,.98,e))*end;hy=under(under(hy+land.y,hp,0),hp,1)-land.y-(e>.999||position.z>1.44?.05:0.);
        vec3 transformed=vec3(hp.x,hy,hp.y);sp=vec3(hp.x,0.,mod(hp.y-off+48.,96.)-48.);float hz=hp.y;`).replace('#include <project_vertex>', '#include <project_vertex>\n' + BEND) : near ? s.vertexShader.replace('#include <begin_vertex>', `
        hp=position.xz+nearR.xy;float ed=max(abs(position.x),abs(position.z))/nearR.z,b0=land.x>.5?bumpH(vec2(hp.x,hp.y+now.z)):0.;float hy=b0+hfLow(hp)*(1.-smoothstep(.86,.98,ed))-(ed>.999?.05:0.);hy=under(under(hy,hp,0),hp,1);vec3 transformed=vec3(hp.x,hy,hp.y);sp=vec3(hp.x,b0,mod(hp.y-off+48.,96.)-48.);`)
        : s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nsp=position;float hz=position.z+off;hp=vec2(position.x,hz);' + BEND));
      s.fragmentShader = 'uniform vec3 tanV,fwdV,upV;uniform float off;uniform vec4 cut;\n' + top + NOISE + BUMP_GL + snow.GL + s.fragmentShader.replace('#include <normal_fragment_maps>', `
        float dist=length(vViewPosition),gm=(1.-smoothstep(8.2,9.4,abs(sp.x)+(vn(sp.xz*1.7)-.5)*.8))*(1.-min(1.,land.x+land.y*9.))*(1.-hf.y)*(1.-smoothstep(.002,.012,hf.w));
        float fw=clamp(1.-fwidth(sp.x*11.)*1.4,0.,1.);float cx=cos(sp.x*69.1)*gm*fw;
        if(land.x>.5&&abs(hp.x)<10.5){vec2 bp=vec2(hp.x,hp.y+now.z);float b0=bumpH(bp),bx=(bumpH(bp+vec2(.03,0.))-b0)/.03,bz=(bumpH(bp+vec2(0.,.03))-b0)/.03;float chop=(1.-laneE(bp))*(1.-hf.y)/(1.+dist*.08);vec2 c1=sp.xz;float n0=vn(c1*3.3)+.5*vn(c1*8.),n1=vn((c1+vec2(.05,0.))*3.3)+.5*vn((c1+vec2(.05,0.))*8.),n2=vn((c1+vec2(0.,.05))*3.3)+.5*vn((c1+vec2(0.,.05))*8.);normal=normalize(upV-tanV*(bx+(n1-n0)*1.3*chop)-fwdV*(bz+(n2-n0)*1.3*chop));}
        vec2 q=sp.xz;float e=.02,na=vn(q*9.),nx=vn((q+vec2(e,0.))*9.)-na,nz=vn((q+vec2(0.,e))*9.)-na;float mb=vn(q*1.1),mx=vn((q+vec2(.1,0.))*1.1)-mb,mz=vn((q+vec2(0.,.1))*1.1)-mb;
        float nf=(1.-.6*hf.y)/(1.+dist*.12),lump=smoothstep(.004,.02,hf.w)*(land.y>0.?.3:1.6)/(1.+dist*.2);float ca=vn(q*60.),cxn=vn((q+vec2(.006,0.))*60.)-ca,czn=vn((q+vec2(0.,.006))*60.)-ca;
        normal=normalize(normal-tanV*(cx*.14+nx*.9*nf+mx*.9+hg.x+cxn*lump)-fwdV*(nz*.9*nf+mz*.9+hg.y+czn*lump));`)
        .replace('#include <color_fragment>', `#include <color_fragment>
        vec4 hf=vec4(0.);vec2 hg=vec2(0.);
        {vec2 pp=(hp-nearR.xy)/nearR.z;float in_=max(abs(pp.x),abs(pp.y));
        ${near ? '' : 'if(land.y<=0.&&nearR.w>.5&&in_<.975)discard;'}
        vec2 uv=vec2((hp.x-farR.x)*farR.y,(hp.y+now.x)*farR.z),gx=dFdx(uv),gy=dFdy(uv);float far=${near ? 'smoothstep(.9,1.,in_)' : '1.'};
        if(farR.w>.5&&far>0.&&uv.x>0.&&uv.x<1.&&hp.y<3.5&&hp.y>-43.){float k=seen(hp);if(k>0.){vec2 e=max(vec2(1./(farR.y*farPx.x),1./(farR.z*farPx.y)),vec2(length(vec2(gx.x,gy.x))/farR.y,length(vec2(gx.y,gy.y))/farR.z)*.7);
          hf=hfFar(hp,gx,gy)*k*far;hg=vec2(hfFar(hp+vec2(e.x,0.),gx,gy).x-hfFar(hp-vec2(e.x,0.),gx,gy).x,hfFar(hp+vec2(0.,e.y),gx,gy).x-hfFar(hp-vec2(0.,e.y),gx,gy).x)/(2.*e)*k*far;}}
        ${near ? `if(far<1.){float e=land.y>0.?.024:.008;hf+=hfNear(hp)*(1.-far);hg+=vec2(hfNear(hp+vec2(e,0.)).x-hfNear(hp-vec2(e,0.)).x,hfNear(hp+vec2(0.,e)).x-hfNear(hp-vec2(0.,e)).x)/(2.*e)*(1.-far);}` : ''}
        hg=clamp(hg,-1.6,1.6);}
        if(land.y>0.){${near ? '' : 'float hz=sp.z+off;if(hz<1.42&&hz>-44.&&abs(sp.x-cut.x*sin(cut.z+hz*cut.y))<cut.w*.965)discard;'}diffuseColor.rgb*=mix(vec3(1.),vec3(.7,.79,.93),smoothstep(0.,-.3,hf.x));} // 粉雪：跟着雪道的细网格补上这一块；沟越深越暗
        if(land.x>.5){float w=smoothstep(10.,7.,abs(sp.x)),hb=bumpH(vec2(hp.x,hp.y+now.z)),le=laneE(vec2(hp.x,hp.y+now.z))*w,d=smoothstep(.12,-.24,hb)*w,sc=vn(vec2(sp.x*26.+sp.z*3.,sp.z*1.3))-.5;diffuseColor.rgb*=mix(vec3(1.05),vec3(.62,.72,.88),clamp(d*.6+le*(.55+.7*sc),0.,1.))*(1.+(vn(sp.xz*vec2(5.,2.))-.5)*.12*w);} // 雪包之间的沟被刮得又硬又亮
        {float tn=hf.z;vec3 g=mix(vec3(.74,.81,.93),vec3(.44,.56,.81),clamp(tn,0.,1.));g=mix(g,vec3(2.6,1.35,.25),gild*clamp(tn*1.5,0.,1.));diffuseColor.rgb*=mix(vec3(1.),g,hf.y*(1.-.3*land.x))*(1.+.12*smoothstep(.002,.02,hf.w));}`)
        .replace('#include <dithering_fragment>', `
        vec2 g1=sp.xz*95.;vec2 gi=floor(g1);float r=h1(gi);float tw=fract(r*37.+dot(normalize(vViewPosition),vec3(17.,23.,11.)));
        float sk=step(.985,r)*smoothstep(.75,1.,tw)*smoothstep(.45,.05,length(fract(g1)-.5))*clamp(1.-dist/14.,0.,1.);gl_FragColor.rgb+=sk*.75;`);
    }; return m;
  };
  tiles.forEach(t => { const m = t.userData.snow = snowMat(t.userData.off, false), o = new THREE.Mesh(g, m); o.receiveShadow = true; o.frustumCulled = false; o.renderOrder = 3; t.add(o); t.userData.top = o; });
  const n = phone.matches ? 116 : 180, pg = new THREE.PlaneGeometry(2 * PATCH, 2 * PATCH, n, n).rotateX(-PI / 2); patch = new THREE.Mesh(pg, snowMat(tiles[1].userData.off, true)); patch.receiveShadow = true; patch.frustumCulled = false; patch.renderOrder = 2; hill.add(patch);
}
let bumpy = null; // 雪包网格细得多，第一次用到时才生成
function terrain(m) {
  land.value.set(m.bump ? 1 : 0, m.deep || 0); if (m.deep) { cut.value.set(m.A, 2 * PI / m.wave, S.phase, 1.25); if (!lane) deepLane(); lane.position.y = m.deep; } if (lane) lane.visible = !!m.deep; patch.visible = snow.ok && !m.deep;
  if (m.bump && !bumpy) {
    const xs = []; for (let i = -60; i <= 60; i++) { const u = i / 60; xs.push(Math.sign(u) * (Math.abs(u) * 12 + Math.abs(u) ** 6 * 122)); }
    const NZ = 448, W = xs.length, p = new Float32Array((NZ + 1) * W * 3), ix = []; let n = 0; for (let j = 0; j <= NZ; j++) for (const x of xs) { const z = (j / NZ - .5) * TILE; p[n++] = x; p[n++] = ground(x, z) + bumpAt(m, x, z + TILE / 2) * (1 - ss(7, 10.5, Math.abs(x))); p[n++] = z; }
    for (let j = 0; j < NZ; j++) for (let i = 0; i < W - 1; i++) { const a = j * W + i; ix.push(a, a + W, a + 1, a + 1, a + W, a + W + 1); }
    bumpy = new THREE.BufferGeometry(); bumpy.setAttribute('position', new THREE.BufferAttribute(p, 3)); bumpy.setIndex(ix); bumpy.computeVertexNormals();
  }
  tiles.forEach(t => { t.userData.top.geometry = m.bump ? bumpy : tiles.flat; t.position.y = m.deep || 0; });
}
// 粉雪的沟很深，只靠明暗不够：一条跟着雪道弯的细网格，人身边密，越往后越疏
function deepLane() {
  const nx = phone.matches ? 72 : 100, z = [1.5]; while (z[z.length - 1] > -44) { const v = z[z.length - 1]; z.push(v - Math.max(phone.matches ? .034 : .025, (-1.6 - v) * .035)); }
  const p = [], ix = [], w = nx + 1; z.forEach((v, j) => { for (let i = 0; i < w; i++) { p.push(i / nx * 2 - 1, 0, v); if (j && i) { const a = j * w + i; ix.push(a - w - 1, a - w, a - 1, a - w, a, a - 1); } } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(p.map((_, i) => +(i % 3 === 1)), 3)); g.setIndex(ix);
  lane = new THREE.Mesh(g, snowMat(tiles[1].userData.off, true, true)); lane.material.color.copy(patch.material.color); lane.receiveShadow = true; lane.frustumCulled = false; lane.renderOrder = 2; hill.add(lane);
}
{ // 冷杉：带积雪的分层枝叶
  const p = [], c = [], G = C('#16302f'), G2 = C('#23483f'), Wt = C('#eef4fd'), k = C(), r2 = (s => () => (s = (s * 48271) % 2147483647) / 2147483647)(5);
  const tri = (a, b, d, w) => { p.push(...a, ...b, ...d); w.forEach(v => { k.copy(G).lerp(G2, r2() * .8).lerp(Wt, v); c.push(k.r, k.g, k.b); }); };
  for (let l = 0; l < 17; l++) { const y = .42 + l * .285, R = 1.22 * (1 - l / 17.6) * (.86 + r2() * .28), n = 13, o = r2() * 6; for (let i = 0; i < n; i++) { const a = o + i / n * 2 * PI, b = o + (i + 1) / n * 2 * PI, m = (a + b) / 2, q = R * (.82 + r2() * .36), d = .3 + r2() * .14; const top = [0, y + .56, 0], tp = [Math.sin(m) * q, y - d, Math.cos(m) * q], L = [Math.sin(a) * R * .55, y + .02, Math.cos(a) * R * .55], Q = [Math.sin(b) * R * .55, y + .02, Math.cos(b) * R * .55], s = r2() < .5 ? .62 + r2() * .25 : .08; tri(top, L, tp, [s, s * .55, .12]); tri(top, tp, Q, [s, .12, s * .55]); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.computeVertexNormals();
  const N = 110, spots = Array.from({ length: N }, (_, i) => { const far = rnd(); return [(i % 2 ? 1 : -1) * (17 + far * far * 44), (rnd() - .5) * TILE, .9 + rnd() * 1.1, rnd() * 6]; });
  tiles.forEach(t => { const m = std({ vertexColors: true, side: THREE.DoubleSide, roughness: .95, envMapIntensity: .3 }); m.onBeforeCompile = s => { Object.assign(s.uniforms, { upV, off: t.userData.off, eyeAt, seeAt }); s.vertexShader = 'uniform vec3 upV,eyeAt,seeAt;uniform float off;varying float vKeep;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nfloat hz=instanceMatrix[3].z+off;' + BEND + TREE_V); s.fragmentShader = 'varying float vKeep;\n' + s.fragmentShader.replace('#include <clipping_planes_fragment>', 'if(fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))))>=vKeep)discard;\n#include <clipping_planes_fragment>'); }; const o = new THREE.InstancedMesh(g, m, N); o.frustumCulled = false; t.userData.trees = o; t.add(o); });
  tiles.plant = sl => { const M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(); tiles.forEach(t => { spots.forEach(([x, z, s, r], i) => { q.setFromEuler(e.set(-sl, 0, 0)).multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), r)); M.compose(V(x, ground(x, z) - .25, z), q, V(s, s * 1.12, s)); t.userData.trees.setMatrixAt(i, M); }); t.userData.trees.instanceMatrix.needsUpdate = true; }); };
}
const HALF = .78, slipAt = slipOf; let ewNow = {}, thin = 1; const press = (m, q) => pressAt(m, q, ewNow);

/* ---------- 装备 ---------- */
function loft(rings, seg = 28, pw = .75) {
  const p = [], ix = []; rings.forEach(r => { for (let j = 0; j < seg; j++) { const q = j / seg * PI * 2, c = Math.cos(q), s = Math.sin(q); p.push(...r(Math.sign(c) * Math.abs(c) ** pw, Math.sign(s) * Math.abs(s) ** pw)); } });
  for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < seg; j++) { const a = i * seg + j, b = i * seg + (j + 1) % seg; ix.push(a, a + seg, b, b, a + seg, b + seg); }
  [0, rings.length - 1].forEach((k, e) => { const n = p.length / 3, c = [0, 0, 0]; for (let j = 0; j < seg; j++) for (let d = 0; d < 3; d++) c[d] += p[(k * seg + j) * 3 + d] / seg; p.push(...c); for (let j = 0; j < seg; j++) { const a = k * seg + j, b = k * seg + (j + 1) % seg; e ? ix.push(a, n, b) : ix.push(a, b, n); } });
  let v = 0; for (let i = 0; i < ix.length; i += 3) { const [a, b, c] = [0, 1, 2].map(j => V(...p.slice(ix[i + j] * 3, ix[i + j] * 3 + 3))); v += a.dot(b.cross(c)); } if (v < 0) for (let i = 0; i < ix.length; i += 3) [ix[i + 1], ix[i + 2]] = [ix[i + 2], ix[i + 1]];
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
const fades = [], fade = (o, lo) => { const m = std({ transparent: true, ...o }); fades.push([m, lo]); return m; };
// 手指：curl 从 0（伸直）到 1（握住），外侧的手指弯得多一点；spread 是张开的程度
function curlBag(b, curl) {
  if (Math.abs(b.curl - curl) < .004) return; b.curl = curl; const p = b.bag.geometry.attributes.position, A = b.rest, y0 = .05, L = .115, w = 2.5 * Math.min(1, curl) / L, n = 12; // 从掌根往指尖越来越弯
  for (let i = 0; i < A.length; i += 3) { const y = A[i + 1], z = A[i + 2], u = y - y0; if (u <= 0) { p.array[i + 1] = y; p.array[i + 2] = z; continue; } let Y = y0, Z = 0; const at = v => w * v * Math.min(1, .5 + .5 * v / L); for (let k = 0; k < n; k++) { const t = at(u * (k + .5) / n); Y += Math.cos(t) * u / n; Z += Math.sin(t) * u / n; } const t = at(u); p.array[i + 1] = Y - Math.sin(t) * z; p.array[i + 2] = Z + Math.cos(t) * z; }
  p.needsUpdate = true; b.bag.geometry.computeVertexNormals();
}
function handPose(k, g) {
  const { dir, palm, curl, spread } = g.grip; k.open.matrix.copy(basis(dir, palm)).setPosition(g.wrist);
  if (k.mitten.on) curlBag(k.mitten, curl); else k.fingers.forEach((f, i) => { const j = i - 1.5, c = curl * (1 + .1 * (k.s > 0 ? i : i)); f[0].rotation.set(c * 1.0, 0, k.s * -j * .16 * spread); f[1].rotation.x = c * 1.35; f[2].rotation.x = c * .9; });
  k.thumb[0].rotation.set(.35 + .5 * curl, 0, k.s * (.75 - .25 * curl + .15 * spread)); k.thumb[1].rotation.set(.2 + .5 * curl, 0, -k.s * .25);
}
const mt = {
  shell: fade({ color: '#e9edf2', roughness: .28 }, .17), dark: fade({ color: '#151b26', roughness: .42 }, .22), metal: fade({ color: '#c9d2dd', roughness: .22, metalness: .85 }, .08), liner: fade({ color: '#232c3b', roughness: .9 }, .08),
  sole: fade({ color: '#3a465c', roughness: .6 }, .8), glove: fade({ color: '#171d29', roughness: .7 }, .5), pole: std({ color: '#d8dee8', roughness: .25, metalness: .6 }), grip: std({ color: '#12161f', roughness: .6 }), helmet: fade({ color: '#f1f3f6', roughness: .2 }, .1),
  lens: fade({ color: '#ff9b45', roughness: .06, metalness: .9, envMapIntensity: 1.6 }, .18), frame: fade({ color: '#10141c', roughness: .5 }, .03), bind: std({ color: '#1a202c', roughness: .4 }), accent: fade({ color: '#ef5a2c', roughness: .4 }, .08)
};
const mesh = (g, m, p) => { const o = new THREE.Mesh(g, m); o.castShadow = true; p && p.add(o); return o; };
const free = p => { const g = new THREE.Group(); g.matrixAutoUpdate = false; (p || hill).add(g); return g; };
const rbox = (x, y, z, px, py, pz, r = .2) => { const g = loft([[-1, 1 - r], [-.8, 1], [.8, 1], [1, 1 - r]].map(([t, k]) => (a, b) => [a * x / 2 * k + px, t * y / 2 + py, b * z / 2 * k + pz]), 20, .35); return g; };
const NSK = 60;
const skiU = i => (1 - Math.cos(PI * i / NSK)) / 2; // 两头密、中间疏，板头的圆弧才光滑
const skiTex = (() => { // 板面图案：深色板身，板头一整块橙色，板尾有字。画布上方是板头
  const c = document.createElement('canvas'), W = 128, H = 2048; c.width = W; c.height = H; const x = c.getContext('2d'), quad = (col, a, b, d, e) => { x.fillStyle = col; x.beginPath(); x.moveTo(0, a); x.lineTo(W, b); x.lineTo(W, d); x.lineTo(0, e); x.fill(); };
  quad('#1a2130', 0, 0, H, H); quad('#f0592b', 0, 0, 380, 520); quad('#f4f2ed', 548, 408, 426, 566); quad('#f4f2ed', 1960, 1900, 1918, 1978); quad('#f0592b', 2010, 1950, H, H);
  x.fillStyle = '#f4f2ed'; x.font = '700 58px "Noto Sans SC","PingFang SC",sans-serif'; x.textAlign = 'center'; x.save(); x.translate(W / 2, 1745); x.scale(1, -1); x.rotate(Math.PI / 2); x.fillText('MindSki', 0, 21); x.restore(); // 从正面看是正的
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 8; return t; })();
const kit = [1, -1].map(s => {
  const foot = free(), cuff = free(), pole = free(), glove = free(), gaunt = free();
  // 靴壳
  const Z = [-.076, -.071, -.056, -.026, .01, .05, .09, .13, .165, .19, .202], W = [.018, .032, .042, .046, .047, .048, .051, .052, .048, .036, .016], T = [.0, .03, .055, .068, .064, .046, .020, -.002, -.016, -.03, -.042], B0 = -.076;
  mesh(loft(Z.map((z, i) => (a, b) => [a * W[i], (T[i] + B0) / 2 + b * (T[i] - B0) / 2, z]), 32, .7), mt.shell, foot);
  mesh(loft([-.074, -.058, .19, .2].map((z, i) => (a, b) => [a * [.03, .044, .044, .03][i], -.074 + b * .009, z]), 20, .4), mt.sole, foot);
  const cr = [[-.035, .047, .058, -.006], [0, .053, .064, -.004], [.05, .056, .067, 0], [.12, .061, .072, .002], [.19, .07, .081, .002], [.235, .076, .087, .002]], at = y => { let i = 0; while (i < cr.length - 2 && cr[i + 1][0] < y) i++; const a = cr[i], b = cr[i + 1], t = (y - a[0]) / (b[0] - a[0]); return [1, 2, 3].map(j => mix(a[j], b[j], t)); };
  mesh(loft(cr.map(([y, x, z, o]) => (a, b) => [a * x, y - b * .012, b * z + o]), 32, .85), mt.shell, cuff);
  mesh(loft([[.2, 0], [.262, .001], [.272, -.006]].map(([y, d]) => { const [x, z, o] = at(Math.min(.235, y)); return (a, b) => [a * (x - .004 + d), y - b * .012, b * (z - .004 + d) + o]; }), 32, .85), mt.liner, cuff);
  const strapM = fade({ color: '#a7b3c5', roughness: .35 }, .1);
  // 四道扣带贴着靴壳走，扣子压在外侧
  const strap = (y, h, m) => { const [x, z, o] = at(y); mesh(loft([-h, -h * .8, h * .8, h].map((d, i) => { const k = i % 3 ? .0032 : .0005; return (a, b) => [a * (x + k), y + d - b * .012, b * (z + k) + o]; }), 32, .85), m, cuff); };
  strap(.225, .017, mt.dark); strap(.165, .0085, strapM); strap(.095, .0085, strapM);
  [.165, .095].forEach(y => { const [x, z, o] = at(y); mesh(rbox(.008, .015, .042, s * (x + .004), y - .004, o + z * .3), mt.metal, cuff); });
  const band = z => { const i = Z.findIndex(v => v > z) - 1, t = (z - Z[i]) / (Z[i + 1] - Z[i]), w = mix(W[i], W[i + 1], t), h = mix(T[i], T[i + 1], t); mesh(loft([-.009, -.007, .007, .009].map((d, k) => { const e = k % 3 ? .003 : .0005; return (a, b) => [a * (w + e), (h + B0) / 2 + b * ((h - B0) / 2 + e) + .001, z + d]; }), 32, .7), mt.dark, foot); mesh(rbox(.007, .013, .032, s * (w + .003), h - .032, z), mt.metal, foot); };
  band(.075); band(.128);
  // 固定器
  mesh(rbox(.07, .034, .062, 0, -.08, .222), mt.bind, foot); mesh(rbox(.05, .02, .03, 0, -.056, .2), mt.metal, foot); mesh(rbox(.066, .05, .075, 0, -.072, -.112), mt.bind, foot); mesh(rbox(.04, .018, .05, 0, -.04, -.102), mt.metal, foot); mesh(rbox(.066, .016, .34, 0, -.089, .05), mt.bind, foot);
  // 雪板：板面与钢边
  const g = new THREE.BufferGeometry(), n = NSK + 1; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 24), 3)); const uv = [], ix = [];
  for (let i = 0; i < n; i++) for (let k = 0; k < 8; k++) uv.push([0, 1, 1, 1, 1, 0, 0, 0][k], skiU(i));
  for (let i = 0; i < NSK; i++) for (let f = 0; f < 4; f++) { const a = i * 8 + f * 2; ix.push(a, a + 8, a + 1, a + 1, a + 8, a + 9); g.addGroup(i * 24 + f * 6, 6, f === 0 ? 0 : 1); }
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.clearGroups(); const ord = []; for (let f = 0; f < 4; f++) for (let i = 0; i < NSK; i++) ord.push(...ix.slice((i * 4 + f) * 6, (i * 4 + f) * 6 + 6)); g.setIndex(ord); g.addGroup(0, NSK * 6, 0); g.addGroup(NSK * 6, NSK * 18, 1);
  const ski = mesh(g, [std({ map: skiTex, roughness: .22, side: THREE.DoubleSide }), std({ color: '#10151f', roughness: .35, metalness: .4, side: THREE.DoubleSide })], foot); ski.frustumCulled = false;
  // 雪杖：原点在握把中心，向下为 -y
  const cy = (r0, r1, a, b, m, k = 12) => { const g = new THREE.CylinderGeometry(r0, r1, b - a, k); g.translate(0, (a + b) / 2, 0); return mesh(g, m, pole); };
  cy(.0085, .0055, -POLE + .03, -.06, mt.pole); cy(.004, .002, -POLE, -POLE + .03, mt.grip); cy(.0155, .013, -.07, .06, mt.grip, 16); cy(.02, .017, .06, .078, mt.grip, 16);
  const bk = new THREE.CylinderGeometry(.012, .042, .014, 18); bk.translate(0, -POLE + .065, 0); mesh(bk, mt.grip, pole); cy(.0092, .0088, -.36, -.2, mt.accent);
  // 握拳手套：四指从手背外侧绕过杖的前方，指尖收回掌心。左右手互为镜像
  for (let i = 0; i < 4; i++) {
    const r = .029 - i * .0008, tube = .0138 - i * .0006, a0 = -.95, a1 = 3.8 - i * .06, y = .034 - i * .0225, tg = new THREE.TorusGeometry(r, tube, 10, 26, a1 - a0);
    tg.rotateX(PI / 2); tg.rotateY(s > 0 ? -a0 : a1 - PI); tg.translate(0, y, .002); mesh(tg, mt.glove, glove);
    const tip = new THREE.SphereGeometry(tube, 12, 10); tip.translate(s * r * Math.cos(a1), y, .002 + r * Math.sin(a1)); mesh(tip, mt.glove, glove);
  }
  mesh(loft([[-.052, .7], [-.038, 1], [.03, 1], [.05, .8]].map(([y, k]) => (a, b) => [a * .033 * k, y, b * .024 * k - .03]), 20, .7), mt.glove, glove);
  const th = new THREE.CapsuleGeometry(.0135, .034, 4, 10); th.rotateX(1.25); th.translate(-s * .027, .05, .006); mesh(th, mt.glove, glove);
  mesh(loft([[-.012, .036], [.02, .037], [.06, .043], [.095, .046], [.1, .043]].map(([y, r]) => (a, b) => [a * r, y, b * r]), 22, .9), mt.glove, gaunt); mesh(loft([[.074, .0465], [.078, .048], [.09, .0485], [.094, .047]].map(([y, r]) => (a, b) => [a * r, y, b * r]), 22, .9), mt.accent, gaunt);
  // 不拿雪杖时换成张开的手：手掌、拇指和四根手指，每个指节都能弯。y 朝指尖，z 朝掌心
  const open = free(), fingers = []; open.visible = false;
  mesh(loft([[-.03, .62, .9], [-.012, .8, 1], [.02, .96, 1.02], [.055, 1.04, .95], [.078, 1, .8], [.09, .9, .6]].map(([y, k, d]) => (a, b) => [a * .043 * k, y, b * .0195 * d]), 22, .75), mt.glove, open);
  const digit = (x, y, z, r, lens) => { const js = []; let p = open; lens.forEach((L, i) => { const j = new THREE.Group(); j.position.set(i ? 0 : x, i ? lens[i - 1] : y, i ? 0 : z); p.add(j); const g = new THREE.CapsuleGeometry(r * (1 - .06 * i), L, 4, 10); g.translate(0, L / 2, 0); mesh(g, mt.glove, j); js.push(j); p = j; }); return js; };
  [[-.031, .078, .036], [-.0105, .084, .041], [.0105, .082, .038], [.031, .074, .03]].forEach(([x, y, L]) => fingers.push(digit(-s * -x, y, 0, .0118, [L, L * .62, L * .45])));
  const thumb = digit(-s * .034, .008, .006, .0132, [.034, .026]);
  // 单板用的连指手套：四指在一个套子里，拇指分开。弯手时整片往掌心弯
  const palmM = open.children[0], bag = mesh(loft([[-.03, .029, .02], [-.012, .037, .0225], [.02, .045, .0255], [.055, .05, .0265], [.085, .051, .026], [.11, .05, .0245], [.132, .046, .022], [.15, .038, .0185], [.161, .026, .013], [.166, .012, .006]].map(([y, w, d]) => (a, b) => [a * w, y, b * d]), 24, .8), mt.glove, open), rest = bag.geometry.attributes.position.array.slice();
  const fat = [[.0185, .036], [.0175, .03]].map(([r, L], i) => { const g = new THREE.CapsuleGeometry(r, L, 6, 14); g.translate(0, L / 2, 0); return mesh(g, mt.glove, thumb[i]); }); bag.visible = false; fat.forEach(o => { o.visible = false; });
  const mitten = { bag, rest, curl: -1, on: false, set(v) { if (this.on === v) return; this.on = bag.visible = v; palmM.visible = !v; fingers.forEach(f => { f[0].visible = !v; }); thumb.forEach((t, i) => { t.children.find(c => c.isMesh && c !== fat[i]).visible = !v; fat[i].visible = v; }); } };
  return { foot, cuff, pole, glove, gaunt, ski, open, fingers, thumb, mitten, s };
});
// 单板：第一次用到时才做。软靴、固定器、一块两头翘的板
let bkit = null; const NB = 64, bdU = i => (1 - Math.cos(PI * i / NB)) / 2;
const boardHalf = z => { const a = Math.abs(z), t = Math.max(0, (a - .6) / .18); return boardCut(Math.min(.6, a)) * Math.max(.02, 1 - Math.min(1, t) ** 2.2) ** .5; }; // 和 snow.js 的 skiW 一样
const boardTex = base => { // 板面和板底的图案。画布上方是板头
  const c = document.createElement('canvas'), W = 384, H = 2048; c.width = W; c.height = H; const x = c.getContext('2d'), quad = (col, a, b, d, e) => { x.fillStyle = col; x.beginPath(); x.moveTo(0, a); x.lineTo(W, b); x.lineTo(W, d); x.lineTo(0, e); x.fill(); };
  if (base) { quad('#f0592b', 0, 0, H, H); quad('#1a2130', 760, 620, 1290, 1430); quad('#f4f2ed', 700, 560, 600, 740); quad('#f4f2ed', 1470, 1330, 1370, 1510); } else { quad('#18202f', 0, 0, H, H); quad('#f0592b', 0, 0, 330, 520); quad('#f4f2ed', 560, 370, 392, 582); quad('#24304a', 760, 640, 1190, 1310); quad('#f4f2ed', 1700, 1580, 1602, 1722); quad('#f0592b', 1760, 1640, H, H); }
  x.fillStyle = '#f4f2ed'; x.font = `700 ${base ? 210 : 122}px "Noto Sans SC","PingFang SC",sans-serif`; x.textAlign = 'center'; x.save(); x.translate(W / 2, H / 2); x.scale(1, -1); x.rotate(PI / 2 * (base ? -1 : 1)); if (base) x.scale(-1, 1); x.fillText('MindSki', 0, base ? 74 : 42); x.restore();
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 8; return t; };
function boardKit() {
  const deck = free(), g = new THREE.BufferGeometry(), n = NB + 1, uv = [], ix = []; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 24), 3));
  for (let i = 0; i < n; i++) for (let k = 0; k < 8; k++) uv.push([0, 1, 1, 1, 1, 0, 0, 0][k], bdU(i)); for (let f = 0; f < 4; f++) for (let i = 0; i < NB; i++) { const a = i * 8 + f * 2; ix.push(a, a + 8, a + 1, a + 1, a + 8, a + 9); }
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); [[0, 0], [1, 1], [2, 2], [3, 1]].forEach(([f, m]) => g.addGroup(f * NB * 6, NB * 6, m)); // 板面、边、板底、边
  const o = mesh(g, [std({ map: boardTex(0), roughness: .3, side: THREE.DoubleSide }), std({ color: '#cdd5e0', roughness: .25, metalness: .8, side: THREE.DoubleSide }), std({ map: boardTex(1), roughness: .25, side: THREE.DoubleSide })], deck); o.frustumCulled = false;
  const boot = fade({ color: '#2b3548', roughness: .82 }, .17), toe = fade({ color: '#39455d', roughness: .75 }, .17), sole = fade({ color: '#e7ecf3', roughness: .7 }, .8), lace = fade({ color: '#dfe6f0', roughness: .6 }, .06), back = fade({ color: '#f0592b', roughness: .45, side: THREE.DoubleSide }, .3), strap = fade({ color: '#10151f', roughness: .5 }, .14), pad = fade({ color: '#f4f2ed', roughness: .5 }, .12);
  return { deck, geo: g, feet: [1, -1].map(s => {
    const foot = free(), cuff = free(), bind = free(), tie = free(), high = free(), loose = free(), Y0 = -.083;
    // 软靴：圆头，鞋面从脚背慢慢爬上去
    const Z = [-.092, -.086, -.068, -.035, .005, .05, .095, .14, .178, .2, .21], WD = [.02, .036, .047, .051, .052, .053, .055, .056, .051, .038, .02], TP = [.0, .035, .062, .076, .074, .058, .034, .012, -.006, -.024, -.042];
    mesh(loft(Z.map((z, i) => (a, b) => [a * WD[i], (TP[i] + Y0) / 2 + b * (TP[i] - Y0) / 2, z]), 32, .82), boot, foot); mesh(loft([.112, .118, .165, .196, .214].map((z, i) => (a, b) => [a * [.054, .0565, .0555, .044, .022][i], -.045 + b * [.03, .034, .037, .032, .022][i], z]), 28, .8), toe, foot);
    mesh(loft([-.098, -.082, .18, .216].map((z, i) => (a, b) => [a * [.036, .053, .057, .032][i], -.088 + b * .013, z]), 24, .5), sole, foot);
    const cr = [[-.03, .05, .06, -.01], [.02, .055, .066, -.006], [.09, .058, .069, -.004], [.17, .063, .074, -.006], [.235, .069, .08, -.01], [.262, .069, .079, -.012]], at = y => { let i = 0; while (i < cr.length - 2 && cr[i + 1][0] < y) i++; const a = cr[i], b = cr[i + 1], t = (y - a[0]) / (b[0] - a[0]); return [1, 2, 3].map(j => mix(a[j], b[j], t)); };
    mesh(loft(cr.map(([y, x, z, o]) => (a, b) => [a * x, y - b * .01, b * z + o]), 32, .92), boot, cuff); mesh(loft([.225, .27, .282].map((y, i) => { const [x, z, o] = at(Math.min(y, .262)); return (a, b) => [a * (x - .003), y - b * .01, b * (z - .003) + o]; }), 28, .92), toe, cuff);
    for (let i = 0; i < 6; i++) { const y = .035 + i * .032, [x, z, o] = at(y); mesh(rbox(x * .95, .006, .006, 0, y, z + o + .001), lace, cuff); }
    // 固定器：底盘贴在板上，靠背在小腿后面，两道绑带
    mesh(rbox(.118, .014, .24, 0, -.1, .03), strap, bind); mesh(loft([-.13, -.118, -.02, .06].map((z, i) => (a, b) => [a * [.05, .064, .067, .062][i], -.072 + b * [.02, .026, .02, .012][i], z]), 28, .5), strap, bind);
    const hb = [[-.03, .062, 0], [.03, .066, -.004], [.1, .06, -.01], [.17, .052, -.018], [.215, .034, -.024]]; mesh(loft(hb.map(([y, w, o]) => (a, b) => { const q = a * .95; return [Math.sin(q) * w * 1.12, y, -Math.cos(q) * .078 + o + b * .005]; }), 28, .5), back, high);
    const band = (z, h, t, w, m) => mesh(loft([-t, -t * .8, t * .8, t].map((d, k) => { const e = k % 3 ? .0055 : .002; return (a, b) => [a * (w + e), (h + Y0) / 2 + b * ((h - Y0) / 2 + e), z + d - b * d * .1]; }), 30, .8), m, tie); band(.062, .054, .021, .0535, pad); band(.15, .008, .015, .0562, pad);
    // 脚从固定器里出来以后：靠背往前折下来，两道绑带朝外打开
    mesh(loft(hb.map(([y, w]) => (a, b) => [Math.sin(a * .95) * w * 1.1, -.062 + (1 - Math.cos(a * .95)) * .05 + b * .005, -.115 + (y + .03) * .86]), 24, .5), back, loose);
    for (const [z, l] of [[.035, .1], [.115, .085]]) for (const e of [-1, 1]) mesh(loft([0, .25, .5, .75, 1].map(u => (a, b) => [e * (.062 + l * Math.sin(u * 1.35) * .62), -.088 + l * .75 * Math.sin(u * 2.5) + b * .004, z + a * .017 * (1 - .25 * u)]), 12, .6), pad, loose);
    return { foot, cuff, bind, tie, high, loose }; }) };
}
function bendBoard(g, f, b, tw) {
  const p = g.attributes.position; for (let i = 0; i <= NB; i++) {
    const z = -BD.tip + 2 * BD.tip * bdU(i), w = boardHalf(z), y = boardBend(z, f, b) + boardRise(z), h = .011, c = Math.min(.003, w * .3), L = [[-w + c, h], [w - c, h], [w - c, h], [w, 0], [w, 0], [-w, 0], [-w, 0], [-w + c, h]]; L.forEach(([a, d], j) => p.setXYZ(i * 8 + j, a, y + d + a * tw * z, z)); // x 朝脚跟
  } p.needsUpdate = true; g.computeVertexNormals();
}
function seatBoard(on) { // 换上单板或双板的装备
  if (on) bkit ||= boardKit(); kit.forEach((k, i) => { k.foot.visible = k.cuff.visible = !on; if (on) k.pole.visible = false; }); if (bkit) { bkit.deck.visible = on; bkit.feet.forEach(q => { q.foot.visible = q.cuff.visible = q.bind.visible = q.tie.visible = q.high.visible = on; q.loose.visible = false; }); }
  if (!on) return; const a = st.legs[0], off = gaming() && FLY.loose; bkit.deck.matrix.makeBasis(a.xl, a.up, a.zl).setPosition(a.base); bendBoard(bkit.geo, a.flexF, a.flexB, a.twist);
  st.legs.forEach((g, i) => { const q = bkit.feet[i]; q.foot.matrix.copy(g.ski).setPosition(g.ankle); q.cuff.matrix.copy(g.cuff).setPosition(g.ankle); q.bind.matrix.copy(g.ski).setPosition(g.ankle); q.tie.matrix.copy(g.ski).setPosition(g.ankle); q.high.matrix.copy(g.cuff).setPosition(g.ankle); const out = g.seat; q.tie.visible = q.high.visible = !out; q.loose.visible = !!out; if (out) { q.bind.matrix.makeBasis(out.x, out.up, out.fd).setPosition(out.at); q.loose.matrix.copy(q.bind.matrix); } }); // 后脚没固定时，固定器留在板上
  if (off) { const D = off.clone().multiply(bkit.deck.matrix.clone().invert()); [bkit.deck, ...bkit.feet.flatMap(q => [q.bind, q.tie, q.high])].forEach(o => o.matrix.premultiply(D)); } // 小游戏里摔了：板连着固定器自己滑走
}
// 现代全山板的轮廓：板头 129、板腰 84、板尾 110 毫米，板头圆钝，只在最前面 20 厘米平缓翘起，板尾接近平直
const skiHalf = z => { const t = Math.max(0, (z - .795) / .085), e = Math.max(0, (-.77 - z) / .03); return (sideCut(z) - .004 * ss(.74, .82, z)) * Math.max(.02, 1 - Math.min(1, t) ** 2.4) ** (1 / 2.2) * Math.max(.3, 1 - .7 * Math.min(1, e) ** 3); }; // snow.js 的 skiW 和这里一样
function bendSki(g, f, b) {
  const p = g.attributes.position; for (let i = 0; i <= NSK; i++) {
    const z = -.8 + 1.68 * skiU(i), up = Math.max(0, z - .68) / .2;
    const w = skiHalf(z), y = -ANKLE_H + skiBend(z, f, b) + skiRise(z), h = .012 * (1 - .45 * up), c = Math.min(.003, w * .3), L = [[-w + c, y + h], [w - c, y + h], [w - c, y + h], [w, y], [w, y], [-w, y], [-w, y], [-w + c, y + h]];
    L.forEach(([a, b], j) => p.setXYZ(i * 8 + j, a, b, z));
  } p.needsUpdate = true; g.computeVertexNormals();
}
const hat = free();
{
  const cut = (g, f) => { const q = g.toNonIndexed().attributes.position, o = []; for (let i = 0; i < q.count; i += 3) { const t = [0, 1, 2].map(j => V().fromBufferAttribute(q, i + j)); if (t.every(f)) t.forEach(v => o.push(v.x, v.y, v.z)); } return o; };
  // 头盔壳：额头到耳侧到后脑，前方留出脸
  const sp = (rx, ry, rz) => { const g = new THREE.SphereGeometry(1, 72, 48); g.scale(rx, ry, rz); return g; }; const rimY = v => -.012 - .062 * (1 - ss(-.05, .075, v.z)) + .03 * ss(.02, .1, v.z);
  const wp = sp(.1, .118, .126), P = wp.attributes.position; for (let i = 0; i < P.count; i++) { const v = V().fromBufferAttribute(P, i), r = rimY(v); if (v.y < r) { const k = 1 - Math.min(1, (r - v.y) / .05) * .14; P.setXYZ(i, v.x * k, r - Math.min(.006, (r - v.y) * .2), v.z * k); } }
  wp.computeVertexNormals(); wp.translate(0, 1.632, -.018); mesh(wp, mt.helmet, hat);
  // 顶部通风槽
  [-.034, 0, .034].forEach(x => { const c = new THREE.TorusGeometry(.121, .0042, 6, 26, .85); c.rotateY(PI / 2); c.scale(1, .982, 1.045); c.rotateX(-1.95); c.translate(x, 1.632 - Math.abs(x) * .16, -.018); mesh(c, mt.frame, hat); });
  // 雪镜：镜框、镜片、绷带
  const arc = (r, y0, y1, a, bulge, m) => mesh(loft(Array.from({ length: 25 }, (_, i) => { const t = (i / 24 - .5) * 2, q = t * a, k = Math.sqrt(1 - Math.abs(t) ** 5 * .75), dip = .006 * Math.exp(-((t / .13) ** 2)); return (u, v) => { const rr = r + bulge * u, yy = (y0 + y1) / 2 + v * (y1 - y0) / 2 * k + (v < 0 ? dip : 0); return [Math.sin(q) * rr * .93, yy, Math.cos(q) * rr * 1.06 - .012]; }; }), 24, .6), m, hat);
  arc(.097, 1.565, 1.632, 1.0, .013, mt.frame); arc(.103, 1.571, 1.626, .95, .0115, mt.lens);
  const bandG = loft(Array.from({ length: 41 }, (_, i) => { const q = .85 + i / 40 * (2 * PI - 1.7); return (u, v) => [Math.sin(q) * (.1045 + .002 * u), 1.6 + v * .015, Math.cos(q) * (.1305 + .002 * u) - .018]; }), 12, .4); mesh(bandG, mt.frame, hat);
}
// 雪雾
const puff = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.35, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
const cloud = (N, size, op) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3)); const m = new THREE.Points(g, new THREE.PointsMaterial({ map: puff, color: '#fff', size, transparent: true, opacity: op, depthWrite: false })); m.frustumCulled = false; m.renderOrder = 6; m.userData = Array.from({ length: N }, () => [rnd(), rnd(), rnd(), rnd()]); hill.add(m); return m; };
// 雪块：有体积、会受光。前 320 个在空中，其余落在雪痕两侧
const clodMat = () => std({ flatShading: true, roughness: .95, envMapIntensity: .3, emissive: '#fff', emissiveIntensity: .42, side: THREE.DoubleSide });
const clod = new THREE.InstancedMesh((() => { const g = new THREE.IcosahedronGeometry(1, phone.matches ? 0 : 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = .82 + .2 * Math.sin(x * 4.1 + y * 2.3) + .16 * Math.sin(z * 5.3 - y * 3.1); p.setXYZ(i, x * k, y * k, z * k); } g.computeVertexNormals(); return g; })(), clodMat(), 1244), CM = new THREE.Matrix4(), CQ = new THREE.Quaternion(), CE = new THREE.Euler(), CP = V(), CS = V(); clod.frustumCulled = false; clod.castShadow = clod.receiveShadow = true; hill.add(clod);
const put = (i, x, y, z, s, r) => { CP.set(x, y, z); CS.set(s, s * .75, s * .9); CM.compose(CP, CQ.setFromEuler(CE.set(r * 9, r * 23, r * 5)), CS); clod.setMatrixAt(i, CM); }, frac = v => v - Math.floor(v), hash = n => frac(Math.sin(n * 127.1 + 3.7) * 4375.85);
// 杖印：一圈翻起的雪沿和中间的小孔
const prints = new THREE.InstancedMesh(new THREE.LatheGeometry([[.022, .001], [.05, .003], [.062, .016], [.078, .013], [.1, 0]].map(p => new THREE.Vector2(...p)), 22), clodMat(), 12), holes = new THREE.InstancedMesh(new THREE.CircleGeometry(.024, 16).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ color: '#2c4066' }), 12); [prints, holes].forEach(o => { o.frustumCulled = false; o.receiveShadow = true; hill.add(o); });
const holeTab = {}, holesOf = (lv, ew) => { // 每侧手在哪里触雪：沿动作找杖尖碰到雪和离开雪的时刻。still 是杖尖停在雪上不动的动作，洞开在停住的地方
  const key = lv + Object.keys(ew).filter(k => k[0] !== '_' && ew[k] > .01).map(k => k + ew[k].toFixed(1)).join(); return holeTab[key] ??= [0, 1].map(j => { let b = null; const at = u => { const s = solve(lv, j * PI + u, ew, SLOPE[lv]), t = s.legs[j ? 0 : 1].tip; return { y: s.legs[j ? 0 : 1].high, h: t.y - s.legs[j ? 0 : 1].high, u, x: t.x, z: t.z }; }; const still = MOVES[lv].plantC || MOVES[lv].bump, hit = MOVES[lv].bump ? -.005 : MOVES[lv].deep ? .05 : still ? .001 : .012; let v = -.3; for (; v <= .3; v += .0125) if (at(v).y < hit) break;
    let lo = v - .0125, hi = v; for (let n = 0; n < 5; n++) { const q = (lo + hi) / 2; if (at(q).y < hit) hi = q; else lo = q; } b = at(hi);
    let e = hi + .02; while (e < hi + .6 && at(e).y < hit) e += .01; // 杖尖离开雪面的时刻
    const c = at(hi + (still ? (e - hi) / 2 : .1)); b.y = c.h; b.x = c.x; b.z = c.z + pathAt(MOVES[lv], c.u).z - pathAt(MOVES[lv], b.u).z; b.off = e - hi; return b; }); };
// 三种颗粒：细雪、雪块、雪雾。T 存留秒数，min 多大压力才出现
const crumb = (() => { const cv = document.createElement('canvas'); cv.width = cv.height = 64; const c = cv.getContext('2d'); c.fillStyle = '#fff'; c.beginPath(); for (let i = 0; i < 9; i++) { const a = i / 9 * 2 * PI, q = 21 + [4, -5, 6, -2, 3, -6, 5, 0, -4][i]; c.lineTo(32 + Math.cos(a) * q, 32 + Math.sin(a) * q); } c.fill(); return new THREE.CanvasTexture(cv); })();
const spray = [[2000, .034, { T: .6, grav: 8.5, up: 5, wide: 4.6, min: .03, op: 1 }], [320, 0, { T: .55, grav: 9.5, up: 4.2, wide: 3.6, min: .3, op: 1 }], [420, .46, { T: .7, grav: 1.6, up: 3, wide: 3.6, min: .1, op: .34 }]].map(([N, size, o]) => { const c = cloud(N, size, 1); c.geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(N * 4), 4)); c.material.vertexColors = true; if (size < .2) { c.material.map = crumb; c.material.alphaTest = .3; } c.userData = { r: c.userData, ...o }; return c; }), flakes = cloud(170, .022, .7);

/* ---------- 人体 ---------- */
const bones = Array.from({ length: 19 }, () => { const b = new THREE.Bone(); b.matrixAutoUpdate = false; hill.add(b); return b; });
const skeleton = new THREE.Skeleton(bones, bones.map(() => new THREE.Matrix4())), xr = { value: 0 }, push = { value: 0 };
const shell = std({ roughness: .58, transparent: true, envMapIntensity: .5 });
const lin = c => { const k = C(c); return `vec3(${k.r.toFixed(4)},${k.g.toFixed(4)},${k.b.toFixed(4)})`; };
shell.onBeforeCompile = s => {
  s.uniforms.xr = xr; s.vertexShader = 'varying vec3 vRest;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vRest = position;');
  s.fragmentShader = 'uniform float xr; varying vec3 vRest; float matte = 0.;\n' + NOISE + s.fragmentShader.replace('#include <color_fragment>', `
  float ax = abs(vRest.x), y = vRest.y; bool arm = ax > .183 || (ax > .155 && y > 1.0 && y < 1.33 && ax > .166 + (1.3945 - y) * .1633 - .058);
  vec3 J = ${lin('#e8481c')}, K = ${lin('#232d40')}, I = ${lin('#f2ede4')}; vec3 k = J; float seam = 0.;
  if (y > 1.468) k = K; else if (!arm && y < .985) k = K;
  float yoke = y - 1.352 + .32 * max(0., ax - .13); if (y < 1.468 && yoke > 0.) k = K; if (abs(yoke) < .0045 && y < 1.468) k = I;
  if (arm && y < 1.02) k = K; if (arm && abs(y - 1.02) < .0045) k = I;
  if (!arm && y < .97 && y > .3) { float side = abs(vRest.z + .022 + (y - .6) * .02); if (ax > .085 + max(0., y - .45) * .13 && side < .0085) k = I; }
  if (!arm && abs(y - .985) < .009) k = ${lin('#0b0f17')};
  if (vRest.z > .03 && ax < .0022 && y > .99 && y < 1.468) k = ${lin('#0b0f17')};
  diffuseColor.rgb = k; matte = smoothstep(.12, .03, dot(k, vec3(.333)));`).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(.66, .97, matte);').replace('#include <normal_fragment_maps>', `
  { vec3 e = dFdx(vViewPosition), f = dFdy(vViewPosition); float w = vn(vRest.xy * vec2(26., 60.) + vRest.z * 40.) * .6 + vn(vRest.zy * vec2(50., 120.)) * .4; float a = dFdx(w), b = dFdy(w); vec3 r1 = cross(f, normal), r2 = cross(normal, e); float dt = dot(e, r1); normal = normalize(abs(dt) * normal - sign(dt) * (a * r1 + b * r2) * -.0016 * (1. - .75 * smoothstep(1.02, 1.2, vRest.y))); }`).replace('#include <dithering_fragment>', `
  float fr = pow(1. - abs(dot(normalize(normal), normalize(vViewPosition))), 2.6); if (ax > .11 && ax < .24 && y > 1.12 && y < 1.36) fr *= .3; // 腋下内侧不描边
  gl_FragColor = mix(gl_FragColor, vec4(mix(vec3(.30,.52,.86), vec3(.80,.91,1.), fr), .012 + .42 * fr), xr);`);
};
const FIB = (m, o) => { m.customProgramCacheKey = () => o.bone ? 'bone' : 'mus'; m.onBeforeCompile = s => {
  s.uniforms.push = o.bone ? push : { value: 0 }; s.vertexShader = 'uniform float push;varying vec3 vRest;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvRest=position;').replace('#include <project_vertex>', '#include <project_vertex>\n{vec4 q=mvPosition;q.xyz*=1.+push/max(.5,length(q.xyz));q=projectionMatrix*q;gl_Position.z=q.z/q.w*gl_Position.w;}');
  s.fragmentShader = 'varying vec3 vRest;\n' + NOISE + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n' + (o.bone ? 'diffuseColor.rgb*=.86+.2*vn(vRest.xy*90.+vRest.z*70.);' : o.flat ? 'float fb=vn(vec2(vRest.y*340.+vRest.x*90.,vRest.x*22.));diffuseColor.rgb*=.8+.34*fb;' : 'float fb=vn(vec2(atan(vRest.x-sign(vRest.x)*.09,vRest.z+.02)*42.,vRest.y*16.))*.55+vn(vec2((vRest.x+vRest.z)*420.,vRest.y*20.))*.45;diffuseColor.rgb*=.78+.38*fb;')); }; return m; };
const boneMat = FIB(std({ color: '#f4e9d2', roughness: .48, side: THREE.DoubleSide, vertexColors: true, envMapIntensity: .6 }), { bone: 1 }), mus = {}, parts = { mus: [], bone: [] }; let skin;
// 外套不贴着每块肌肉走：把上背、肩和胸的起伏抹平，再略微撑开
function relax(p, ix, n, p0) {
  const nb = Array.from({ length: n }, () => new Set()), key = new Map(), id = new Int32Array(n);
  for (let i = 0; i < n; i++) { const k = `${Math.round(p[i * 3] * 4000)},${Math.round(p[i * 3 + 1] * 4000)},${Math.round(p[i * 3 + 2] * 4000)}`; if (!key.has(k)) key.set(k, i); id[i] = key.get(k); }
  for (let i = 0; i < ix.length; i += 3) for (let j = 0; j < 3; j++) { const a = id[ix[i + j]], b = id[ix[i + (j + 1) % 3]]; nb[a].add(b); nb[b].add(a); }
  const w = new Float32Array(n), t = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const x = Math.abs(p0[i * 3]), y = p0[i * 3 + 1]; w[i] = ss(1, 1.1, y) * (1 - ss(1.42, 1.48, y)) * (1 - ss(.24, .32, x)); }
  for (let k = 0; k < 44; k++) { const f = k % 2 ? -.52 : .5; for (let i = 0; i < n; i++) { if (id[i] !== i || !w[i] || !nb[i].size) { t[i * 3] = p[i * 3]; t[i * 3 + 1] = p[i * 3 + 1]; t[i * 3 + 2] = p[i * 3 + 2]; continue; } for (let d = 0; d < 3; d++) { let s = 0; nb[i].forEach(j => s += p[j * 3 + d]); t[i * 3 + d] = p[i * 3 + d] + (s / nb[i].size - p[i * 3 + d]) * f * w[i]; } } for (let i = 0; i < n; i++) for (let d = 0; d < 3; d++) p[i * 3 + d] = t[id[i] * 3 + d]; }
}
// 模型静止时手臂贴着身体，腋下的面挤在一起，算不出干净的光影。先把手臂抬开，抹平并算好法线，再放回去
function opened(p, si, sw, n) {
  const a = rad(46), cs = Math.cos(a), sn = Math.sin(a), [X, Y] = REST.sh, m = [];
  for (let i = 0; i < n; i++) { let w = 0; for (let k = 0; k < 4; k++) if (ARM.has(si[i * 4 + k])) w += sw[i * 4 + k]; m.push([1 - w + w * cs, w * sn, w * (X - X * cs + Y * sn), w * (Y - X * sn - Y * cs), p[i * 3] < 0 ? -1 : 1]); }
  return { go(q) { m.forEach(([a, b, u, v, s], i) => { const x = q[i * 3] * s, y = q[i * 3 + 1]; q[i * 3] = s * (a * x - b * y + u); q[i * 3 + 1] = b * x + a * y + v; }); }, back(q, dir) { m.forEach(([a, b, u, v, s], i) => { const x = q[i * 3] * s - (dir ? 0 : u), y = q[i * 3 + 1] - (dir ? 0 : v), d = a * a + b * b; q[i * 3] = s * (a * x + b * y) / d; q[i * 3 + 1] = (a * y - b * x) / d; }); } };
}
const ARM = new Set([8, 9, 10, 14, 15, 16]);
const LIMB = /quad|hams|calf|shin|adduc|deltoid|upper_arm|forearm|iliop/;
const layer = o => { const m = o.material.clone(); m.onBeforeCompile = o.material.onBeforeCompile; m.customProgramCacheKey = o.material.customProgramCacheKey; m.colorWrite = false; const v = new THREE.SkinnedMesh(o.geometry, m); v.bind(skeleton, new THREE.Matrix4()); v.frustumCulled = false; v.receiveShadow = true; v.renderOrder = 4.4; o.renderOrder = 4.5; hill.add(v); veil.push(v); };
function build(d) {
  const p = Float32Array.from(d.p, v => v / 16000), w = d.w, n = p.length / 3, g = new THREE.BufferGeometry(), ix = d.i;
  const si = new Uint8Array(n * 4), sw = new Float32Array(n * 4), col = new Float32Array(n * 3); let lo = 9, hi = -9;
  for (let i = 0; i < n; i++) { let t = 0; for (let k = 0; k < 4; k++) { si[i * 4 + k] = w[i * 8 + k]; t += w[i * 8 + 4 + k]; } for (let k = 0; k < 4; k++) sw[i * 4 + k] = w[i * 8 + 4 + k] / t; lo = Math.min(lo, p[i * 3 + 1]); hi = Math.max(hi, p[i * 3 + 1]); }
  let op; if (d.kind === 'skin') { op = opened(p, si, sw, n); const p0 = p.slice(); op.go(p); relax(p, ix, n, p0); }
  g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); g.setIndex(new THREE.BufferAttribute(ix, 1)); g.computeVertexNormals(); if (op) { op.back(p); op.back(g.attributes.normal.array, 1); }
  if (d.kind !== 'skin') { // 凹处压暗，让骨缝和肌沟更清楚
    const nr = g.attributes.normal.array, cv = new Float32Array(n), ct = new Float32Array(n), a = C('#fff'), t = C('#f3e6d2'), c = C(), limb = LIMB.test(d.name);
    for (let i = 0; i < ix.length; i += 3) for (let j = 0; j < 3; j++) { const u = ix[i + j], v = ix[i + (j + 1) % 3], e = [0, 1, 2].map(k => p[v * 3 + k] - p[u * 3 + k]), l = Math.hypot(...e) || 1; cv[u] += (e[0] * nr[u * 3] + e[1] * nr[u * 3 + 1] + e[2] * nr[u * 3 + 2]) / l; ct[u]++; cv[v] -= (e[0] * nr[v * 3] + e[1] * nr[v * 3 + 1] + e[2] * nr[v * 3 + 2]) / l; ct[v]++; }
    for (let i = 0; i < n; i++) { const v = (p[i * 3 + 1] - lo) / (hi - lo), e = d.kind === 'mus' && limb ? Math.max(0, 1 - Math.min(v, 1 - v) / .15) : 0, ao = Math.min(1.08, Math.max(.42, 1 - 1.5 * cv[i] / (ct[i] || 1))); c.copy(a).lerp(t, e).multiplyScalar(ao); c.toArray(col, i * 3); }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  }
  let m = shell; if (d.kind === 'mus') { m = FIB(std({ transparent: true, vertexColors: true, roughness: .42, side: THREE.DoubleSide, envMapIntensity: .7 }), { flat: /chest|trap|rotator|shoulder/.test(d.name) }); mus[d.name] = { mat: m, g }; } else if (d.kind === 'bone') m = boneMat;
  const o = new THREE.SkinnedMesh(g, m); o.bind(skeleton, new THREE.Matrix4()); o.frustumCulled = false; o.castShadow = m === shell; /* 影子只由外形投，肌肉和骨骼在它里面，不用再投一遍 */ hill.add(o);
  if (d.kind === 'skin') { // 肌肉之间的筋膜底层：填住缝隙，不让骨头从背后漏出来
    const f = std({ transparent: true, color: '#b3796c', roughness: .6, envMapIntensity: .5 }); f.onBeforeCompile = s => { s.vertexShader = 'varying vec3 vRest;\n' + s.vertexShader.replace('#include <begin_vertex>', 'vRest=position;float back=smoothstep(.0,-.05,position.z)*smoothstep(.95,1.05,position.y);vec3 transformed=position-normal*(.021+.013*back);').replace('#include <project_vertex>', '#include <project_vertex>\n{vec4 q=mvPosition;q.xyz*=1.+.014/length(q.xyz);q=projectionMatrix*q;gl_Position.z=q.z/q.w*gl_Position.w;}'); s.fragmentShader = 'varying vec3 vRest;\n' + NOISE + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\nif(vRest.y>1.5||vRest.y<1.04||(abs(vRest.x)>.2&&vRest.y<.95)||(vRest.y>.41&&vRest.y<.5&&vRest.z>0.))discard;diffuseColor.rgb*=.72+.42*vn(vec2(vRest.y*320.+vRest.x*80.,vRest.x*24.));'); };
    const u = new THREE.SkinnedMesh(g, f); u.bind(skeleton, new THREE.Matrix4()); u.frustumCulled = false; u.receiveShadow = true; hill.add(u); parts.mus.push(u); layer(u);
  }
  if (d.kind === 'skin') { skin = o; o.renderOrder = 5; o.receiveShadow = true; } else { o.receiveShadow = true; parts[d.kind].push(o); if (d.kind === 'mus') layer(o); }
  if (d.kind === 'mus') { g.computeBoundingBox(); const c = g.boundingBox.getCenter(V()); let b = 1e9, k = 0; for (let i = 0; i < n; i++) { const q = (p[i * 3] - c.x) ** 2 + (p[i * 3 + 1] - c.y) ** 2 + (p[i * 3 + 2] - c.z) ** 2; if (q < b) { b = q; k = i; } } mus[d.name].v = k; }
}
const skinned = (g, i) => { const a = g.attributes, p = V().fromBufferAttribute(a.position, i), r = V(), t = V(); for (let k = 0; k < 4; k++) r.addScaledVector(t.copy(p).applyMatrix4(bones[a.skinIndex.array[i * 4 + k]].matrix), a.skinWeight.array[i * 4 + k]); return r; };

/* ---------- 受力与标记 ---------- */
const over = (c, o = 1) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthTest: false, depthWrite: false, fog: false, toneMapped: false });
const stick = (r, m, r2 = r) => { const g = new THREE.CylinderGeometry(r2, r, 1, 16); g.translate(0, .5, 0); const o = new THREE.Mesh(g, m); o.renderOrder = 20; o.matrixAutoUpdate = false; hill.add(o); return o; };
const tip = m => { const g = new THREE.ConeGeometry(.036, .1, 24); g.translate(0, .05, 0); const o = new THREE.Mesh(g, m); o.renderOrder = 21; o.matrixAutoUpdate = false; hill.add(o); return o; };
const between = (o, a, b, w = 1) => { const d = b.clone().sub(a), L = Math.max(.001, d.length()); o.matrix.makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.multiplyScalar(1 / L))).scale(V(w, L, w)).setPosition(a); };
const GOLD = '#ffcb52', gold = over(GOLD), halo = over(GOLD, .16), white = over('#ffffff'), hot = over('#ff5a36');
const stack = Array.from({ length: 4 }, () => [stick(.006, gold), stick(.022, halo)]), grf = [0, 1].map(() => [stick(.006, gold, .014), tip(gold)]), grav = [stick(.012, white, .004), tip(white)];
const dot = (r, m) => { const o = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 16), m); o.renderOrder = 22; hill.add(o); return o; };
const ring = m => { const o = new THREE.Mesh(new THREE.RingGeometry(.86, 1, 48), m); o.renderOrder = 22; hill.add(o); return o; };
const com = [dot(.022, white), ring(over('#fff', .9))], sky = over('#7fd4ff'), bar = stick(.012, sky), joints = Array.from({ length: 3 }, () => dot(.016, gold)), origin = Array.from({ length: 3 }, () => { const a = over('#ff5a36'), b = over('#ff5a36'); return { c: dot(.02, a), r: ring(b), a, b }; });
// 大腿转动：绕着大腿骨的一段弧线箭头。弧线在大腿前面，箭头指向膝盖被带过去的那一边
const spin = [0, 1].map(() => { const m = over('#ff5a36'), o = new THREE.Group(), R = .17, e = rad(22), a = new THREE.Mesh(new THREE.TorusGeometry(R, .011, 8, 40, rad(82)), m), g = new THREE.BufferGeometry(), at = (t, z) => [R * Math.cos(t), R * Math.sin(t), z]; m.side = THREE.DoubleSide; a.rotation.z = rad(-60); g.setAttribute('position', new THREE.Float32BufferAttribute([...at(e, -.06), ...at(e, .06), ...at(e + rad(36), 0)], 3)); const h = new THREE.Mesh(g, m); a.renderOrder = h.renderOrder = 22; o.add(a, h); o.matrixAutoUpdate = false; o.visible = false; hill.add(o); return { o, m }; });
const turnThigh = (i, g, to, on) => { const q = spin[i], ax = g.hip.clone().sub(g.knee).normalize(), f = g.sf.clone().addScaledVector(ax, -g.sf.dot(ax)).normalize(), v = V().crossVectors(ax, f); if (v.dot(to) < 0) v.negate(); q.o.visible = on > .02; q.m.opacity = on; q.o.matrix.makeBasis(f, v, V().crossVectors(f, v)).setPosition(g.hip.clone().lerp(g.knee, .55)); };
const arrow = ([s, t], a, dir, len) => { const b = a.clone().addScaledVector(dir, len); between(s, a, b); between(t, b, b.clone().add(dir)); };
const tagEls = {}; let tagNow = {}; const tag = (id, text, pos, cls) => { tagNow[id] = { text, pos, cls }; };

/* ---------- 镜头 ---------- */
const VIEWS = { front: [10, 1, 5.2], front34: [38, 5, 5], side: [90, 5, 5], back34: [148, 15, 5.2], back: [180, 16, 5.4], top: [178, 66, 5.4], legs: [6, 24, 5.2], chest: [-62, 7, 5], heel: [62, 8, 5], feet: [-40, 16, 5], sky: [-28, -2, 5] }; // chest 对着单板滑手的胸口，heel 看脚跟那一侧；右脚在前时左右对调
const eye = { az: 24, el: 10, r: 5, y: 0, vy: 0, vaz: 0, vel: 0, vr: 0 }, aim = V(0, .7, 0); let small = false, W = 1, H = 1, off = 0, left = 0, low = 1; // off：电脑上课程卡在右边用掉的宽度。low：人物能用的下沿，手机是课程卡上沿，电脑是播放条上沿
const roof = () => small ? 72 : H < 520 ? 48 : 64; // 顶上一行的高度
const level = () => LEVELS[S.lv], onBoard = (i = S.lv) => !!LEVELS[i].board, subs = c => c.faults || c.drills || c.tiers || c.fun, step = () => { const c = level().c[S.ch], s = subs(c); return s ? { ...c, ...s[S.fi] } : c; }; // tiers：同一个地形，按水平分几种滑法
let FOLD = false; const gaming = () => FOLD && !!window.__sky && !!level().funny && !window.__film && !still.matches; // 满天飞里教程收起来时，整屏是小游戏，见 sky.js
const mv = () => { if (gaming()) return RIDE.show; const c = level().c[S.ch]; return subs(c)?.[S.fi]?.mv ?? c.mv ?? level().mv ?? S.lv; }; // 画面用哪套动作：练习和分档滑法有自己的动作参数，其余跟着课程走
const chId = (i, l = level()) => l.c[i].fun ? 7 : l.c[i].drills ? 6 : i, chName = i => CHAPTERS[chId(i)]; // 上雪练习永远是最后一章，前面的章节还没做全时也叫对名字
const phases = () => step().ph || (MOVES[mv()].A && !onBoard() ? [...level().phases, ...level().phases] : level().phases); // 时间轴一圈里的阶段名
const FAR = [1, 1.05, 1.22, 1.36, 1.05, 1, 1.12, 1.4, 1.24, 1.1, 1.12, 1.08, 1.12]; MOVES.forEach((m, i) => { FAR[i] = m.far || FAR[i] || 1; }); // 弯越大、速度越快，镜头越远，能看到整个弯形
const kind = () => step().fault ? step().k || MOVES[mv()].err : '', bad = () => !!kind() && S.mode !== 'good', split = () => !!kind() && S.mode === 'both';
// 每一页镜头推近到正在讲的地方：分步时看那一个关节，讲肌肉时靠近一点，其余看全身
const CLOSE = { ankle: [.84, -.24], inankle: [.84, -.24], ffoot: [.86, -.22], rfoot: [.86, -.22], fknee: [.88, -.18], rknee: [.88, -.18], head: [.92, .1], chest: [.92, 0], cop: [.84, -.24], knee: [.86, -.2], inknee: [.86, -.2], thigh: [.88, -.16], outthigh: [.88, -.16], inthigh: [.86, -.2], hip: [.9, -.1], inhip: [.9, -.1] };
const near = () => { const c = step(); return stepping() ? CLOSE[c.seq[S.pg]].map((v, i) => i ? v * .4 : Math.max(.9, v)) : c.mus && !c.fault && onBoard() ? small ? [.8, -.16] : [.9, -.08] : c.mus && !c.fault ? small ? (m => [m.A && !m.wedge ? m.bump ? .74 : .68 : .84, m.lean > 58 ? -.42 : m.lean > 40 ? -.26 : -.04])(MOVES[mv()]) : [.88, -.08] : [c.zoom ? Math.max(c.zoom, small ? .85 : 0) : 1, c.y || 0]; };
function setView(k) { S.tour = null; S.view = k; const v = VIEWS[k]; let az = onBoard() && GOOFY ? -v[0] : v[0]; while (az - eye.az > 180) az -= 360; while (az - eye.az < -180) az += 360; S.goal = { az, el: k === 'front' && (MOVES[mv()].bump || MOVES[mv()].deep) ? 13 : k === 'front' && onBoard() && !MOVES[mv()].A ? 6 : k === 'front' && MOVES[mv()].A > 2.8 ? 7 : v[1], r: v[2] * FAR[mv()]  * (k === step().cam ? near()[0] : 1), y: k === step().cam ? near()[1] : 0 }; if (still.matches) { Object.assign(eye, S.goal); S.goal = null; } ui(); }
// 镜头远近：手机上按标题和课程卡之间露出的高度、以及屏幕宽度来定，卡片变高人物就跟着变小，始终完整可见
const fit = () => { if (window.__film) return 1; if (!small) { const hv = Math.max(120, low - roof()), w = W - off - left; return split() ? Math.max(.95 * H / hv, H / (1.6 * vw.half)) : Math.max(.84 * H / hv, H / (1.07 * w)); } const hv = Math.max(120, low - 72); return split() ? Math.max(.86 * H / hv, H / (290 * vw.half / 196)) : Math.max(.765 * H / hv, H / (420 * W / 393)); };
// 常见错误自动慢放：默认慢速，单独记速度，不影响其他步骤。接近出错的那一刻最慢，其余部分稍快
const spd = () => kind() ? S.fs ?? .2 : S.speed, setSpd = v => { if (kind()) S.fs = v; else S.speed = v; };
// 肌肉一节：一个弯里三段用力。带动、维持、放松
const flow = () => { const m = MOVES[mv()]; return m.bump ? 0 : m.A ? ['入弯：带动', '弯中：维持', '出弯：放松'] : m.spread ? ['推开：带动', '刹住：维持', '收回：放松'] : 0; }, flowAt = () => { const u = MOVES[mv()].A ? st.u : ((S.phase / (2 * PI)) % 1 + 1) % 1, w = MOVES[mv()].A ? [0, .36, .74] : [.2, .44, .76]; return u >= w[2] ? 2 : u >= w[1] ? 1 : u >= w[0] ? 0 : -1; }, flowRow = () => flow() ? `<div class="beats flow">${flow().map(x => `<span>${tr(x)}</span>`).join('')}</div>` : '';
const nearFault = per => { let d = (S.phase - step().at * PI) % per; if (d < 0) d += per; d = Math.min(d, per - d); return mix(.65, 1.7, ss(.12 * PI, .38 * PI, d)); };
const showFault = () => { S.drag = false; aimAt(step().at - (still.matches ? 0 : .2)); S.play = !still.matches; }; // 从出错前一点开始放
// 0 整个画面；1 左半边（错误）；2 右半边（正确）
let vw = { x: 0, w: 1, k: 1 };
const drop = () => window.__film ? 44 : H / 2 - (roof() + low) / 2;
function view(n) {
  if (!n) { vw = { x: 0, w: W, k: 1 }; cam.aspect = W / H; cam.setViewOffset(W, H, window.__film ? -40 : (off - left) / 2, drop(), W, H); }
  else {
    const half = (W - off - left) / 2, wA = left + half, w = n === 1 ? wA : W - wA; vw = { x: n === 1 ? 0 : wA, w, half };
    cam.aspect = w / H; cam.setViewOffset(w, H, n === 1 ? -left / 2 : (w - half) / 2, drop(), w, H);
  }
  cam.updateProjectionMatrix();
}
// 竖着的显示器：文字在下、人物在上，中间的分界固定，翻页时人物不跳；文字太长才往上让
const floor = () => { const y = Math.min(Math.max(H * .5, Math.min(H * .66, H - 640)), $('card').offsetTop - 10); $('app').style.setProperty('--floor', H - y + 'px'); return y; };
function size() {
  small = phone.matches; const r = gl.getBoundingClientRect(); W = r.width; H = r.height; off = left = 0; if (gaming()) low = H - 215; else if (!small && !window.__film && !upright.matches) { left = $('card').offsetLeft + $('card').offsetWidth * .92; off = W >= 1160 ? 90 : 20; } if (!small && !gaming()) low = upright.matches && !window.__film ? floor() : $('track').offsetTop + 10; // 时间轴上沿
  sharp(true);
  R3.setSize(W, H, false); view(0);
}
// 双指只用来拉近人物，不放大整个网页。Android 靠 touch-action；iOS Safari 不理会 user-scalable=no，要用 preventDefault 停掉它的 gesture 动作。电脑触控板不受影响
if (matchMedia('(pointer:coarse)').matches) ['gesturestart', 'gesturechange'].forEach(n => document.addEventListener(n, e => e.preventDefault(), { passive: false }));
const ptr = new Map(); let pinch = 0;
gl.onpointerdown = e => { ptr.set(e.pointerId, e); gl.setPointerCapture(e.pointerId); S.goal = S.tour = null; };
gl.onpointermove = e => {
  const o = ptr.get(e.pointerId); if (!o) return; ptr.set(e.pointerId, e); const q = [...ptr.values()];
  if (q.length === 1) { eye.az -= (e.clientX - o.clientX) * .4; eye.el = Math.min(80, Math.max(-2, eye.el + (e.clientY - o.clientY) * .3)); if (S.view) { S.view = ''; ui(); } }
  else { const d = Math.hypot(q[0].clientX - q[1].clientX, q[0].clientY - q[1].clientY); if (pinch) eye.r = Math.min(14, Math.max(1.4, eye.r * pinch / d)); pinch = d; }
};
gl.onpointerup = gl.onpointercancel = e => { ptr.delete(e.pointerId); pinch = 0; };
gl.addEventListener('wheel', e => { e.preventDefault(); S.goal = S.tour = null; eye.r = Math.min(14, Math.max(1.4, eye.r * Math.exp(e.deltaY * .001))); }, { passive: false });

/* ---------- 每帧 ---------- */
let st, plantedFor = -1;
const ENV0 = .45, ENV1 = 2.2; let envNow = 1;
function mood() {
  const k = S.deep, e = k * k * (3 - 2 * k); for (const c in now) if (/top|mid|hor|glow|haze/.test(c)) now[c].lerpVectors(M0[c], M1[c], e); else for (const i of 'xyz') now[c][i] = mix(M0[c][i] ** .45, M1[c][i] ** .45, e) ** (1 / .45); // 按眼睛看到的明暗均匀变暗
  { const s = e > .5 ? mix(ENV1, 1, e * 2 - 1) : mix(1, ENV0, e * 2); if (s !== envNow) { envNow = s; lit.forEach(([m, v]) => m.envMapIntensity = v * s); } } // 环境光中途要换一张图，换的那一刻两张一样亮
  skyU.dk.value = e; scene.environment = envs[e > .5 ? 1 : 0]; scene.fog.color.setRGB(now.haze.x, now.haze.y, now.haze.z, THREE.LinearSRGBColorSpace);
  setC(hemi.color, now.sky); setC(hemi.groundColor, now.ground); hemi.intensity = mix(.66, .8, e); setC(sun.color, now.sun); sun.intensity = mix(2.25, 1.5, e); setC(rim.color, now.rim); rim.intensity = mix(1.1, 1.5, e); key.intensity = mix(.12, .85, e);
  tiles.forEach(t => setC(t.userData.snow.color, now.snow)); [patch, lane].forEach(t => t && setC(t.material.color, now.snow)); [clod, prints].forEach(o => { setC(o.material.color, now.snow); setC(o.material.emissive, now.haze); }); R3.toneMappingExposure = mix(.74, 1.05, e);
}
function pose(ew) {
  ewNow = ew;
  const sl = SLOPE[mv()]; hill.rotation.x = sl; hill.updateMatrixWorld(); if (plantedFor !== sl) { tiles.plant(sl); plantedFor = sl; }
  st = solve(mv(), S.phase, ew, sl); const m = st.m, L = S.layers, x = S.deep, xe = ss(0, .85, x), inside = x > 0, ghost = xe > .9; // ghost：外形几乎看不见了才换画法，头盔和雪鞋不会一下子被身体盖住
  st.bones.forEach((b, i) => { bones[i].matrix.copy(b); bones[i].matrixWorldNeedsUpdate = true; }); hat.matrix.copy(st.bones[4]);
  xr.value = xe; shell.depthWrite = !ghost; { const d = ghost ? THREE.FrontSide : THREE.DoubleSide; if (shell.side !== d) { shell.side = d; shell.needsUpdate = true; } }
  fades.forEach(([m, lo]) => { m.opacity = mix(1, lo, xe); m.depthWrite = !ghost; });
  { const a = ss(0, 1, S.peel), on = inside && a > 0; parts.mus.forEach(o => { o.visible = on; o.material.opacity = a; }); veil.forEach(o => o.visible = on && a < 1); } parts.bone.forEach(o => o.visible = inside); push.value = .024 * ss(0, 1, S.peel);
  const lo = C('#c98a7c'), hi = C('#ff2f16'); for (const k in mus) { const v = Math.min(1, Math.max(0, (effort(k, st) - .2) / .6)); mus[k].mat.color.copy(lo).lerp(hi, v); mus[k].mat.emissive.set('#ff2408').multiplyScalar(Math.max(0, v - .4) * .28); }
  st.legs.forEach((g, i) => {
    const k = kit[i]; k.foot.matrix.copy(g.ski).setPosition(g.ankle); k.cuff.matrix.copy(g.cuff).setPosition(g.ankle);
    if (!m.board) bendSki(k.ski.geometry, g.flexF, g.flexB);
    const fa = g.wrist.clone().sub(g.elbow).normalize(), gb = basis(g.pole.clone().negate(), fa); k.pole.visible = !g.bare; k.pole.matrix.copy(gb).setPosition(g.hand); k.glove.matrix.copy(gb).setPosition(g.hand); k.glove.visible = !g.grip; k.open.visible = !!g.grip; k.mitten.set(!!m.board); if (g.grip) handPose(k, g); k.gaunt.matrix.copy(basis(fa.clone().negate(), V(0, 0, 1))).setPosition(g.wrist.clone().addScaledVector(fa, .02));
  });
  seatBoard(!!m.board);
  // 循环滚动的雪坡
  const z0 = st.path.z, hy = m.bump ? (x, z) => bumpAt(m, x, z + z0) : () => 0; terrain(m); tiles.forEach(t => { const o = -(((z0 % TILE) + TILE) % TILE) + t.userData.k * TILE + TILE / 2; t.position.z = o; t.userData.off.value = o; });
  const ds = Math.hypot(m.A, m.wave / (2 * PI)); snow.U.gild.value = L.force ? 1 : 0; snow.seat(st.legs); snow.update(mv(), m, ew, S.phase, z0, (st.legs[0].base.x + st.legs[1].base.x) / 2, ew === NONE ? 1 : 0);
  // 飞雪：每一粒在压雪的瞬间从板刃离开，之后留在原地下落。压力越大，飞得越高、颗粒越大、数量越多
  const vF = ds * PI / m.half, hard = m.board ? (m.deep ? 1.7 : 1) : m.A ? (m.wedge ? .5 : m.wave > 18.8 && !m.carve || m.christie ? .8 : m.deep ? 1.7 : 1) : .55, live = m.board ? 1 : m.A ? .35 + .83 * st.outer.share : 1;
  spray.forEach((sp, n) => {
    if (n === 2) sp.material.size = m.deep ? .75 : .46;
    const p = sp.geometry.attributes.position, c = sp.geometry.attributes.color, { r: R, T, grav: G, up, wide, min, op } = sp.userData, P = T * PI / m.half;
    R.forEach((r, i) => {
      if (i > R.length * thin) { p.setXYZ(i, 0, -9, 0); if (n === 1) put(i, 0, -9, 0, 0, 0); return; }
      const cyc = S.phase / P + r[0], cn = Math.floor(cyc), f = cyc - cn, q = S.phase - f * P, h1 = (r[1] + cn * .618) % 1, h2 = (r[2] + cn * .414) % 1, h3 = Math.abs((r[3] + cn * .732) % 1), pr = press(m, q) * hard * live, sq = shOf(m, q);
      if (h3 * .9 + min > pr) { p.setXYZ(i, 0, -9, 0); if (n === 1) put(i, 0, -9, 0, 0, 0); return; }
      if (m.board) { // 单板：雪从咬着雪的那条边飞出去，飞向托力的反方向
        const a = pathAt(m, q), B = rideAt(m, q), t = f * T, dr = (1 - Math.exp(-2.2 * t)) / 2.2, k = -B.side, along = (Math.abs(h1) * 2 - 1) * .62, sp = (.3 + .7 * B.slip) * vF * .75 * dr, far = pr * (.3 + wide * Math.abs(h2) * (.5 + .5 * B.slip)) * dr, w = -k * .115, y0 = m.deep ? m.deep * .8 : m.bump ? hy(a.x, a.z - z0) : 0, y = .02 + pr * up * (m.deep ? 1.35 : 1) * (.25 + h3) * dr - G * t * t / 2, X = a.x + B.fx * along + B.tx * (w + k * far) + Math.sin(a.h) * sp, Z = a.z - z0 + B.fz * along + B.tz * (w + k * far) + Math.cos(a.h) * sp;
        if (y < 0) { p.setXYZ(i, 0, -9, 0); if (n === 1) put(i, 0, -9, 0, 0, 0); return; } if (n === 1) { put(i, X, y + y0, Z, (.005 + .019 * Math.abs(h2) ** 2.5) * (.5 + .5 * pr), r[1] + f * 1.5); return; }
        p.setXYZ(i, X, y + y0, Z); const sh = n === 2 ? 1.25 : r[3] * 7 % 1 < .45 ? .55 : 1.15; c.setXYZW(i, sh * .86, sh * .93, sh * 1.04, op * (m.deep && n === 2 ? 1.15 * (1 - .75 * x) : 1) * (1 - f * f) * Math.min(1, f * 12) * mix(1, .6, x)); return;
      }
      const a = pathAt(m, q), s = m.A ? (r[3] < .82 ? Math.sign(sq) : -Math.sign(sq)) : i % 2 ? 1 : -1, w = wideOf(m, q, ew), side = m.A ? Math.sign(sq) : s, t = f * T, dr = (1 - Math.exp(-2.2 * t)) / 2.2, sn = Math.sin(a.h), cs = Math.cos(a.h);
      const al = -.72 + Math.abs(h1) * 1.25 + vF * .8 * dr, up2 = m.deep ? 1.35 : 1, la = s * w + side * (.03 + (m.deep ? .12 : 0) + pr * (.3 + wide * Math.abs(h2)) * dr), y = .02 + pr * up * up2 * (.25 + h3) * dr - G * t * t / 2, y0 = m.deep ? m.deep * .8 : m.bump ? hy(a.x + cs * s * w, a.z - z0 - sn * s * w) : 0;
      if (y < 0) { p.setXYZ(i, 0, -9, 0); if (n === 1) put(i, 0, -9, 0, 0, 0); return; }
      if (n === 1) { put(i, a.x + cs * la + sn * al, y + y0, a.z - z0 - sn * la + cs * al, (.005 + .019 * Math.abs(h2) ** 2.5) * (.5 + .5 * pr), r[1] + f * 1.5); return; }
      p.setXYZ(i, a.x + cs * la + sn * al, y + y0, a.z - z0 - sn * la + cs * al); const sh = n === 2 ? 1.25 : r[3] * 7 % 1 < .45 ? .55 : 1.15; c.setXYZW(i, sh * .86, sh * .93, sh * 1.04, op * (m.deep && n === 2 ? 1.15 * (1 - .75 * x) : 1) * (1 - f * f) * Math.min(1, f * 12) * mix(1, .6, x));
    }); p.needsUpdate = c.needsUpdate = true;
  });
  { // 落在雪沿上的碎雪，按雪面位置固定，不跟着人走
    const D = .035 / ds * 2, b0 = Math.floor(S.phase / D);
    for (let i = 0; i < 900; i++) {
      const b = b0 - (i >> 1), e = i & 1 ? 1 : -1, q = (b + hash(b * 2 + e)) * D, back = S.phase - q, pr = press(m, q) * hard, sq = shOf(m, q), a = pathAt(m, q), u = hash(b * 3.3 + e), v = hash(b * 7.1 + e * 5), far = m.A ? ss(-.3, .5, sq * e) : 1; let k = pr * (.35 + .65 * far) - v * .55;
      if (back < 0 || k <= 0) { put(i + 320, 0, -9, 0, 0, 0); continue; }
      if (m.board) { const B = rideAt(m, q), k = e * (B.side * e < 0 ? 1 : .8), al = (u - .5) * 1.1 * B.slip, la = k * (.13 + (v * 3 % 1) ** 2 * (.06 + .28 * pr)), z = (.005 + .016 * hash(b * 5.9 + e) ** 3) * ss(0, .3, pr * (e * B.side < 0 ? 1 : .3) - v * .5 + .1) * (1 - ss(300, 440, i >> 1)), X = a.x + B.fx * al + B.tx * la, Z = a.z - z0 + B.fz * al + B.tz * la; put(i + 320, X, z * .4 + .01 * pr + (m.deep || hy(X, Z)), Z, z, u); continue; }
      const o = Math.abs(sq), s = m.A ? (hash(b * 1.7) < .5 ? 1 : -1) : e, hw = .02 + HALF * Math.sin(Math.abs(slipAt(m, q, s, ew))), la = s * wideOf(m, q, ew) + e * ((m.deep ? .3 : hw) + .02 + (u * 2 % 1) ** 2 * (.08 + .3 * pr * far)), z = (.005 + .017 * hash(b * 5.9 + e) ** 3) * ss(0, .3, k + .1) * (1 - ss(300, 440, i >> 1));
      const cx = a.x + Math.cos(a.h) * la, cz = a.z - z0 - Math.sin(a.h) * la; put(i + 320, cx, z * .4 + .012 * pr + (m.deep || hy(cx, cz)), cz, z, u);
    }
    // 点杖：雪托压出的圆印和杖尖的小孔留在雪上，触雪时带起一点碎雪
    const pm = m.plant ? holesOf(mv(), ew) : null, first = Math.ceil((S.phase + .3) / PI) - 1;
    for (let i = 0; i < 12; i++) {
      const k = first - i, h = pm && pm[((k % 2) + 2) % 2], ph = k * PI, u = S.phase - ph - (h ? h.u : 0); CP.set(0, -9, 0); let g = 0, gr = 0; const sec = m.half / PI;
      if (h && u >= 0 && k > -40) { const old = 1 - ss(8, 11, i); CP.set(h.x, .004 + h.y + (m.deep ? .1 : 0), h.z + pathAt(m, ph + h.u).z - z0); g = (.35 + .65 * ss(0, .025, u * sec)) * old; gr = ss(0, h.off, u) * old; }
      if (m.deep) gr = 0; CM.compose(CP, CQ.identity(), CS.set(gr, gr, gr));  prints.setMatrixAt(i, CM); CM.compose(CP, CQ, m.deep ? CS : CS.set(g, g, g)); holes.setMatrixAt(i, CM);
      if (i < 2) for (let j = 0; j < 12; j++) { // 杖尖几乎竖直拔出，只把洞口的雪带起一点：向上不超过 3 厘米，杖身前倾，所以略偏向滑行的反方向，落在洞边
        const t = h ? (u - h.off) * sec - .02 * hash(j + 5) : -1, a = j * 2.4, w = hash(j), hd = h ? pathAt(m, ph + h.u + h.off).h : 0, r = .014 + t * .16 * w, bk = -t * .22 * hash(j + 21), y = .004 + t * (.3 + .42 * hash(j + 40)) - 4.9 * t * t;
        put(1220 + i * 12 + j, CP.x + Math.cos(a) * r + Math.sin(hd) * bk, g && t > 0 ? (y > .003 ? y : u * sec < 6 ? .003 : -9) + CP.y - .004 : -9, CP.z + Math.sin(a) * r + Math.cos(hd) * bk, .003 + .005 * hash(j + 80) ** 2, hash(j + 9)); }
    } if ((m.hands === 'drag' || m.touch) && snow.ok) { // 杖尖或手拖着雪：身后跳起一点碎雪，落在痕迹边上
      const T = contactOf(mv(), ''), P = .3 * PI / m.half; for (let j = 0; j < 24; j++) {
        const cyc = S.phase / P + hash(j + 3), n = Math.floor(cyc), f = cyc - n, q = (S.phase - f * P) / (2 * PI), k = Math.floor(q), i = (q - k) * T.N, a = T.tips[j % 2], u = Math.floor(i) % T.N, v = (u + 1) % T.N, p = a[u].clone(); if (v) p.lerp(a[v], i % 1); if (m.touch && p.y < .5) { put(1220 + j, 0, -9, 0, 0, 0); continue; } const h1 = hash(j * 3.1 + n), t = f * .3;
        put(1220 + j, p.x + (h1 - .5) * (.02 + t * .3), Math.max(.004, .006 + t * (.35 + .4 * hash(j + n * 1.7)) - 4.9 * t * t), p.z + k * T.L - z0 + t * .5 * hash(j + n * 2.3), .003 + .006 * hash(j * 1.9 + n) ** 2, h1); }
    }
    prints.instanceMatrix.needsUpdate = holes.instanceMatrix.needsUpdate = true;
    clod.instanceMatrix.needsUpdate = true;
  }
  { const p = flakes.geometry.attributes.position, t = time.value; flakes.userData.forEach((r, i) => p.setXYZ(i, st.root.x + (r[0] - .5) * 9 + Math.sin(t * .4 + i) * .2, ((r[1] - t * .035 * (1 + r[3])) % 1 + 1) % 1 * 3.6, (((r[2] * 9 - z0 * .9) % 9) + 9) % 9 - 4.5)); p.needsUpdate = true; flakes.material.opacity = .55; }
  marks();
}
let marksBad = false;
// 单板的课里 _l 是前腿、_r 是后腿；右脚在前时，前腿是右腿
const own = k => onBoard() && GOOFY ? k.replace(/_[lr]$/, x => x === '_l' ? '_r' : '_l') : k, muscle = k => tr(k.endsWith('_l') ? onBoard() ? '前腿' : '左' : k.endsWith('_r') ? onBoard() ? '后腿' : '右' : '') + (lang === 'en' && onBoard() && /_[lr]$/.test(k) ? ' ' : '') + NAMES[k.replace(/_[lr]$/, '')];
function marks() {
  tagNow = {}; spin.forEach(q => q.o.visible = false); const c = step(), L = S.layers, F = !!L.force, o = st.outer, isLine = chId(S.ch) === 3 && !F, isStack = isLine || F, down = V(0, -1, 0).applyAxisAngle(V(1, 0, 0), -SLOPE[mv()]), face = q => q.quaternion.copy(hill.quaternion).invert().multiply(cam.quaternion);
  const lr = k => st.legs[1][k].clone().lerp(st.legs[0][k], st.m.board ? .5 : st.m.A ? st.W : 1), ft = st.legs.find(g => g.front) || o, rr = st.legs.find(g => g !== ft), chain = { thigh: lr('hip').lerp(lr('knee'), .55), outthigh: o.hip.clone().lerp(o.knee, .55), inthigh: st.inner.hip.clone().lerp(st.inner.knee, .55), cop: lr('cop'), ankle: lr('ankle'), knee: lr('knee'), hip: lr('hip'), ffoot: ft.ankle, rfoot: rr.ankle, fknee: ft.knee, rknee: rr.knee, chest: st.legs[0].shoulder.clone().lerp(st.legs[1].shoulder, .5), head: st.legs[0].shoulder.clone().lerp(st.legs[1].shoulder, .5).add(V(0, .2, 0)) }, inHip = st.legs[0].hip.clone().lerp(st.legs[1].hip, st.W), inKnee = st.legs[0].knee.clone().lerp(st.legs[1].knee, st.W), inAnkle = st.legs[0].ankle.clone().lerp(st.legs[1].ankle, st.W), midS = st.legs[0].shoulder.clone().lerp(st.legs[1].shoulder, .5), pts = [chain.cop, chain.ankle, chain.knee, chain.hip, isLine ? st.m.A && !st.m.board ? o.shoulder : midS : st.com];
  // 骨骼一节：对齐线从雪板往上长，经过踝、膝、髋，再到肩膀；肩线单独一条，看得出上身在髋处折回来
  const grown = i => isLine ? Math.min(1, Math.max(0, S.grow * 5.2 - i)) : 1;
  stack.forEach((s, i) => s.forEach((q, j) => { const g = grown(i); q.visible = isStack && g > 0; if (j === 0) q.material = isLine && i === 3 ? sky : gold; q.visible &&= !(isLine && i === 3 && j); between(q, pts[i], pts[i].clone().lerp(pts[i + 1], Math.max(.001, g)), isLine && !j ? 2 : 1); })); joints.forEach((j, i) => { j.visible = isStack && grown(i) === 1; j.scale.setScalar(isLine ? 1.6 : 1); j.position.copy(pts[i + 1]); });
  { const g = grown(4), a = st.legs[0].shoulder, b = st.legs[1].shoulder; bar.visible = isLine && g > 0; between(bar, midS.clone().lerp(a, Math.max(.001, g)), midS.clone().lerp(b, Math.max(.001, g))); }
  com.forEach(q => { q.visible = F; q.position.copy(st.com); }); com[1].scale.setScalar(.055); face(com[1]); grav.forEach(g => g.visible = F); arrow(grav, st.com, down, .42);
  st.legs.forEach((g, i) => { grf[i].forEach(q => q.visible = F); arrow(grf[i], g.cop, st.com.clone().sub(g.cop).normalize(), .08 + (st.m.board ? .8 : .6) * g.share * st.load); if (F) tag('g' + i, `${tr(st.m.board ? g.front ? '前脚' : '后脚' : st.m.A ? (g === o ? '外侧' : '内侧') : i ? '右脚' : '左脚')} ${Math.round(g.share * 100)}%`, g.cop, 'force'); });
  if (F) tag('com', tr('重心'), st.com); if (F) tag('gr', tr('重力'), st.com.clone().addScaledVector(down, .5));
  if (isLine) [['ski', '雪板'], ['ank', '踝'], ['knee', '膝'], ['hip', '髋'], ['sho', '肩']].forEach(([k, n], i) => { if (i ? grown(i - 1) === 1 : S.grow > 0) tag(k, tr(n), pts[i]); });
  const n = c.seq ? c.seq.length : 0, per = perOf(st.m), pos0 = S.loop ? turnPos() : 0, u = S.loop ? Math.min(1, pos0 / (S.loop[1] - S.loop[0])) : 1, off = S.loop ? 1 - ss(per - .5, per - .1, pos0) : 1; S.at = -1;
  origin.forEach((q, i) => { const s = c.seq && c.seq[i]; q.c.visible = q.r.visible = !!s && (S.pg >= n || i <= S.pg); if (!q.c.visible) return; const k = stepAt(c, i), on = S.pg < i ? 0 : ss(k, k + .06, u) * off, pos = s === 'inhip' ? inHip : s === 'inknee' ? inKnee : s === 'inankle' ? inAnkle : chain[s]; if (on > .5) S.at = i; q.a.opacity = (.25 + .75 * on) * mix(.3, 1, off); q.b.opacity = on * (1 - ss(k, k + .3, u)) ; q.c.position.copy(pos); q.r.position.copy(pos); q.r.scale.setScalar(.03 + .16 * ss(k, k + .3, u)); face(q.r); if (s.endsWith('thigh')) { q.r.visible = false; const now = on * (S.pg >= n || i === S.pg ? 1 : .35); st.legs.forEach((g, j) => { if (s === 'outthigh' && g !== o || s === 'inthigh' && g === o) return; const to = st.m.A ? st.inner.knee.clone().sub(o.knee) : st.legs[1 - j].knee.clone().sub(g.knee); turnThigh(j, g, to, now); }); } tag('s' + i, c.say[i], pos, on > .5 && (S.pg >= n || i === S.pg) ? 'hot' : 'dim'); });
  if (c.fault && marksBad) { const k = kind(), tips = st.legs.map(g => g.base.clone().addScaledVector(g.sf, .8)), tails = st.legs.map(g => g.base.clone().addScaledVector(g.sf, -.7)), p = { back: st.com, rotate: st.legs[1].shoulder, aframe: st.inner.knee, bank: st.inner.shoulder, inside: st.inner.cop, vski: tips[0].clone().lerp(tips[1], .5), stem: tails[st.legs.indexOf(o)], hipback: o.hip, pivot: tips[0].clone().lerp(tips[1], .5).lerp(tails[0], .8), flat: o.cop, park: o.knee, follow: st.legs[0].shoulder.clone().lerp(st.legs[1].shoulder, .5), popup: o.knee, arms: st.legs[1].hand, stiff: o.knee, bow: st.legs[0].shoulder.clone().lerp(st.legs[1].shoulder, .5), split: tips[0].clone().lerp(tips[1], .5), side: st.legs[0].cop, cross: tips[0].clone().lerp(tips[1], .5), loose: st.legs[0].knee, pinch: st.legs[0].knee.clone().lerp(st.legs[1].knee, .5), huge: tails[0].clone().lerp(tails[1], .5), block: st.inner.cop, noroll: st.inner.knee, lag: tips[0].clone().lerp(tips[1], .5).lerp(st.outer.cop, .5), brake: tails[0].clone().lerp(tails[1], .5), dump: st.inner.hip, late: tails[st.legs.indexOf(st.inner)], lift: st.inner.cop, single: o.cop, bback: rr.hip, bbow: chain.chest, bstiff: chain.knee, bswing: ft.hand, bcatch: st.contact, btail: rr.sole, bskid: rr.sole, breach: st.psi > 0 ? ft.hand : rr.hand, bpop: chain.hip, blook: chain.head, bfollow: chain.chest, bhill: chain.hip, bbrake: rr.sole, bflat: rr.sole, bnose: ft.hip, brun: ft.sole, bpinch: chain.knee, bpark: chain.chest }[k]; tag('f', c.fault, p, 'bad'); if (k === 'back') delete tagNow.com; }
  if (L.mus && c.mus) c.mus.forEach(k => { const a = own(k), q = mus[a]; if (q) tag(k, muscle(k), skinned(q.g, q.v), effort(a, st) > .55 ? 'hot' : ''); });
}
function drawTags() {
  for (const k in tagEls) if (!tagNow[k]) { tagEls[k].remove(); delete tagEls[k]; }
  const dark = document.body.classList.contains('deep'), box = [], pj = v => { const p = hill.localToWorld(v.clone()).project(cam); return [(p.x + 1) / 2 * vw.w, (1 - p.y) / 2 * H]; }, [cx] = pj(st.com); let ln = '';
  const list = Object.entries(tagNow).map(([k, t]) => { const [x, y] = pj(t.pos); return { k, t, x, y }; }).sort((a, b) => a.y - b.y), gap = small ? 34 : 64;
  list.sort((a, b) => (b.k === 'f' && split()) - (a.k === 'f' && split())).forEach(({ k, t, x, y }) => {
    let e = tagEls[k]; if (!e) { e = tagEls[k] = document.createElement('div'); $('tags').append(e); e.born = performance.now(); if (!still.matches) e.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 420, delay: 180, fill: 'backwards' }); } if (e.textContent !== t.text) { e.textContent = t.text; e.w = 0; } if (e.className !== (t.cls || '') || e.dark !== dark) { e.className = t.cls || ''; e.dark = dark; e.w = 0; } if (!e.w) { e.w = e.offsetWidth; e.h = e.offsetHeight; }
    let right = x >= cx; const lim = split() ? vw.w - 4 : W - off - 8; let px = right ? x + gap : x - gap - e.w, py = y - e.h / 2 - 12; px = Math.min(lim - e.w, Math.max(small ? 6 : 16, px));
    if (k === 'f') { // 错误写在课程卡的标题里，画面只圈出位置，不挡人
      e.style.visibility = 'hidden'; ln += `<circle class="bad" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="15"/>`; return;
    } e.style.visibility = '';
    if (!split()) py = Math.max(roof(), py); const y0 = py, room = () => { for (let i = 0; i < 9; i++) { const b = box.find(b => px < b[0] + b[2] + 6 && px + e.w + 6 > b[0] && py < b[1] + b[3] + 3 && py + e.h + 3 > b[1]); if (!b) break; py = b[1] + b[3] + 4; } }; room();
    if (py + e.h > low - 2) { const p1 = px, y1 = py; right = !right; px = Math.min(lim - e.w, Math.max(6, right ? x + gap : x - gap - e.w)); py = Math.min(y0, low - e.h - 6); room(); if (py >= y1) { right = !right; px = p1; py = y1; } } // 手机上这一边排不下、会被课程卡挡住时，换到另一边
    box.push([px, py, e.w, e.h]);
    e.style.transform = `translate(${px.toFixed(1)}px,${py.toFixed(1)}px)`; const ex = right ? px - 3 : px + e.w + 3, ey = py + e.h / 2; ln += `<path class="${t.cls || ''}" opacity="${still.matches ? 1 : ss(180, 600, performance.now() - e.born).toFixed(2)}" d="M${x.toFixed(1)} ${y.toFixed(1)}L${(right ? ex - 12 : ex + 12).toFixed(1)} ${ey.toFixed(1)}H${ex.toFixed(1)}"/>`;
  }); $('lines').innerHTML = ln;
}
function look(dt) {
  if (S.tour && dt && (S.peel > 0 || S.to != null && Math.abs(S.to - S.phase) > .08)) S.grow = 0; else if (S.tour && dt) { const g = S.tour; g.t += dt; S.grow = Math.min(1, g.t / 2.6); if (g.t > 4) { S.tour = null; if (g.then) setView(g.then); } } else if (!S.tour) S.grow = 1; // 定住的一页：从正面看，对齐线一节一节画出来
  if (S.goal) { let done = true; for (const q of ['az', 'el', 'r', 'y']) if (S.goal[q] != null) done = (dt ? spring(eye, q, 'v' + q, S.goal[q], q === 'r' ? 3.2 : 3, dt) : true) && done; if (done) S.goal = null; } else eye.vaz = eye.vel = eye.vr = eye.vy = 0;
  const tgt = hill.localToWorld(st.m.show ? V(0, FLY.look, 0) : V(st.root.x, .68 + (eye.y || 0) + (st.m.funny ? Math.max(0, st.com.y - 1.05) * .85 : 0), 0).addScaledVector(st.l, -Math.sin(st.comLean) * .45)); if (st.m.show) aim.copy(tgt); else aim.lerp(tgt, dt ? 1 - Math.exp(-dt * 12) : 1);
  const a = rad(eye.az), e = rad(eye.el); cam.position.set(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)).multiplyScalar(eye.r * fit()).add(aim);
  const g = -Math.tan(SLOPE[mv()]) * cam.position.z + .3; if (cam.position.y < g) cam.position.y = g; { const a = Math.abs(cam.position.x), t = Math.max(0, Math.min(1, (a - 9) / 7)), h = -Math.tan(SLOPE[mv()]) * cam.position.z + t * t * (3 - 2 * t) * 1.05 + Math.max(0, a - 16) * .05 + .5; if (cam.position.y < h && a > 9) cam.position.y += (h - cam.position.y) * ss(0, .3, t); } cam.lookAt(aim); cam.updateMatrixWorld(); eyeAt.value.copy(cam.position); seeAt.value.copy(aim);
  sun.target.position.copy(tgt); sun.position.copy(tgt).addScaledVector(SUN, 9); rim.target.position.copy(tgt); const v = V().subVectors(tgt, cam.position).setY(0).normalize(); rim.position.copy(tgt).addScaledVector(v, 5).add(V(-v.z * 3.4, 3.4, v.x * 3.4)); key.target.position.copy(tgt); key.position.copy(cam.position).add(V(0, 1.2, 0)); dome.position.copy(cam.position);
  const q = new THREE.Matrix4().multiplyMatrices(cam.matrixWorldInverse, hill.matrixWorld); upV.value.set(0, 1, 0).transformDirection(q); tanV.value.set(1, 0, 0).transformDirection(q); fwdV.value.set(0, 0, 1).transformDirection(q);
}
const spring = (o, k, vk, to, w, dt) => { const n = Math.max(1, Math.ceil(dt / .008)), h = dt / n; for (let i = 0; i < n; i++) { o[vk] += (w * w * (to - o[k]) - 2 * w * o[vk]) * h; o[k] += o[vk] * h; } if (Math.abs(to - o[k]) < .0008 && Math.abs(o[vk]) < .004) { o[k] = to; o[vk] = 0; return true; } return false; }; // 临界阻尼
const turnPos = () => { const per = perOf(MOVES[mv()]), u = (S.phase - S.loop[0]) % per; return u < 0 ? u + per : u; }; // 从“开始处”算起，在这个弯里走了多少
// “从哪开始”一步一页：每页只放这一步的动作，放完停住；最后一页连起来循环
const stepAt = (c, i) => i >= c.seq.length ? 1 : c.when ? c.when[i] : i * .3, stepsOf = c => c.seq ? c.seq.length + 1 : 1, pagesOf = c => c.tiers ? c.tiers.length : stepsOf(c), stepping = () => !!step().seq && S.pg < step().seq.length;
function playStep(first) { // 从上一步停下的地方接着放；first 表示先回到第一步的起点
  const c = step(), i = S.pg, at = k => (c.from + (c.till - c.from) * k) * PI, base = 2 * PI * Math.round((S.phase - at(i ? stepAt(c, i) : 0)) / (2 * PI)), a = base + at(i ? stepAt(c, i) : 0), b = base + at(stepAt(c, i + 1));
  S.drag = false; S.to = null; S.pv = 0; if (still.matches) { S.phase = b; S.seg = null; S.play = false; return; }
  if (first) S.phase = a; else S.to = a; S.seg = { a, b, t: 0, dur: Math.min(4, Math.max(1.7, (b - a) * MOVES[mv()].half / PI / .3)) }; S.play = true;
}
let hold = 0, last = 0, slowN = 0, slowT = 0, slowRun = 0, ease = 0, still0 = 0, ratio = 0;
// 清晰度：手机屏幕小、像素密，按屏幕的真实像素画。跟不上时先少画雪粒、隔帧更新影子，最后才降分辨率，并且不低于 1.6 倍；一停下来就恢复最清晰
const dtMoving = () => S.play || gaming() || S.drag || S.to != null || S.goal || S.tour || ptr.size > 0;
function sharp(moving) {
  const now = performance.now(); if (moving) still0 = now;
  const dpr = Math.max(devicePixelRatio || 1, small ? 2 : 1), top = Math.min(dpr, small ? 3 : 2, Math.sqrt(4.2e6 / (W * H))), low = [top, top, Math.min(top, 2), Math.min(top, small ? 1.6 : 1.25)].map(v => small ? Math.min(v, 2.5) : v)[ease], want = now - still0 > 350 ? top : low;
  if (Math.abs(want - ratio) > .01) { ratio = want; R3.setPixelRatio(ratio); view(0); } R3.shadowMap.autoUpdate = ease < 1; if (ease) R3.shadowMap.needsUpdate = (tick = !tick) || split(); thin = ease ? .5 : 1;
}
let tick = false;
function frame(t) {
  // 高刷新率屏幕按 60 帧画；手机上慢放动作本身很慢，按 30 帧画，拖动和转镜头时恢复 60 帧
  const slow = small && kind() && spd() < .5 && S.play && S.to == null && !S.drag && !S.goal && !ptr.size; if (last && t - last < (slow ? 30 : 12)) { requestAnimationFrame(frame); return; }
  if (t < hold) { last = t; requestAnimationFrame(frame); if ($('map').hidden && lookKey() !== seenKey) { draw(0); seenKey = lookKey(); } return; }
  // 设备跟不上时逐级降低渲染分辨率，保证动作连贯
  if (last && t - last < 400) { slowT += t - last; if (++slowN === 45) { slowRun = slowT / 45 > 42 ? slowRun + 1 : 0; if (slowRun > 1 && ease < 3) { ease++; slowRun = 0; } slowN = slowT = 0; } }
  sharp(dtMoving());
  let dt = Math.min(.05, (t - last) / 1000 || 0); last = t; if (gaming() && $('map').hidden) dt = window.__sky.step(dt); const m = MOVES[mv()]; if (!still.matches) time.value += dt;
  // 相位和速度都连续：播放、暂停、停到某一刻都有加速和减速，不跳帧
  const per = perOf(m);
  if (S.play && S.to != null && Math.abs(S.to - S.phase) < .06) S.to = null; // 快到起点就接着放，不等完全停稳
  if (S.to != null) spring(S, 'phase', 'pv', S.to, S.drag ? 16 : 3.6, dt) && (S.to = null);
  else if (S.seg) { const g = S.seg; S.pv = 0; if (S.play) { if (!g.t) g.a = S.phase; g.t += dt * spd() / .5; const x = Math.min(1, g.t / g.dur); S.phase = g.a + (g.b - g.a) * x * x * (3 - 2 * x); if (x === 1) { S.seg = null; S.play = false; ui(); } } }
  else {
    let v = S.play ? PI / m.half * spd() * (kind() ? nearFault(per) : step().force || step().mus ? .75 * nearFault(per) : 1) : 0;
    if (S.play && S.loop) { const u = turnPos(); v *= mix(1.1, .4, u < S.loop[1] - S.loop[0] ? 1 : 1 - ss(0, .4, u - S.loop[1] + S.loop[0]) + ss(per - .4, per, u)); }
    S.pv += (v - S.pv) * (1 - Math.exp(-dt * 6)); if (!S.play && Math.abs(S.pv) < .002) S.pv = 0; S.phase += S.pv * dt;
  }
  const kd = bad() ? kind() : ''; if (kd && S.ew[kd] == null) S.ew[kd] = 0; for (const k in S.ew) if (!k.startsWith('_')) { const to = k === kd ? 1 : 0; if (still.matches) S.ew[k] = to; else { S.ew['_' + k] ??= 0; spring(S.ew, k, '_' + k, to, 5, dt); } }
  const D = S.layers.mus || S.layers.bone ? 1 : 0; S.deep = still.matches ? D : S.deep + Math.sign(D - S.deep) * Math.min(Math.abs(D - S.deep), dt * 1.45);
  { // 由外到内：外形变透明时肌肉已经在下面；肌肉和骨骼之间，肌肉整体渐隐渐出
    const P = S.layers.mus ? 1 : S.layers.bone ? 0 : S.peel; if ((S.layers.mus || S.layers.bone) && S.deep < .1 || still.matches) S.peel = S.layers.mus ? 1 : 0; else S.peel += Math.sign(P - S.peel) * Math.min(Math.abs(P - S.peel), dt * 1.6); }
  if (!window.__stop) requestAnimationFrame(frame);
  if (!$('map').hidden) return; const key = lookKey(); if (key !== seenKey) { seenKey = key; restAt = t; } if (t - restAt < 900) { draw(dt); window.__drawn = (window.__drawn || 0) + 1; }
}
// 满天飞：收起教程就玩小游戏，展开就看八个动作
const unfold = () => { FOLD = false; window.__sky?.reset(); document.body.classList.remove('fold'); size(); };
function fold(v) { if (!level().funny) return; unfold(); FOLD = v && !still.matches; S.goal = S.tour = null; S.phase = S.pv = 0; S.play = !still.matches; fadeIn(); if (!FOLD) setView(step().cam); text(); ui(); window.phoneUI?.draw(); size(); }
const NONE = {}; let good = 0;
// 省电：镜头外的雪坡和树不画；手机上被课程卡挡住的画面不算
const fru = new THREE.Frustum(), fm = new THREE.Matrix4(), tb = new THREE.Box3();
const cull = () => { fru.setFromProjectionMatrix(fm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); tiles.forEach(t => { const z = t.position.z, far = Math.max(0, Math.abs(z) + TILE / 2 - 26); tb.min.set(-140, -8 - far * far * .0042, z - TILE / 2 - 3); tb.max.set(140, 16, z + TILE / 2 + 3); tb.applyMatrix4(hill.matrixWorld); t.visible = fru.intersectsBox(tb); }); };
const cover = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ uniforms: { r: { value: new THREE.Vector4() } }, vertexShader: 'uniform vec4 r;void main(){gl_Position=vec4(mix(r.x,r.z,uv.x),mix(r.y,r.w,uv.y),-1.,1.);}', fragmentShader: 'void main(){gl_FragColor=vec4(.05,.09,.19,1.);}' })); cover.renderOrder = -1000; cover.frustumCulled = false; scene.add(cover);
let bare = false; // 课程卡还没出现时，卡片背后的雪场也要画
const paint = () => { // 卡片往里收 10 像素，圆角和四周露出的雪场照常画
  cull(); cover.visible = small && !gaming() && low < H - 60 && !bare; if (cover.visible) { const x = v => Math.max(-1, Math.min(1, (v - vw.x) / vw.w * 2 - 1)); cover.material.uniforms.r.value.set(x(18), -1 + 36 / H, x(W - 18), 1 - (low + 10) / H * 2); } R3.render(scene, cam); };
// 画面没有任何变化时不重画：把决定画面的状态拼起来比一比
let seenKey = '', restAt = 0; const lookKey = () => [S.phase, S.deep, S.peel, S.grow, S.lv, S.ch, S.fi, S.pg, S.mode, mode(), S.layers.force, S.at, GOOFY, FLY.n, lang, low, W, H, ratio, off, ...[eye.az, eye.el, eye.r, eye.y, aim.x, aim.y, aim.z].map(v => v.toFixed(4)), ...Object.keys(S.ew).map(k => k[0] === '_' ? '' : k + S.ew[k].toFixed(3)), scene.children.length, hill.children.length, fontTick].join();
let fontTick = 0;
const wake = () => { seenKey = ''; }; ['pageshow', 'focus', 'resize'].forEach(e => addEventListener(e, wake)); document.addEventListener('visibilitychange', wake); gl.addEventListener('webglcontextrestored', wake); // 切回页面时补画一次
function draw(dt) {
  mood(); const sp = split(); document.body.classList.toggle('split', sp);
  if (sp) { // 同一时刻画两遍：右边正确，左边错误
    marksBad = false; pose(NONE); good = st.outer.share; view(2); look(dt); R3.setScissorTest(true); const q = () => { R3.setViewport(vw.x, 0, vw.w, H); R3.setScissor(vw.x, 0, vw.w, H); paint(); }; q();
    marksBad = true; pose(S.ew); view(1); q(); R3.setScissorTest(false); $('vs').style.cssText = `--l:${left}px;--h:${vw.half}px`;
  } else { marksBad = bad(); pose(S.ew); view(0); look(dt); R3.setViewport(0, 0, W, H); paint(); }
  drawTags(); clock(); document.body.classList.toggle('deep', !!(S.layers.mus || S.layers.bone)); }

/* ---------- 界面 ---------- */
const ICON = { p: '<svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="M4.5 2.2 15.5 9l-11 6.8z" fill="currentColor"/></svg>', s: '<svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="M4 2.5h3.4v13H4zM10.6 2.5H14v13h-3.4z" fill="currentColor"/></svg>' };
const mode = () => S.layers.mus ? 'mus' : S.layers.bone ? 'bone' : 'skin';
// 编号：章节 1 到 7；分步的一页一个小编号，常见错误和练习按小 tab 编号。“下一步”每点一次就换一个编号
const tabs = () => subs(level().c[S.ch]), many = () => tabs()?.length || stepsOf(level().c[S.ch]), nth = () => tabs() ? S.fi : S.pg;
const no = () => S.ch + 1 + (many() > 1 ? '.' + (nth() + 1) : ''), count = () => many() > 1 ? `${nth() + 1}/${many()}` : '';
const place = () => `<b>${no()}</b>${chName(S.ch)}${count() ? `<i>${count()}</i>` : ''}`;
const ahead = () => { const c = level().c[S.ch]; return c.fun ? c.fun[(S.fi + 1) % c.fun.length].name : c.tiers?.[S.fi + 1] ? `${S.ch + 1}.${S.fi + 2} ${c.tiers[S.fi + 1].name}` : S.pg < stepsOf(c) - 1 ? `${S.ch + 1}.${S.pg + 2} ${c.say[S.pg + 1] || tr('连起来看')}` : S.ch < lastCh() ? `${S.ch + 2} ${chName(S.ch + 1)}` : `<small>${level().name}</small>${tr('看完了')}`; };
const atEnd = () => !level().funny && S.ch === lastCh() && S.pg >= stepsOf(level().c[S.ch]) - 1; // 再点就看完这个动作了，按钮换成金色
const toTier = i => { if (level().c[S.ch].tiers?.[i].at != null) return go(S.lv, S.ch, i); toDrill(i); text(); window.phoneUI?.draw(true); };
function forward() { const fun = level().c[S.ch].fun; if (fun) toTier((S.fi + 1) % fun.length); else if (level().c[S.ch].tiers?.[S.fi + 1]) toTier(S.fi + 1); else if (S.pg < stepsOf(level().c[S.ch]) - 1) toStep(S.pg + 1); else if (S.ch < lastCh()) go(S.lv, S.ch + 1); else { learn(S.lv); finish(); } }
function backward() { const l = LEVELS[after(-1)]; if ((level().c[S.ch].tiers || level().c[S.ch].fun) && S.fi) toTier(S.fi - 1); else if (S.pg) toStep(S.pg - 1); else if (S.ch) go(S.lv, S.ch - 1, pagesOf(level().c[S.ch - 1]) - 1); else if (l) go(after(-1), l.c.length - 1, stepsOf(l.c[l.c.length - 1]) - 1); }
function ui() {
  $('play').innerHTML = S.play ? ICON.s : ICON.p; window.phoneUI?.marks();
}
const lastCh = () => level().c.length - 1, after = (d = 1) => { const o = onBoard() ? [...ORDER2, FUN] : ORDER; return o[o.indexOf(S.lv) + d]; };
const curve = $('curve'), PX = u => 8 + u * 984, HY = 34;
const drillRows = c => [[tr('怎么做'), c.do], [tr('过关'), c.ok], [tr('场地'), c.where], ...(c.dry ? [[tr('在家练'), c.dry]] : [])];
const srcLink = s => s.u ? `<a href="${s.u}" target="_blank" rel="noopener">${s.n}</a>` : s.n;
const drillNote = c => tr('动作参考：') + c.src.map(srcLink).join(tr('、')) + tr('。次数和过关标准是 MindSki 定的。');
const fadeIn = () => { if (!still.matches && gl.animate) gl.animate([{ opacity: .15 }, { opacity: 1 }], { duration: 600, easing: 'ease-out' }); }; // 换课、换练习时淡入
function toDrill(i) { S.fi = i; S.phase = 0; S.pv = 0; S.to = null; S.drag = false; S.play = !still.matches; fadeIn(); setView(step().cam); } // 换一个练习，从头播放
function text() {
  const m = MOVES[mv()];
  // 时间轴就是雪面上的两道痕迹，线越粗，这条腿承重越多
  const TX = m.board || m.trk && m.A ? Array.from({ length: 60 }, (_, i) => Math.abs(pathAt(m, i / 60 * 2 * PI).x)) : 0, tx = TX ? Math.max(.4, ...TX) : 0; // 自带路线的练习，按真实路线画
  const yOf = (u, s) => tx ? HY - pathAt(m, u * 2 * PI).x / tx * 17 + s * (m.board ? 0 : 5) : m.A ? HY - Math.sin(u * 2 * PI) * 17 + s * 5 : HY + s * (4 + (m.spread ? 14 : 0) * brakeOf(m, u * 2 * PI)), wOf = (u, s) => (1 - airOf(m, u * 2 * PI, -s)) * wOn(u, s), wOn = (u, s) => m.board ? 2 + 7 * rideAt(m, u * 2 * PI).press : m.A ? 1.2 + 7 * Math.max(0, .5 + (m.share - .5) * shOf(m, u * 2 * PI) * (s < 0 ? 1 : -1) - .15) : 2 + 3 * brakeOf(m, u * 2 * PI);
  const rib = s => { const a = [], z = []; for (let i = 0; i <= 120; i++) { const u = i / 120, w = wOf(u, s) / 2; a.push(`${PX(u).toFixed(1)} ${(yOf(u, s) - w).toFixed(2)}`); z.unshift(`${PX(u).toFixed(1)} ${(yOf(u, s) + w).toFixed(2)}`); } return `M${a.join('L')}L${z.join('L')}Z`; };
  curve.innerHTML = `<defs><clipPath id="cp"><rect id="cr" x="0" y="0" height="68" width="0"/></clipPath></defs><path d="${rib(-1)}${rib(1)}" class="rest" fill="#ffffff55"/><path d="${rib(-1)}${rib(1)}" fill="#fff" clip-path="url(#cp)"/>`; S.yOf = yOf;
}
function clock() {
  const u = ((S.phase / (2 * PI)) % 1 + 1) % 1, h = $('head'); h.style.left = PX(u) / 10 + '%'; h.style.top = S.yOf(u, 0) * (small ? .5 : H < 520 ? .68 : .82) + 'px'; { const p = phases(), n = p.length, q = $('now'), w = p[Math.floor(u * n) % p.length]; if (q.textContent !== w) q.textContent = w; q.style.left = `clamp(${Math.max(18, w.length * (lang === 'en' ? 4 : 7))}px,${PX(u) / 10}%,calc(100% - 30px))`; } $('cr').setAttribute('width', PX(u)); if (document.activeElement !== $('scrub') || S.play) $('scrub').value = u * 1000;
  window.phoneUI?.tick();
  { const f = document.querySelectorAll('.flow'); if (f.length) { const n = flowAt(); f.forEach(e => [...e.children].forEach((x, i) => x.classList.toggle('on', i === n))); } }
  document.querySelectorAll('[data-k]').forEach(b => b.style.width = effort(own(b.dataset.k), st) * 100 + '%');
}
const aimAt = at => { const b = at * PI; S.drag = false; S.to = b + Math.round((S.phase - b) / (2 * PI)) * 2 * PI; if (still.matches) { S.phase = S.to; S.to = null; } };
function toStep(i) { // 同一节里换一步：动作从上一步停下的地方接着走，镜头跟着推近
  S.pg = i; const c = step(); S.seg = null; if (stepping()) playStep(); else { S.to = null; S.play = !still.matches; if (still.matches) S.phase = S.loop[1]; }
  text(); ui(); if (S.view === c.cam) setView(c.cam); else S.goal = { r: 5 * FAR[mv()] * near()[0], y: near()[1] }; window.phoneUI?.step();
}
function go(lv, ch, pg = 0) {
  if (lv !== S.lv || ch !== S.ch) S.fi = 0; S.seg = null; const was = FOLD; FOLD = !!LEVELS[lv].funny && !still.matches && !window.__film; window.__sky?.reset();
  const nl = lv !== S.lv, mv0 = mv(); S.lv = lv; S.ch = ch; { const t = level().c[ch].tiers; if (t) S.fi = pg; S.pg = t ? 0 : pg; } const c = step(), L = S.layers;
  Object.assign(L, { skin: 1, mus: chId(ch) === 2 || (ch === 5 && c.mus) ? 1 : 0, bone: !c.drills && (ch === 3 || ch === 4) || (ch === 5 && !c.mus && !c.faults) ? 1 : 0, force: c.force ? 1 : 0 });
  S.drag = false; S.loop = c.seq ? [c.from * PI, c.till * PI] : null;
  if (stepping()) playStep(nl);
  else if (S.loop) { S.play = !still.matches; S.to = null; if (still.matches) S.phase = S.loop[1]; else if (nl) S.phase = S.loop[0]; }
  else if (c.at == null) { S.play = !still.matches; S.to = null; if (nl) S.phase = 0; } else { if (kind()) showFault(); else if ((c.force || c.mus) && !still.matches) { S.play = true; S.to = null; if (nl) S.phase = (c.at - .5) * PI; } else { S.play = false; aimAt(c.at); } if (S.to != null && (still.matches || nl)) { S.phase = S.to; S.to = null; } }
  if (c.drills || (c.tiers || c.fun) && c.at == null) S.phase = S.pv = 0; if (nl || mv() !== mv0) fadeIn();
  text(); { const line = chId(ch) === 3 && c.at != null && !still.matches, side = line && c.cam === 'side'; setView(side ? 'front' : c.cam || 'front34'); if (line) { S.grow = 0; S.tour = { t: 0, then: side && 'side' }; } } window.phoneUI?.go(); if (FOLD || was) size(); // 直滑降和犁式刹车要看有没有往后坐，正面看完再转到侧面
}
$('play').onclick = () => { S.drag = false; if (stepping() && !S.play && !S.seg) playStep(); else { S.play = !S.play; if (!S.seg) S.to = null; } ui(); }; // 分步停住后再点播放，就重看这一步
$('scrub').oninput = e => { S.play = false; S.seg = S.tour = null; S.drag = true; S.to = Math.floor((S.to ?? S.phase) / (2 * PI)) * 2 * PI + e.target.value / 1000 * 2 * PI; if (still.matches) { S.phase = S.to; S.to = null; } ui(); };
/* ---------- 进阶路线图 ---------- */
const tree = $('tree'), TICK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5.5 12.5l4.2 4.2 8.8-9.4"/></svg>';
const got = i => `<button class="got" data-got="${i}" aria-pressed="${LEARNED.has(i)}" aria-label="${LEVELS[i].name}${lang === 'en' ? ': ' : '：'}${tr('练会了')}">${TICK}<span>${tr('练会了')}</span></button>`; // 练会了由自己点，再点一下就不算
// 路线图每一格从下到上三层：拇指图写在脚本里，立刻就有；封面；能播了才露出来的小片。STAMP 由打包脚本填，内容变了网址才变
const STAMP = {}, art = (i, x = 'webp') => `stage/${i}.${x}${STAMP[x]?.[i] || ''}`;
const thumb = i => `<span class="pic" style="background-image:url(data:image/webp;base64,${TINY[i]})"><img data-i="${i}" alt="" draggable="false"><video muted loop playsinline preload="none" src="${art(i, 'mp4')}" tabindex="-1" aria-hidden="true"></video></span>`;
let SIDE = 0; const T_ = () => SIDE ? TREE2 : TREE; // 路线图现在显示哪一边：0 双板，1 单板
const card = i => `<div class="cell"><button class="nd" data-l="${i}">${thumb(i)}<span class="tx"><b>${LEVELS[i].name}</b><span>${T_().gain[i]}</span><small>${T_().run[i]}</small></span></button>${got(i)}</div>`;
const drawTree = () => { tree.innerHTML = `<svg id="tracks" aria-hidden="true"></svg><div class="trunk">${T_().trunk.map(card).join('')}</div><div class="forks">${T_().forks.map(f => `<section class="fork"><h3>${f.name}<span>${f.why}</span></h3><div>${f.at ? f.at.map(card).join('') : f.plan.map(p => `<p class="nd plan"><span class="tx"><b>${p}</b><small>${tr('制作中')}</small></span></p>`).join('')}</div></section>`).join('')}</div>${SIDE ? `<button id="wow" data-l="${FUN}">${thumb(FUN)}<span class="tx"><b>${LEVELS[FUN].name}</b><span>${LEVELS[FUN].goal}</span><small>${LEVELS[FUN].c[0].fun.map(f => f.name).join(lang === 'en' ? ', ' : '、')}</small></span></button>` : ''}`; $('map').classList.toggle('snow', !!SIDE); }; drawTree();
const setSide = v => { if (SIDE === +v) return; SIDE = +v; seen.disconnect(); drawTree(); if (!$('map').hidden) { mapOn(); $('map').scrollTop = 0; } window.__side?.(); };
// 封面都到了才开始下小片，不和封面抢网速；小片真的动起来才盖住封面
let drawn = Promise.resolve(); const roll = v => drawn.then(() => { if (!v.near || !v.isConnected) return; v.ontimeupdate ||= () => { if (v.currentTime > 0) { v.classList.add('on'); v.ontimeupdate = () => { }; } }; v.play().catch(() => { }); });
const seen = new IntersectionObserver(es => es.forEach(e => { const v = e.target; v.near = e.isIntersecting && !still.matches; if (v.near) roll(v); else v.pause(); }), { root: $('map'), threshold: .15 });
function tracks() { // 阶段之间用雪板痕迹连起来，到基础平行后分成三条
  const o = tree.getBoundingClientRect(), box = e => { const r = (e.querySelector('.pic') || e).getBoundingClientRect(); return { l: r.left - o.left, r: r.right - o.left, t: r.top - o.top, b: r.bottom - o.top, x: (r.left + r.right) / 2 - o.left, y: (r.top + r.bottom) / 2 - o.top, on: LEARNED.has(+e.dataset.l) }; };
  const T = [...tree.querySelectorAll('.trunk .nd')].map(box), F = [...tree.querySelectorAll('.fork')].map(f => [...f.querySelectorAll('.nd')].map(box)), wide = innerWidth > 1180, mid = !small && !wide, d = [];
  const link = (a, b, flat = wide) => { if (flat) { const h = (b.l - a.r) / 2; d.push([`M${a.r} ${a.y}C${a.r + h} ${a.y} ${b.l - h} ${b.y} ${b.l} ${b.y}`, a.on]); } else d.push([`M${a.x} ${a.b}V${b.t}`, a.on]); }; // 练会了，后面这一段雪痕就亮
  T.forEach((b, i) => i && link(T[i - 1], b, wide || mid)); const end = T[T.length - 1];
  if (mid) { const y = tree.querySelector('.trunk').getBoundingClientRect().bottom - o.top + 6; tree.querySelectorAll('.fork').forEach(f => { const r = f.getBoundingClientRect(), x = r.left - o.left + 42, t = r.top - o.top - 4; d.push([`M${end.x} ${y}C${end.x} ${y + 34} ${x} ${t - 34} ${x} ${t}`, end.on]); }); }
  F.forEach(f => { if (mid) return; if (wide) link(end, f[0]); else { const x = 9, h = f[0]; d.push([`M${end.x} ${end.b}C${end.x} ${end.b + 30} ${x} ${end.b + 10} ${x} ${end.b + 50}V${h.y - 20}Q${x} ${h.y} ${h.l} ${h.y}`, end.on]); } f.forEach((b, i) => i && link(f[i - 1], b)); });
  $('tracks').setAttribute('viewBox', `0 0 ${o.width} ${o.height}`); $('tracks').innerHTML = d.sort((a, b) => a[1] - b[1]).map(([p, on]) => `<path${on ? ' class="lit"' : ''} d="${p}"/><path class="gap" d="${p}"/>`).join('');
}
const treeSize = new ResizeObserver(() => $('map').hidden || tracks()); treeSize.observe(tree);
const people = i => { const n = LEARNED.people(i); return n ? lang === 'en' ? `${n.toLocaleString('en')} skiers got it` : `${n} 人练会了` : ''; };
const light = () => { // 看过的写“看过”，练会了的整格亮起来
  tree.querySelectorAll('.nd[data-l]').forEach(b => { const i = +b.dataset.l, on = LEARNED.has(i), g = b.nextElementSibling, n = LEARNED.people(i); b.parentNode.classList.toggle('on', on); g.setAttribute('aria-pressed', on); g.title = people(i); g.lastChild.textContent = tr('练会了') + (n ? ' ' + n.toLocaleString('en') : ''); b.querySelector('small').innerHTML = T_().run[i] + (done.has(i) && !on ? `<em>${tr('看过')}</em>` : ''); });
  { const o = SIDE ? ORDER2 : ORDER, n = LEARNED.among(o); $('mine').innerHTML = n ? `${tr('练会了')} <b>${n}</b> / ${o.length}` : ''; } tracks();
};
// 刚才看到哪里：左上角的按钮写明接着看哪个动作，那一格也标着；点那一格也是接着看，不从头开始
const BACK = '<svg width="18" height="14" viewBox="0 0 18 14" aria-hidden="true"><path d="M17 7H2M7.5 1.5L2 7l5.5 5.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const mapOn = () => {
  const name = chName(S.ch), sub = tabs()?.[S.fi], first = $('map').classList.contains('first'); $('close').innerHTML = `${BACK}<span>${tr('继续看')} <b>${level().name}</b></span>`; tree.querySelectorAll('.here').forEach(e => e.remove());
  tree.querySelectorAll('[data-l]').forEach(b => { if (first || +b.dataset.l !== S.lv) return b.removeAttribute('aria-current'); b.setAttribute('aria-current', 'step'); b.querySelector('.tx').insertAdjacentHTML('beforeend', `<i class="here">${tr('刚才看到')} ${no()} ${sub?.name || name}</i>`); });
  light(); LEARNED.ask(); { const b = tree.querySelector('[aria-current]'), r = b?.getBoundingClientRect(); if (r && (small || r.top < 90 || r.bottom > innerHeight - 16)) b.scrollIntoView({ block: small ? 'center' : 'nearest' }); } // 刚才那一格一定看得到
  const pics = [...tree.querySelectorAll('.pic img')]; pics.forEach(e => { if (!e.src) e.src = art(e.dataset.i); });
  drawn = Promise.race([Promise.all(pics.map(e => e.complete || new Promise(ok => e.onload = e.onerror = ok))), new Promise(ok => setTimeout(ok, 6000))]); tree.querySelectorAll('video').forEach(v => seen.observe(v));
};
// 看完一个动作：记在这台设备上，停下来让人选。练会了是打卡，继续练去下一个练习，看下一个才用一个短切换进到下一个动作，点一下就跳过
const done = new Set((() => { try { return JSON.parse(localStorage.getItem('mindski-done')) || []; } catch (e) { return []; } })()), learn = i => { done.add(i); try { localStorage.setItem('mindski-done', JSON.stringify([...done])); } catch (e) { } };
let passEnd = null; const shots = {}, ready = i => { shots[i] ||= Object.assign(new Image(), { fetchPriority: 'low', src: art(i) }); }; // 切换和路线图用的图提前取好
// 人体模型一下完，网络空出来，就把这一边路线图的封面取好，从正在看的动作开始。点开路线图时图已经在手机里
const warm = () => { let last; try { last = localStorage.getItem('mindski-last'); } catch (e) { } const lv = (PAGES.find(location.pathname) || PAGES.find(last || ''))?.lv ?? 0, o = LEVELS[lv].board || location.hash === '#snowboard' ? [...ORDER2, FUN] : ORDER, at = Math.max(0, o.indexOf(lv)); [...o].sort((a, b) => Math.abs(o.indexOf(a) - at) - Math.abs(o.indexOf(b) - at)).forEach(ready); };
// 收起时，图片放大到和雪场里的人完全重合，再淡掉露出真的雪场，镜头接着往后拉。SHOT 是 tools/film.mjs 拍封面时的时刻和镜头，AIM 是人在方形图里的位置
const SHOT = l => LEVELS[l].board ? { ...LEVELS[l].shot, phase: LEVELS[l].shot.phase * PI, r: LEVELS[l].shot.r * 1 } : ({ phase: (l === 6 ? .48 : .25) * PI, az: 20, el: 15, r: 4.7 * (MOVES[l].A > 4 || l > 10 ? 1.12 : 1), y: l > 10 ? .12 : 0 }), AIM = [280 / 480, 228 / 480];
const frameShot = () => { const s = SHOT(S.lv); S.goal = S.to = null; S.phase = s.phase; S.pv = 0; Object.assign(eye, { az: s.az, el: s.el, r: s.r / fit(), y: s.y, vaz: 0, vel: 0, vr: 0, vy: 0 }); };
function unveil(p, free, end) {
  frameShot(); bare = true; view(0); draw(0); const now = p.querySelector('.now'), img = now.firstChild, a = now.getBoundingClientRect(), c = aim.clone().project(cam), g = gl.getBoundingClientRect(), k = 480 * H / 640 / a.width, side = a.width * k;
  const dx = g.left + (c.x + 1) / 2 * W - AIM[0] * side - a.left, dy = g.top + (1 - c.y) / 2 * H - AIM[1] * side - a.top, op = +getComputedStyle(now).opacity, go = (e, f, d, t = 0, easing = 'ease-out', fill = 'both') => e.animate(f, { duration: d, delay: t, easing, fill });
  p.querySelectorAll('.was,.trk,.ok,h2,.diff,.turn,.row').forEach(e => go(e, [{ opacity: getComputedStyle(e).opacity }, { opacity: 0 }], 200)); now.style.animation = 'none';
  now.style.transformOrigin = '0 0'; go(now, [{ transform: 'none' }, { transform: `translate(${dx}px,${dy}px) scale(${k})` }], 680, 60, 'cubic-bezier(.5,0,.15,1)'); go(now, [{ boxShadow: '0 0 0 3px #ffcb52' }, { boxShadow: '0 0 0 1px #ffcb5200' }], 240);
  img.classList.add('soft'); go(img, [{ borderRadius: '16px', '--soft': '0%' }, { borderRadius: '10px', '--soft': '2%', offset: .35 }, { borderRadius: 0, '--soft': '22%', offset: .8 }, { borderRadius: 0, '--soft': '22%' }], 680, 60); // 边缘慢慢化开，看不到方框
  if (op < 1) go(now, [{ opacity: op }, { opacity: 1 }], 200); go(p, [{ backgroundColor: '#0a1222' }, { backgroundColor: '#0a122200' }], 300, 500, 'ease-in-out');
  const show = [{ opacity: 0 }, { opacity: 1 }], rise = [{ transform: 'translateY(36px)' }, { transform: 'none' }], late = 'cubic-bezier(.2,.75,.25,1)';
  document.querySelectorAll(small ? '#mtop,#card' : '#mtop,#card,#play,#track,#mlay').forEach(e => go(e, show, 520, 680, late, 'backwards')); go($(small ? 'card' : 'mbox'), rise, 520, 680, late, 'backwards'); // 电脑上主按钮固定在窗口里，整张卡一位移它就会跳，所以只移文字
  go(now, [{ opacity: 1 }, { opacity: 0 }], 240, 700, 'linear', 'forwards'); setTimeout(() => { bare = false; free(); }, 860); setTimeout(end, 1000);
}
const punch = b => { if (!still.matches) b.animate([{ transform: 'scale(.92)' }, { transform: 'scale(1.06)', offset: .5 }, { transform: 'none' }], { duration: 300, easing: 'ease-out' }); try { navigator.vibrate?.(12); } catch (e) { } };
const shield = on => [...$('pass').parentNode.children].forEach(e => { if (e !== $('pass')) e.inert = on; }); // 盖着时，下面的按钮不能再点到
function finish() {
  passEnd?.('cut'); const lv = S.lv, to = after(), all = level().c[S.ch].drills, n = all ? (S.fi + 1) % all.length : 0, p = $('pass'), run = S.play, two = (a, b) => `<small>${a}</small>${b}`;
  p.innerHTML = `<div class="way"><span class="now"><img src="${art(lv)}" alt=""></span></div><h2 id="passname">${LEVELS[lv].name}</h2><p class="diff">${LEVELS[lv].goal}</p>${got(lv)}<p class="many" role="status"></p><div class="row">${all ? `<button class="own">${two(tr('继续练'), all[n].t)}</button>` : ''}<button class="start">${to != null ? two(tr('看下一个'), LEVELS[to].name) : two(tr('全部看完'), tr('查看进阶路线图'))}</button></div>`;
  shield(true); S.play = false; p.getAnimations().forEach(a => a.cancel()); p.className = 'pick'; p.hidden = false; const g = p.querySelector('.got');
  const say = () => { const on = LEARNED.has(lv); g.setAttribute('aria-pressed', on); p.classList.toggle('on', on); p.querySelector('.many').textContent = people(lv) || tr(on ? '路线图上亮了' : '上雪练会了，再回路线图点也行'); };
  const shut = how => { if (passEnd !== shut) return; passEnd = LEARNED.changed = null; shield(false); S.play = run; ui(); if (how === 'cut' || still.matches) { p.hidden = true; return; } p.classList.add('out'); p.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 220, fill: 'both' }).onfinish = () => { if (!passEnd) { p.hidden = true; p.replaceChildren(); $('mgo').focus({ preventScroll: true }); } }; };
  passEnd = shut; LEARNED.changed = say; say(); LEARNED.ask(); p.onclick = null; g.onclick = () => { LEARNED.toggle(lv); say(); punch(g); };
  const choice = v => { if (typeof window.track === 'function') window.track('move_finished', { choice: v }); };
  if (all) p.querySelector('.own').onclick = () => { choice('继续练'); shut(); window.phoneUI.choose(n); };
  p.querySelector('.start').onclick = e => { e.stopPropagation(); /* 不然整页也会收到这一下，刚出来的切换马上被跳过 */ choice('看下一个'); if (to != null) return pass(to); shut('cut'); openMap(false, true); }; p.querySelector('.start').focus({ preventScroll: true });
}
function pass(to) {
  const on = !!passEnd; passEnd?.('cut'); const from = S.lv, ok = LEARNED.has(from), p = $('pass'), TT = treeOf(to), turn = TT.turn[to], pic = i => `<img src="${art(i)}" alt="">`;
  p.innerHTML = `<div class="way"><span class="was">${pic(from)}${ok ? TICK : ''}</span><svg class="trk" viewBox="0 0 80 24" aria-hidden="true"><path pathLength="1" d="M0 9C28 9 44 3 80 9"/><path pathLength="1" d="M0 16C28 16 44 10 80 16"/></svg><span class="now">${pic(to)}</span></div><p class="ok">${LEVELS[from].name}<i>${tr(ok ? '练会了' : '看完了')}</i></p><h2 id="passname">${LEVELS[to].name}</h2><p class="diff">${TT.diff[to]}</p>${turn ? `<p class="turn">${turn}</p>` : ''}<div class="row"><button class="start">${tr('开始学')}</button>${turn ? `<button class="own">${tr('自己选')}</button>` : ''}</div>`;
  shield(true);
  p.getAnimations().forEach(a => a.cancel()); p.className = on ? 'still' : ''; p.hidden = false; go(to, 0); // 上一次收起时底色淡成了透明，要先清掉
  const run = S.play; S.play = false; // 盖着的时候画面不动
  const own = p.querySelector('.own'), shut = pickOwn => {
    if (passEnd !== shut) return; passEnd = null; clearTimeout(timer); p.className = 'out';
    const free = () => { shield(false); S.play = run; setView(step().cam || 'front34'); ui(); }, end = () => { if (passEnd) return; p.hidden = true; p.replaceChildren(); $('mgo').focus({ preventScroll: true }); };
    if (pickOwn === true) { free(); p.hidden = true; return openMap(false, true); } if (pickOwn === 'cut' || still.matches) { free(); return end(); }
    if (!p.querySelector('.now img').naturalWidth || onBoard() && (GOOFY || level().funny)) { free(); p.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 350, easing: 'ease-out', fill: 'both' }).onfinish = end; return; } // 图没取到，就整页淡出
    unveil(p, free, end);
  };
  const timer = still.matches ? 0 : setTimeout(shut, turn ? 6500 : 4200); passEnd = shut; p.onclick = e => shut(!!own && e.target === own); p.querySelector('.start').focus({ preventScroll: true });
}
// 右脚在前：整个人和路线左右镜像，镜头也跟着换到另一边。记在这台设备上
const stance = v => { if (GOOFY === v) return; GOOFY = v; try { localStorage.setItem('mindski-stance', v ? 'right' : 'left'); } catch (e) { } if (onBoard()) { eye.az = -eye.az; setView(S.view || step().cam || 'front34'); if (S.goal) { Object.assign(eye, S.goal); S.goal = null; } text(); fadeIn(); } };
try { GOOFY = localStorage.getItem('mindski-stance') === 'right'; } catch (e) { }
// 雪场和路线图之间：拍下眼前的雪场，缩小落进这个动作那一格；回去时从那一格放大，铺满后正好和真的雪场重合。
// 只是盖在上面的一张图，开和关当时就算完成，随时可以打断
let flying = null; const EASY = 'cubic-bezier(.5,0,.15,1)';
const spot = l => { const e = tree.querySelector(`[data-l="${l}"] .pic`), r = e?.getBoundingClientRect(); return r?.width && !(LEVELS[l].board && (GOOFY || LEVELS[l].funny)) ? { r, y: parseFloat(getComputedStyle(e.firstChild).objectPosition.split(' ')[1]) / 100 } : null; };
function fly(at, open) {
  const m = $('map'), app = $('app'), run = [], play = (e, f, duration, delay = 0, easing = 'ease-out', fill = 'both') => { const a = e.animate(f, { duration, delay, easing, fill }); run.push(a); return a; }, fade = [{ opacity: 0 }, { opacity: 1 }], gone = [{ opacity: 1 }, { opacity: 0 }];
  const el = document.createElement('canvas'), done = () => { if (flying !== done) return; flying = null; clearTimeout(timer); run.forEach(a => a.cancel()); el.remove(); m.classList.remove('leave'); $('m').classList.remove('bye'); }; let timer = setTimeout(done, 2500); flying = done; const end = () => Promise.all(run.map(a => a.finished)).then(done, () => { }); // 以动画真的放完为准，定时器只是保底
  if (!open) m.classList.add('leave');
  if (!at) { play(m, open ? fade : gone, 220); return end(); }
  bare = true; draw(0); const q = Math.min(1, 1.5 * W / gl.width); el.width = gl.width * q; el.height = gl.height * q; el.getContext('2d').drawImage(gl, 0, 0, el.width, el.height); bare = false; wake();
  if (split()) view(2); const s = SHOT(S.lv), c = aim.clone().project(cam), x = vw.x + (c.x + 1) / 2 * vw.w, y = (1 - c.y) / 2 * H, o = app.getBoundingClientRect(); // 人在画面里的位置
  const { r } = at, z = Math.max(r.width / 480, r.height / 640), k = 640 * z / s.r * cam.position.distanceTo(aim) / H; // 封面是 480×640，人在 (280, 276)
  const tx = r.left - o.left + (r.width - 480 * z) / 2 + 280 * z - x * k, ty = r.top - o.top + (r.height - 640 * z) * at.y + 276 * z - y * k, l = (r.left - o.left - tx) / k, t = (r.top - o.top - ty) / k;
  const full = { transform: 'none', clipPath: 'inset(0px 0px 0px 0px round 0px)' }, tiny = { transform: `translate(${tx}px,${ty}px) scale(${k})`, clipPath: `inset(${t}px ${W - l - r.width / k}px ${H - t - r.height / k}px ${l}px round ${16 / k}px)` };
  el.id = 'fly'; app.append(el); const parts = m.querySelectorAll('.hd>*,#kind,#tracks,.cell,.fork h3,#map>p,#lang');
  if (open) { // 先收起课程的文字和按钮，再缩小
    $('m').classList.add('bye'); play($('m'), gone, 150); play(el, fade, 110, 0, 'linear'); play(m, fade, 1, 110); play(el, [full, tiny], 460, 70, EASY); parts.forEach(e => play(e, fade, 280, 230)); play(el, gone, 130, 520, 'linear', 'forwards');
  } else { // 路线图先淡下去，放大铺满后，课程的文字和按钮再出来
    hold = performance.now() + 560; play($('m'), fade, 260, 480); parts.forEach(e => play(e, gone, 200)); play(el, fade, 110, 0, 'linear'); play(el, [tiny, full], 460, 40, EASY).onfinish = () => m.classList.remove('leave'); play(el, gone, 150, 530, 'linear', 'forwards');
  }
  end();
}
const smooth = () => !still.matches && !window.__film && $('load').hidden && !!gl.animate;
// first：第一次来，首页就是路线图。还没看过课，所以没有返回按钮，也不标“刚才看到”
const openMap = (first, plain) => {
  flying?.(); const was = $('map').hidden;
  const m = $('map'); first = first === true; if (m.hidden) { S.play0 = S.play; S.play = false; if (SIDE !== +onBoard()) { SIDE = +onBoard(); drawTree(); window.__side?.(); } } m.hidden = false; m.classList.toggle('first', first); LEARNED.changed = light; mapOn(); if (first) m.scrollTop = 0; else $('close').focus();
  try { localStorage.setItem('mindski-map', '1'); } catch (e) { } // 看过路线图了，下次打开首页直接接着上次的课，见 link.js
  if (was && !first && smooth()) fly(plain ? null : spot(S.lv), true);
};
const closeMap = () => { flying?.(); if ($('map').hidden) return; $('map').hidden = true; LEARNED.changed = null; seen.disconnect(); tree.querySelectorAll('video').forEach(v => { v.near = false; v.pause(); }); S.play = S.play0; ui(); $('mname').focus({ preventScroll: true }); };
const enter = l => { // 从路线图进课：l 是刚才那个动作就接着看，不然从头开始
  if ($('map').hidden) return; flying?.(); const at = smooth() && spot(l), first = $('map').classList.contains('first'), fresh = first || l !== S.lv; if (smooth()) $('map').classList.add('leave'); closeMap();
  if (fresh) go(l, 0); else window.__url?.(); if (!smooth()) return;
  if (fresh) { gl.getAnimations().forEach(a => a.cancel()); if (S.goal) Object.assign(eye, S.goal, { vaz: 0, vel: 0, vr: 0, vy: 0 }); S.goal = null; S.deep = S.peel = 0; if (!S.loop && S.to == null) S.phase = SHOT(l).phase; } // 镜头直接就位，动作从封面那一刻开始，放大时才是同一个人
  fly(at, false);
};
const leaveMap = () => enter(S.lv);
tree.onclick = e => { const g = e.target.closest('[data-got]'); if (g) { LEARNED.toggle(+g.dataset.got); light(); return punch(g); } const b = e.target.closest('[data-l]'); if (b) enter(+b.dataset.l); };
const setLang = v => { // 换语言时停在同一阶段、同一步、同一时刻
  linked = ''; pick = v; try { if (v) localStorage.setItem('naohua-language', v); else localStorage.removeItem('naohua-language'); } catch (e) { }
  if (wanted() === lang) return useLang(lang);
  const y = $('map').scrollTop; useLang(wanted()); seen.disconnect(); drawTree(); if (!$('map').hidden) mapOn(); text(); ui(); window.phoneUI?.draw(); $('map').scrollTop = y;
};
document.querySelectorAll('#lang button').forEach(b => b.onclick = () => setLang(b.dataset.v));
addEventListener('languagechange', () => linked || setLang(pick));
$('close').onclick = e => { if (!flying || e.detail < 2) leaveMap(); }; // 在 logo 上连点两下，第二下不算
addEventListener('keydown', e => { // 按左右方向翻页；正在拖时间轴或打开路线图时不管
  if (passEnd) { if (e.key === 'Escape') passEnd(); return; } if (e.key === 'Escape') { if (!$('map').classList.contains('first')) leaveMap(); window.phoneUI.close(); } if (!$('pass').hidden || e.metaKey || e.ctrlKey || e.altKey || !$('map').hidden || e.target.matches?.('input')) return;
  if (e.key === 'ArrowRight') $('mgo').click(); if (e.key === 'ArrowLeft') $('mback').click();
});
addEventListener('popstate', () => passEnd?.('cut')); // 按浏览器后退时，切换页马上关掉
window.claude?.hot?.snapshot?.(() => ({ lv: S.lv, ch: S.ch }));
const d0 = window.claude?.hot?.data; size(); go(d0?.lv ?? 3, d0?.ch ?? 0); if (S.goal) Object.assign(eye, S.goal); S.goal = null; S.phase = PI * .32; S.deep = S.layers.mus || S.layers.bone ? 1 : 0;
/* ---------- 课程卡 ---------- */
// 手机：一张底部课程卡。电脑：同一张卡放在右下，时间轴和看哪一层在左下的播放条，阶段和设置是弹出的小面板。每一步拆成一页或几页，每页一屏看完，不滚动；时间轴和主按钮永远在原位
window.phoneUI = (() => {
  const box = $('mbox'), txt = $('mtext'), card = $('card'), ARW = '<svg width="22" height="14" viewBox="0 0 22 14" aria-hidden="true"><path d="M0 7h20M14 1l6 6-6 6" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>';
  let menu = '', dir = 1, more = false; // more：练习的场地和参考正开着
  const hint = $('mhint'), seen0 = (() => { try { return localStorage.getItem('naohua-hint'); } catch (e) { return ''; } })(); if (seen0) hint.className = 'off'; { let left = 7; const t = setInterval(() => { if ($('load').hidden && $('map').hidden && !--left) { clearInterval(t); hint.classList.add('off'); } }, 1000); } // 提示只在第一页出现几秒，看着路线图的时候不算
  const opts = (list, on, act) => list.map(([k, n]) => `<button data-a="${act}" data-v="${k}" aria-pressed="${on === k}">${n}</button>`).join('');
  const seg = (list, on, act) => `<div class="mseg c-${act}" role="group">${opts(list, on, act)}</div>`;
  const roomy = () => !small && innerHeight >= 760; // 电脑窗口够高时，练习的场地和参考直接写出来
  const head = c => `<h2>${small || lang === 'en' ? c.t : c.t.split(/(?<=[，：])/).map(x => `<span>${x}</span>`).join('')}</h2>`; // 电脑上标题按标点断行
  // 常见错误和上雪练习：上面一排小 tab，下面一页讲完一个。错在哪和怎么改放在一起；练习写怎么做、过关和场地
  const nums = c => c.force && !c.mus ? `<div class="nums"><div><b id="mv1"></b><span>${tr(onBoard() ? '压力在前脚' : MOVES[mv()].A ? '压力在外侧板' : '压力在左脚')}</span></div><div><b id="mv2"></b><span>${tr('双腿总负荷（体重的倍数）')}</span></div></div>` : '', bars = c => c.mus ? flowRow() + `<div class="mm">${c.mus.map(k => `<div>${muscle(k)}<i><b data-k="${k}"></b></i></div>`).join('')}</div>` : '';
  const pane = c => c.fun ? `<h2>${c.t}</h2><p>${c.d}</p>` : c.tiers && !c.up ? `<h2>${c.t}</h2><p>${c.d}</p>${nums(c)}${bars(c)}` : c.up ? `<h2>${c.t}</h2><p>${c.d}</p><p class="fix"><b>${tr('上身')}</b>${c.up}</p>` : c.drills && roomy() ? `<p class="do">${c.do}</p><p class="fix"><b>${tr('过关')}</b>${c.ok}</p>${pairs(c)}<dl>${[[tr('练什么'), c.d], ...drillRows(c).slice(2)].map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl><p class="note">${drillNote(c)}</p>` : c.fix ? `<h2>${c.t.replace(/^[^：:]*[：:]\s*/, '').replace(/^[a-z]/, x => x.toUpperCase())}</h2><p>${c.d}</p><p class="fix"><b>${tr('怎么改')}</b>${c.fix}</p>${pairs(c)}` : more ? `<dl>${[[tr('练什么'), c.d], ...drillRows(c).slice(2), [tr('参考'), c.src.slice(0, 2).map(srcLink).join(tr('、'))]].map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl><button class="more" data-a="more">${tr('回到怎么做')}</button>` : `<p class="do">${c.do}</p><p class="fix"><b>${tr('过关')}</b>${c.ok}</p>${pairs(c)}<button class="more" data-a="more">${tr('练什么、场地和参考')}</button>`;
  // 错误下面写去练哪个，练习下面写能改哪个，点了就到。from：记着每个练习是从别的课的哪个错误点过来的，在练习里留一条回去的路，按浏览器后退回来也在
  const from = {}, spotOf = c => ({ lv: S.lv, ch: S.ch, fi: tabs().findIndex(x => x.t === c.t) });
  const pairs = c => {
    if (!c.fix && !c.do) return ''; const at = spotOf(c), to = c.fix ? PAIRS.drillsFor(at) : PAIRS.faultsFor(at); const was = from[[at.lv, at.ch, at.fi]]; if (was && !to.some(p => PAIRS.same(p, was))) to.unshift(was);
    return to.length ? `<p class="rel"><b>${tr(c.fix ? '去练' : '能改')}</b>${to.map(p => { const l = LEVELS[p.lv], x = subs(l.c[p.ch])[p.fi]; return `<a href="${PAGES.at(PAGES.of(p.lv, p.ch, p.fi), lang)}" data-a="jump" data-v="${p.lv},${p.ch},${p.fi}">${p.lv === S.lv ? '' : l.name + ' · '}${x.name || x.t}</a>`; }).join('')}</p>` : '';
  };
  function jump(v) { const [lv, ch, fi] = v.split(',').map(Number), at = { lv: S.lv, ch: S.ch, fi: S.fi }; if (lv !== S.lv) from[v] = at; dir = lv === S.lv && ch < S.ch ? -1 : 1; if (lv !== S.lv || ch !== S.ch) go(lv, ch); if (S.fi !== fi) choose(fi); }
  function lesson() {
    const c = step(), all = tabs(), sn = small ? '' : `<p class="sn">${place()}</p>`;
    if (all) return sn + `<div class="chips${c.faults || c.tiers && c.tiers.length < 3 ? '' : ' dr'}" role="group" aria-label="${chName(S.ch)}">${all.map((f, i) => `<button data-a="tab" data-v="${i}" class="${i === S.fi ? 'on' : ''}" aria-pressed="${i === S.fi}">${f.name || f.t}</button>`).join('')}</div><div class="pane">${pane(c)}</div>`;
    if (c.seq) return sn + (stepping() ? `<h2>${c.say[S.pg]}</h2><p>${c.why[S.pg]}</p>` : head(c) + `<p>${c.d}</p>`) + `<div class="beats">${c.say.map((s, i) => `<span${small ? '' : ` data-a="beat" data-v="${i}"`}>${s}</span>`).join('')}</div>`;
    return sn + head(c) + `<p>${c.d}</p>` + nums(c) + bars(c);
  }
  const LAYER = () => [['skin', tr('外形')], ['mus', tr('肌肉')], ['bone', tr('骨骼')]], VIEW = () => [['front', tr('正面')], [onBoard() ? 'chest' : 'side', tr('侧面')], ['back', tr('背面')], ['top', tr('俯视')]];
  const compare = () => small || !step().fault ? '' : `<span>${tr('常见错误')}</span>${seg([['both', tr('对比')], ['bad', tr('只看错误')], ['good', tr('只看正确')]], S.mode, 'mode')}`;
  const flyRow = () => onBoard() ? `<button class="fbm" data-a="stage" data-v="${FUN}">${LEVELS[FUN].name}<svg width="8" height="14" viewBox="0 0 8 14" aria-hidden="true"><path d="M1 1l6 6-6 6" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg></button>` : '';
  const snowRow = () => flyRow() + `<button class="fbm" data-snow>${tr(onBoard() ? '双板' : '单板')}<svg width="8" height="14" viewBox="0 0 8 14" aria-hidden="true"><path d="M1 1l6 6-6 6" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg></button>`; // 点开见 board.js
  // 手机和电脑点课程名，第一行都是路线图。面板里只有它是实心按钮，当前的步骤或动作用金圈，和路线图里一样
  const mapRow = () => `<button class="tomap" data-a="map"><svg width="26" height="26" viewBox="0 0 26 26" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M13 23V15C13 10 5 11 5 5M13 15C13 10 21 11 21 5M13 15V5"/></svg><span><b>${tr('进阶路线图')}</b><small>${(o => { const n = LEARNED.among(o); return n ? `${tr('练会了')} ${n} / ${o.length}` : lang === 'en' ? `All ${o.length} moves` : `全部 ${o.length} 个动作`; })(orderOf(S.lv))}</small></span>${ARW}</button>`;
  const stages = () => mapRow() + [[tr('基础'), treeOf(S.lv).trunk], ...treeOf(S.lv).forks.map(f => [f.name, f.at || []])].map(([n, a]) => `<div><h3>${n}</h3>${a.map(i => `<button data-a="stage" data-v="${i}" class="${i === S.lv ? 'on' : ''}">${LEVELS[i].name}</button>`).join('')}</div>`).join('') + snowRow();
  const settings = () => `<div class="set"><span class="c-layer">${tr('看哪一层')}</span>${seg(LAYER(), mode(), 'layer')}<span>${tr('受力')}</span>${seg([['0', tr('隐藏')], ['1', tr('显示')]], String(S.layers.force ? 1 : 0), 'force')}${compare()}${onBoard() ? `<span>${tr('前脚')}</span>${seg([['0', tr('左脚')], ['1', tr('右脚')]], String(+GOOFY), 'stance')}` : ''}<span class="c-view">${tr('视角')}</span>${seg(VIEW(), S.view, 'view')}<span>${tr('速度')}</span>${seg([['1', tr('实速')], ['0.5', tr('半速')], ['0.2', tr('慢放')]].map(([k, n]) => [k, n.replace(' speed', '')]), String(spd()), 'speed')}</div><div class="slang"><span>${tr('语言')}</span><div role="group" aria-label="${tr('语言')}">${[['', tr('跟随浏览器')], ['zh', '中文', 'zh-CN'], ['en', 'English', 'en']].map(([k, n, l]) => `<button data-a="lang" data-v="${k}"${l ? ` lang="${l}"` : ''} aria-pressed="${pick === k}">${n}</button>`).join('')}</div></div><button class="fbm" data-fb>${tr('提意见')}<svg width="8" height="14" viewBox="0 0 8 14" aria-hidden="true"><path d="M1 1l6 6-6 6" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg></button>`;
  const contents = () => mapRow() + (level().c.length > 1 ? `<h3>${tr('这一课')}</h3><div class="steps">${level().c.map((_, i) => `<button data-a="step" data-v="${i}" class="${i === S.ch ? 'on' : ''}"><i>${i + 1}</i>${chName(i)}</button>`).join('')}</div>` : '') + snowRow();
  const inCard = () => small ? menu : ''; // 手机的步骤列表和设置开在卡片里，电脑开在弹出面板里
  const nextName = () => inCard() === 'set' ? tr('完成') : ahead(); // 主按钮写清楚下一页是什么
  function draw(slide) {
    const h0 = box.offsetHeight, inner = inCard(), n = level().c.length;
    const swap = slide && swapFault(); if (!swap) { txt.innerHTML = inner === 'set' ? settings() : inner === 'list' ? contents() : lesson(); shown = !inner && tabs() ? S.fi : -1; } card.classList.toggle('menu', !!inner); card.classList.toggle('list', inner === 'list');
    const pop = $('pop'); pop.hidden = small || !menu; if (!pop.hidden) { pop.className = 'p' + menu; pop.innerHTML = menu === 'set' ? settings() : stages(); }
    if (!small) { $('mlay').innerHTML = opts(LAYER(), mode(), 'layer'); $('mview').innerHTML = opts(VIEW(), S.view, 'view'); }
    $('mseg').dataset.n = n; $('mseg').innerHTML = level().c.map((_, i) => `<button data-a="step" data-v="${i}" class="${i <= S.ch ? 'on' : ''}"${i === S.ch && (!tabs() || level().c[i].tiers) ? ` style="--f:${(nth() + 1) / many() * 100}%"` : ''} aria-label="${i + 1} ${chName(i)}"${small ? '' : ` title="${i + 1} ${chName(i)}"`}${i === S.ch ? ' aria-current="step"' : ''}><em><i>${i + 1}</i>${chName(i)}</em></button>`).join('');
    $('mname').firstElementChild.textContent = level().name; $('mname').querySelector('span').innerHTML = n > 1 ? place() : level().goal; $('mname').setAttribute('aria-expanded', menu === 'list'); $('mset').setAttribute('aria-expanded', menu === 'set');
    if (!small) { const P = phases(); $('names').className = P.length > 5 ? 'many' : ''; $('names').innerHTML = P.map((p, i) => `<span style="left:${i / P.length * 100}%">${p}</span>`).join(''); }
    $('mgo').classList.toggle('up', !inner && atEnd()); if (atEnd() && after() != null) { ready(S.lv); ready(after()); } $('mgo').innerHTML = `<span>${nextName()}</span>${inner === 'set' ? '' : ARW}`; $('mback').disabled = !S.pg && !S.ch && after(-1) == null;
    if (slide && !swap) { txt.style.setProperty('--d', dir); txt.classList.remove('in'); void txt.offsetWidth; txt.classList.add('in'); }
    document.body.classList.toggle('sky', !!level().funny); document.body.classList.toggle('fold', gaming()); tick(); box.style.height = 'auto'; const h1 = box.offsetHeight; if (slide && h0 && h0 !== h1 && !still.matches) { box.style.height = h0 + 'px'; void box.offsetHeight; box.style.height = h1 + 'px'; }
    const on = txt.querySelector('.chips .on'); if (on) { const p = on.parentNode; p.scrollTo({ left: on.offsetLeft - p.offsetLeft - (p.clientWidth - on.offsetWidth) / 2, behavior: swap && !still.matches ? 'smooth' : 'instant' }); }
    if (S.ch || menu) hint.classList.add('off'); frameUp(); window.__url?.(); // 网址跟着换，见 link.js
  }
  // 错误之间切换：上面一排名称留在原位，只有下面的文字左右滑走，从手指松开时的位置接着走
  let shown = -1, drag = 0; const wide = () => txt.clientWidth, EASE = { duration: 300, easing: 'cubic-bezier(.2,.75,.25,1)', fill: 'both' };
  const clean = () => { txt.querySelectorAll('.pane.off').forEach(e => e.remove()); const p = txt.querySelector('.pane'); if (p) { p.getAnimations().forEach(a => a.cancel()); p.style.transform = ''; } };
  const beside = (html, x) => { const p = txt.querySelector('.pane'), e = document.createElement('div'); e.className = 'pane off'; e.setAttribute('aria-hidden', 'true'); e.innerHTML = html; e.style.cssText = `left:${p.offsetLeft}px;top:${p.offsetTop}px;width:${p.offsetWidth}px;transform:translateX(${x}px)`; txt.append(e); return e; };
  const glide = (e, a, b) => e.animate([{ transform: `translateX(${a}px)` }, { transform: `translateX(${b}px)` }], EASE);
  function swapFault() {
    const p = txt.querySelector('.pane'), all = tabs(), chips = txt.querySelectorAll('.chips button'); if (menu || shown < 0 || !p || !all || chips.length !== all.length || chips[0].textContent !== (all[0].name || all[0].t)) return false;
    const old = p.innerHTML, way = Math.sign(S.fi - shown), x = drag; drag = 0; clean(); p.classList.remove('in'); shown = S.fi; p.innerHTML = pane(step()); const sn = txt.querySelector('.sn'); if (sn) sn.innerHTML = place(); // 电脑上的编号写在文字里，也要跟着换
    chips.forEach((b, i) => { b.classList.toggle('on', i === S.fi); b.setAttribute('aria-pressed', i === S.fi); });
    if (still.matches) return true; if (!way) { txt.style.setProperty('--d', dir); void p.offsetWidth; p.classList.add('in'); return true; }
    const e = beside(old, x); glide(p, x + way * wide(), 0).onfinish = a => a.target.cancel(); glide(e, x, -way * wide()).onfinish = () => e.remove(); return true;
  }
  const frameUp = () => { if (gaming()) { low = H - 215; return; } if (!small) { if (upright.matches && !window.__film) low = floor(); return; } const t = card.getBoundingClientRect().top - $('app').getBoundingClientRect().top; if (Math.abs(t - low) > .5) { low = t; $('app').style.setProperty('--card', H - t + 'px'); } };
  function choose(i) { // 在这一节里换一个错误或练习：动作、镜头和文字一起换
    const same = S.fi === i && !gaming(); if (gaming()) unfold(); more = false; S.fi = i; S.mode = 'both'; if (step().tiers?.[i].at != null) { if (!same) go(S.lv, S.ch, i); return; } if (step().drills || step().tiers || step().fun) { if (!same) toDrill(i); } else { if (!same) { showFault(); text(); } setView(step().cam); } draw(true);
  }
  function go_() { menu = ''; more = false; S.mode = 'both'; draw(true); }
  function step_() { menu = ''; draw(true); }
  function next() {
    if (inCard() === 'set') { menu = ''; return draw(true); }
    dir = 1; forward();
  }
  function back() { if ($('mback').disabled) return; dir = -1; backward(); }
  function tick() {
    if (!st) return; const c = step(); if (c.seq) txt.querySelectorAll('.beats span').forEach((e, k) => { e.classList.toggle('on', k === (stepping() ? S.pg : S.at)); e.classList.toggle('was', stepping() && k < S.pg); });
    const v = $('mv1'); if (v) { v.textContent = Math.round((st.m.board ? st.legs.find(g => g.front) : st.m.A ? st.outer : st.legs[0]).share * 100) + '%'; $('mv2').textContent = st.load.toFixed(1); }
  }
  $('m').onclick = e => {
    const b = e.target.closest('[data-a]'); if (!b) return; const { a, v } = b.dataset;
    if (a === 'map') { menu = ''; draw(); return openMap(); }
    if (a === 'step') { dir = +v < S.ch ? -1 : 1; go(S.lv, +v); return; } if (a === 'jump') { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); return jump(v); } if (a === 'more') { more = !more; shown = -1; return draw(); } if (a === 'tab') { dir = +v < S.fi ? -1 : 1; choose(+v); return; }
    if (a === 'beat') return toStep(+v); if (a === 'stage') { go(+v, 0); return; } if (a === 'mode') S.mode = v;
    if (a === 'lang') { setLang(v); return draw(); } if (a === 'layer') { S.layers.mus = +(v === 'mus'); S.layers.bone = +(v === 'bone'); if (v === 'skin') S.layers.force = 0; }
    if (a === 'force') { S.layers.force = +v; if (+v && mode() === 'skin') S.layers.bone = 1; } if (a === 'stance') stance(v === '1'); if (a === 'speed') setSpd(+v); if (a === 'view') setView(v); ui(); draw();
  };
  const toggle = k => { menu = menu === k ? '' : k; dir = 1; draw(small); }, close = () => { if (small || !menu) return; const b = $(menu === 'set' ? 'mset' : 'mname'); menu = ''; draw(); b.focus({ preventScroll: true }); };
  $('gl').addEventListener('pointerdown', () => { if (inCard() === 'list') toggle('list'); }); // 手机上点雪场就收起
  addEventListener('pointerdown', e => { if (!small && menu && !e.target.closest('#pop,#mset,#mname')) { menu = ''; $('pop').hidden = true; $('mname').setAttribute('aria-expanded', false); $('mset').setAttribute('aria-expanded', false); } }); // 只收面板，不重画按钮，不然这一下点按没有反应
  const marks = () => document.querySelectorAll('#mrow [data-a],#pop .set [data-a]').forEach(b => { const now = { layer: mode(), view: S.view, force: String(+!!S.layers.force), speed: String(spd()), mode: S.mode, stance: String(+GOOFY) }[b.dataset.a]; if (now != null) b.setAttribute('aria-pressed', b.dataset.v === now); });
  $('mname').onclick = () => toggle('list'); $('mset').onclick = () => toggle('set'); $('mgo').onclick = next; $('mback').onclick = back;
  // 在文字上左右滑动：常见错误里切换到前后一个错误，其他步骤翻页；在画面上拖动是旋转人物
  let hold = null; // 正在滑动的手指：起点、方向是否已认定为横向、从侧面露出来的那一条
  const beyond = way => { return tabs()?.[S.fi + way]; };
  const drop = () => { if (!hold) return; const { x, peek } = hold; hold = null; txt.style.transform = ''; const p = txt.querySelector('.pane'); if (!p || !peek) return clean(); if (still.matches) return clean(); p.style.transform = ''; glide(p, x, 0).onfinish = a => a.target.cancel(); glide(peek, x + peek.way * wide(), peek.way * wide()).onfinish = () => peek.remove(); };
  box.onpointerdown = e => { if (hold) return drop(); if (e.pointerType === 'mouse' || inCard() || e.target.closest('.chips')) return; clean(); hold = { id: e.pointerId, x0: e.clientX, y0: e.clientY, t: e.timeStamp, x: 0, side: false, peek: null }; };
  box.onpointermove = e => {
    if (!hold || e.pointerId !== hold.id) return; const d = e.clientX - hold.x0, y = e.clientY - hold.y0; if (!hold.side) { if (Math.abs(d) < 8 || Math.abs(d) <= Math.abs(y)) return; hold.side = true; }
    const way = d < 0 ? 1 : -1, c = beyond(way), p = txt.querySelector('.pane'); if (hold.peek && (!c || hold.peek.way !== way)) { hold.peek.remove(); hold.peek = null; }
    if (!c) { hold.x = d * .35; if (p) p.style.transform = ''; txt.style.transform = `translateX(${hold.x.toFixed(1)}px)`; return; } // 前后没有错误了，或不是常见错误：只跟一点点
    hold.x = d; txt.style.transform = ''; if (!hold.peek) { p.classList.remove('in'); { const m = more; more = false; hold.peek = beside(pane(c), 0); more = m; } hold.peek.way = way; } p.style.transform = `translateX(${d}px)`; hold.peek.style.transform = `translateX(${d + way * wide()}px)`;
  };
  box.onpointerup = e => {
    if (!hold || e.pointerId !== hold.id) return; const { x0, y0, t, x } = hold, d = e.clientX - x0, a = Math.abs(d), way = d < 0 ? 1 : -1; if (a <= 1.4 * Math.abs(e.clientY - y0) || (a <= 44 && !(a > 20 && a / (e.timeStamp - t) > .4))) return drop();
    hold = null; txt.style.transform = ''; dir = way; if (beyond(way)) { drag = x; return choose(S.fi + way); } clean();
    if (way > 0) return next(); const p = level().c[S.ch - 1], last = S.ch && !S.pg && subs(p); back(); if (last) choose(last.length - 1); // 滑过第一个或最后一个，就到前后的章节
  };
  box.onpointercancel = drop;
  gl.addEventListener('pointermove', () => { if (ptr.size && !hint.className) { hint.className = 'off'; try { localStorage.setItem('naohua-hint', '1'); } catch (e) { } } });
  let tall = roomy();
  function dock() { // 时间轴只有一份：手机上放进课程卡，电脑上是左下的播放条
    menu = ''; document.body.classList.toggle('desk', !phone.matches); if (phone.matches) $('mnav').before($('mrow')); else $('m').append($('mrow'));
    size(); draw();
  }
  phone.addEventListener('change', dock); new ResizeObserver(frameUp).observe(card); new ResizeObserver(() => { box.style.height = 'auto'; frameUp(); if (tall !== roomy()) { tall = roomy(); draw(); } }).observe($('app')); dock();
  return { go: go_, step: step_, draw, choose: i => { dir = 1; choose(i); }, tick, marks, close };
})();
// 拉动窗口时：画布一改大小就会被清空，要在同一帧里马上补画，不然会断掉。这段时间人物停住，松手后再接着滑
new ResizeObserver(() => { size(); if (!last) return; S.pv = 0; if ($('map').hidden) { draw(0); seenKey = lookKey(); } restAt = hold = performance.now() + 250; }).observe(gl);
(async () => {
  try {
    const nap = () => new Promise(ok => setTimeout(ok)), size = +$('load').dataset.bytes || 436e3; __boot.to(.12);
    const r = await fetch('body.bin'); if (!r.ok) throw Error('body.bin ' + r.status); const rd = r.body.getReader(); let file = new Uint8Array(size), n = 0;
    for (;;) { const { done, value } = await rd.read(); if (done) break; if (n + value.length > file.length) { const f = new Uint8Array((n + value.length) * 2); f.set(file); file = f; } file.set(value, n); n += value.length; __boot.to(.12 + .74 * Math.min(1, n / size)); }
    warm(); let i = 0, seen = performance.now(); for (const d of BODY_PACK.open(file.subarray(0, n))) { build(d); i++; if (performance.now() - seen > 12) { __boot.to(.86 + .1 * i / d.count); await nap(); seen = performance.now(); } } // 分段搭建，加载动画不卡住
  } catch (e) { __boot.fail(e); console.error(e); return; }
  window.__app = { fold, gaming, kit: { S, FUN, hill, std, mesh, puff, now, eye, still, ui },  side: setSide, board: onBoard, S, go, openMap, closeMap, eye, scene, R3, settle() { const k = bad() ? kind() : ''; for (const q in S.ew) delete S.ew[q]; if (k) S.ew[k] = 1; if (S.goal) Object.assign(eye, S.goal); S.goal = null; }, render() { S.deep = S.layers.mus || S.layers.bone ? 1 : 0; S.peel = S.layers.mus ? 1 : 0; draw(0); } }; document.fonts?.addEventListener?.('loadingdone', () => Object.values(tagEls).forEach(e => { e.w = 0; fontTick++; })); document.fonts?.ready.then(() => Object.values(tagEls).forEach(e => e.w = 0));
  window.__skyGo?.(); await Promise.race([document.fonts?.ready, new Promise(ok => setTimeout(ok, 1200))]); await __boot.full(); { const { mus, bone } = S.layers; S.layers.mus = S.deep = S.peel = 1; draw(0); R3.compile(scene, cam); S.layers.mus = mus; S.layers.bone = bone; S.deep = mus || bone ? 1 : 0; S.peel = mus; } /* 肌肉和骨骼先画一遍，第一次切换才不卡 */ draw(0); // 第一帧最费时，等 logo 画完整、停住后再画，看不出卡顿
  const g = R3.getContext(); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, new Uint8Array(4)); // 等显卡真的画完
  __boot.done(() => requestAnimationFrame(frame));
})();
}
