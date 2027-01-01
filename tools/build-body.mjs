// 从 open-anatomy-3d 的男性模型生成 body.json：骨骼、肌肉（简化并绑定），以及重新网格化的滑雪服
import {NodeIO} from '@gltf-transform/core';import {ALL_EXTENSIONS} from '@gltf-transform/extensions';import {MeshoptDecoder,MeshoptSimplifier as S} from 'meshoptimizer';import fs from 'fs';
await MeshoptDecoder.ready;await S.ready;
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':MeshoptDecoder});
const doc=await io.read(process.env.MODEL||'node_modules/open-anatomy-3d/models/anatomy-male.glb');
// 骨骼编号：0 骨盆 1 腰 2 胸 3 颈 4 头；左 5 大腿 6 小腿 7 脚 8 上臂 9 前臂 10 手；右 11..16；17/18 左右肩带
const B={thigh:[5,11],shin:[6,12],foot:[7,13],uarm:[8,14],farm:[9,15],gird:[17,18]},NB=19;
const ss=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)};
const J={hip:[.0957,.8943,-.024],knee:[.0755,.4495,-.025],ankle:[.0872,.0658,-.037],sh:[.1660,1.3945,-.020],el:[.2102,1.1238,-.0317],wr:[.2526,.8911,.0138]};
const two=(a,b,w)=>[[a,1-w],[b,w]];
function trunk(y){for(const [c,w,a,b] of [[1.01,.05,0,1],[1.10,.045,1,2],[1.47,.035,2,3],[1.56,.03,3,4]])if(y<c+w)return two(a,b,ss(c-w,c+w,y));return [[4,1]]}
function leg(p,s){const i=s>0?0:1,y=p[1];
  if(y>.72){const ax=Math.abs(p[0]),f=ss(-.07,.05,p[2]);const c=(.835+ax*.25)*(1-f)+(.835+ax*.75)*f;return two(0,B.thigh[i],ss(-.06,.06,c-y))}
  if(y>.25)return two(B.thigh[i],B.shin[i],ss(-.05,.05,J.knee[1]-y));
  return two(B.shin[i],B.foot[i],ss(-.03,.03,.085-y))}
function proj(p,a,b,s){const d=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],q=[p[0]*s-a[0],p[1]-a[1],p[2]-a[2]];const L=Math.hypot(...d);return (q[0]*d[0]+q[1]*d[1]+q[2]*d[2])/L}
const Lu=Math.hypot(J.el[0]-J.sh[0],J.el[1]-J.sh[1],J.el[2]-J.sh[2]);
function arm(p,s){const i=s>0?0:1,t=proj(p,J.sh,J.el,s);if(t<Lu*.6)return two(B.gird[i],B.uarm[i],ss(-.03,.09,t));return two(B.uarm[i],B.farm[i],ss(-.045,.045,proj(p,J.el,J.wr,s)))}
// 肩带附近的肌肉：内侧跟胸廓，中段跟肩胛，外侧跟上臂
function girdle(p,s){const i=s>0?0:1,x=p[0]*s,y=p[1];const g=ss(.03,.1,x)*ss(1.2,1.31,y),u=ss(.145,.19,x)*ss(1.2,1.28,y);const o=trunk(y).map(([b,w])=>[b,w*(1-g)*(1-u)]);o.push([B.gird[i],g*(1-u)],[B.uarm[i],u]);return o}
const R=b=>()=>[[b,1]],L=[],add=(n,f,t,k,e=.012)=>L.push({n,f,t,k,e});
add('pelvis',R(0),3218,'bone');add('sternum',R(2),900,'bone');add('skull',R(4),7000,'bone');add('mandible',R(4),1500,'bone');add('teeth',R(4),1500,'bone');
add('spine_lumbar',p=>trunk(p[1]),5000,'bone');add('spine_thoracic',p=>trunk(p[1]),6000,'bone');add('spine_cervical',p=>trunk(p[1]),2500,'bone');
for(const [q,i,s] of [['l',0,1],['r',1,-1]]){
 add('ribs_'+q,R(2),7000,'bone');add('clavicle_'+q,R(B.gird[i]),400,'bone');add('scapula_'+q,R(B.gird[i]),2400,'bone');
 add('femur_'+q,R(B.thigh[i]),710,'bone');add('patella_'+q,()=>two(B.thigh[i],B.shin[i],.5),310,'bone');add('lower_leg_'+q,R(B.shin[i]),640,'bone');add('foot_'+q,R(B.foot[i]),2600,'bone');
 add('humerus_'+q,R(B.uarm[i]),850,'bone');add('forearm_'+q,R(B.farm[i]),400,'bone');
 for(const [m,t] of [['quadriceps',2462],['hamstrings',1416],['adductors',2562],['calf',3500],['shin_muscles',2600],['iliopsoas',1448],['gluteal',3930]])add(m+'_'+q,p=>leg(p,s),t,'mus',.006);
 add('back_muscles_'+q,p=>trunk(p[1]),8000,'mus',.006);
 for(const [m,t] of [['chest_muscles',1950],['trapezius',2800],['rotator_cuff',1650],['shoulder_muscles',5000]])add(m+'_'+q,p=>girdle(p,s),t,'mus',.006);
 add('neck_muscles_'+q,p=>trunk(p[1]),2500,'mus');
 for(const [m,t] of [['deltoid',1602],['upper_arm_muscles',2160],['forearm_muscles',4500]])add(m+'_'+q,p=>arm(p,s),t,'mus',.006);
}
add('abdominal_muscles',p=>trunk(p[1]),8000,'mus',.006);
const nodes={};for(const n of doc.getRoot().listNodes())if(n.getMesh())nodes[n.getName()]=n;
function load(name){const n=nodes[name],M=n.getWorldMatrix(),pos=[],idx=[];for(const pr of n.getMesh().listPrimitives()){const a=pr.getAttribute('POSITION'),o=pos.length/3,t=[];for(let i=0;i<a.getCount();i++){a.getElement(i,t);for(let r=0;r<3;r++)pos.push(M[r]*t[0]+M[4+r]*t[1]+M[8+r]*t[2]+M[12+r])}for(const v of pr.getIndices().getArray())idx.push(v+o)}return weld(pos,idx)}
function weld(pos,idx,q=1e4){const m=new Map(),np=[],r=new Uint32Array(pos.length/3);for(let i=0;i<r.length;i++){const k=[0,1,2].map(j=>Math.round(pos[i*3+j]*q)).join();let v=m.get(k);if(v===undefined){v=np.length/3;m.set(k,v);np.push(pos[i*3],pos[i*3+1],pos[i*3+2])}r[i]=v}const ni=[];for(let i=0;i<idx.length;i+=3){const a=r[idx[i]],b=r[idx[i+1]],c=r[idx[i+2]];if(a!=b&&b!=c&&a!=c)ni.push(a,b,c)}return [np,ni]}
function compact(pos,idx,W){const m=new Map(),np=[],ni=[],nw=[];for(const v of idx){let k=m.get(v);if(k===undefined){k=np.length/3;m.set(v,k);np.push(pos[v*3],pos[v*3+1],pos[v*3+2]);W&&nw.push(W[v])}ni.push(k)}return [np,ni,nw]}
const out=[];let TV=0,TT=0;
function emit(name,kind,pos,idx,W){const N=pos.length/3,P=new Int16Array(N*3),w=new Uint8Array(N*8);TV+=N;TT+=idx.length/3;
 for(let i=0;i<N;i++){for(let j=0;j<3;j++)P[i*3+j]=Math.round(pos[i*3+j]*16000);const l=W[i].filter(x=>x[1]>.004).sort((a,b)=>b[1]-a[1]).slice(0,4),t=l.reduce((a,x)=>a+x[1],0);l.forEach(([b,v],k)=>{w[i*8+k]=b;w[i*8+4+k]=Math.round(v/t*255)})}
 const b=x=>Buffer.from(x.buffer).toString('base64');out.push(JSON.stringify({name,kind,p:b(P),w:b(w),i:b(new Uint16Array(idx))}))}
for(const e of L){let [pos,idx]=load(e.n);
 if(e.n.startsWith('forearm_m')){const q=[];for(let i=0;i<idx.length;i+=3)if([0,1,2].every(j=>pos[idx[i+j]*3+1]>.9))q.push(idx[i],idx[i+1],idx[i+2]);idx=q}
 if(idx.length/3>e.t*1.05){const [r]=S.simplify(new Uint32Array(idx),new Float32Array(pos),3,e.t*3,e.e,[]);idx=Array.from(r)}
 [pos,idx]=compact(pos,idx);const W=[];for(let i=0;i<pos.length/3;i++)W.push(e.f([pos[i*3],pos[i*3+1],pos[i*3+2]]));emit(e.n,e.k,pos,idx,W)}

/* 滑雪服：把皮肤转成体素，去掉手臂后按外展姿势接上袖子，平滑后重新取面。这样两腿、腋下都不会粘连 */
{
 const [sp,si]=load('skin'),h=.007,O=[-.62,.2,-.19],D=[178,226,56],N=D[0]*D[1]*D[2],id=(x,y,z)=>x+D[0]*(y+D[1]*z);let occ=new Float32Array(N);
 const hits=new Map();for(let i=0;i<si.length;i+=3){const t=[0,1,2].map(j=>[0,1,2].map(k=>(sp[si[i+j]*3+k]-O[k])/h));const d=(t[1][0]-t[0][0])*(t[2][1]-t[0][1])-(t[2][0]-t[0][0])*(t[1][1]-t[0][1]);if(!d)continue;
  for(let x=Math.max(0,Math.ceil(Math.min(t[0][0],t[1][0],t[2][0])-.5013));x+.5013<=Math.max(t[0][0],t[1][0],t[2][0])&&x<D[0];x++)for(let y=Math.max(0,Math.ceil(Math.min(t[0][1],t[1][1],t[2][1])-.5017));y+.5017<=Math.max(t[0][1],t[1][1],t[2][1])&&y<D[1];y++){const X=x+.5013-t[0][0],Y=y+.5017-t[0][1];const u=(X*(t[2][1]-t[0][1])-(t[2][0]-t[0][0])*Y)/d,v=((t[1][0]-t[0][0])*Y-X*(t[1][1]-t[0][1]))/d;if(u<0||v<0||u+v>1)continue;const k=x+D[0]*y;let l=hits.get(k);if(!l)hits.set(k,l=[]);l.push([t[0][2]+u*(t[1][2]-t[0][2])+v*(t[2][2]-t[0][2]),Math.sign(d)])}}
 for(const [k,l] of hits){const a=Math.min(...l.map(v=>v[0])),b=Math.max(...l.map(v=>v[0])),x=k%D[0],y=(k-x)/D[0];for(let z=Math.max(0,Math.ceil(a-.5));z+.5<b&&z<D[2];z++)occ[x+D[0]*(y+D[1]*z)]=1}
 const P=(x,y,z)=>[O[0]+(x+.5)*h,O[1]+(y+.5)*h,O[2]+(z+.5)*h];
 // 外展姿势的手臂
 const AB=52*Math.PI/180,rest=Math.atan2(J.el[0]-J.sh[0],J.sh[1]-J.el[1]),rot=AB-rest,cs=Math.cos(rot),sn=Math.sin(rot);
 const ab=p=>{const x=p[0]-J.sh[0],y=p[1]-J.sh[1];return [J.sh[0]+x*cs-y*sn,J.sh[1]+x*sn+y*cs,p[2]]};const E=ab(J.el),Wr=ab(J.wr);
 // 肩头、腋前和腋后：手臂从肩部的一整块里长出来，而不是一根等粗的圆管
 const on=(t,z=0)=>[0,1,2].map(k=>J.sh[k]+(E[k]-J.sh[k])*t+(k===2?z:0)),SHOULDER=[[on(.02,-.004),on(.34,-.004),.071,.062],[on(.34,-.004),on(1),.062,.051],[[.115,1.33,-.078],on(.36,-.022),.062,.044],[[.105,1.24,-.075],on(.26,-.026),.055,.042],[[.10,1.325,.045],on(.34,.014),.058,.044],[[.085,1.425,-.045],on(.05,-.01),.05,.066]];
 const rib=[[1.06,.118,.085,0],[1.10,.13,.096,0],[1.16,.147,.106,0],[1.22,.160,.114,-.004],[1.29,.168,.116,-.01],[1.35,.160,.104,-.018],[1.40,.13,.075,-.025]];
 const cone=(p,a,b,ra,rb)=>{const d=[0,1,2].map(k=>b[k]-a[k]),q=[0,1,2].map(k=>p[k]-a[k]),L2=d[0]**2+d[1]**2+d[2]**2,t=Math.min(1,Math.max(0,(q[0]*d[0]+q[1]*d[1]+q[2]*d[2])/L2));return Math.hypot(q[0]-d[0]*t,q[1]-d[1]*t,q[2]-d[2]*t)<ra+(rb-ra)*t};
 // 骨盆前方取侧面高度，做成平整的裤裆
 const front=new Float32Array(D[1]);for(let y=0;y<D[1];y++){let m=-1;for(const sx of [-.082,.082]){const x=Math.floor((sx-O[0])/h);for(let z=D[2]-1;z>=0;z--)if(occ[id(x,y,z)]){m=Math.max(m,O[2]+(z+.5)*h);break}}front[y]=m}
 for(let z=0;z<D[2];z++)for(let y=0;y<D[1];y++)for(let x=0;x<D[0];x++){const k=id(x,y,z),p=P(x,y,z),ax=Math.abs(p[0]),Y=p[1];let v=occ[k];
  const axis=.166+(1.3945-Y)*.1633;if(Y<1.35?ax>Math.min(axis-.047,.178):Y<1.46&&ax>.15)v=0;
  if(Y>.60&&Y<.955&&ax<.082){const f=front[y]+.004+.010*(1-(ax/.082)**2);if(p[2]>f)v=0;else if(Y>.80&&p[2]>-.03)v=1}
  if(Y<.80&&ax<.004+(.80-Y)*.07)v=0;
  for(let i=0;i<rib.length-1;i++){const a=rib[i],b=rib[i+1];if(Y>=a[0]&&Y<b[0]){const t=(Y-a[0])/(b[0]-a[0]),m=j=>a[j]+(b[j]-a[j])*t;if((ax/m(1))**2.4+(Math.abs(p[2]-m(3))/m(2))**2.4<1)v=1}}
  const q=[ax,Y,p[2]];if(SHOULDER.some(s=>cone(q,...s))||cone(q,E,Wr,.051,.034)||cone(q,[.09,1.415,-.03],J.sh,.04,.056))v=1;occ[k]=v}
 const g=[.054,.244,.404,.244,.054];for(let pass=0;pass<3;pass++)for(const st of [1,D[0],D[0]*D[1]]){const o=new Float32Array(N);for(let i=2*st;i<N-2*st;i++)o[i]=occ[i-2*st]*g[0]+occ[i-st]*g[1]+occ[i]*g[2]+occ[i+st]*g[3]+occ[i+2*st]*g[4];occ=o}
 // surface nets
 const iso=.4,vid=new Int32Array(N).fill(-1);let pos=[],idx=[];const C=[];for(let c=0;c<8;c++)C.push([c&1,c>>1&1,c>>2&1]);
 for(let z=0;z<D[2]-1;z++)for(let y=0;y<D[1]-1;y++)for(let x=0;x<D[0]-1;x++){const v=C.map(c=>occ[id(x+c[0],y+c[1],z+c[2])]);let m=0;v.forEach((a,i)=>a>iso&&(m|=1<<i));if(m===0||m===255)continue;let s=[0,0,0],n=0;for(let a=0;a<8;a++)for(let e=1;e<8;e<<=1){const b=a|e;if(b===a)continue;if((v[a]>iso)!==(v[b]>iso)){const t=(iso-v[a])/(v[b]-v[a]);for(let k=0;k<3;k++)s[k]+=C[a][k]+(C[b][k]-C[a][k])*t;n++}}
  vid[id(x,y,z)]=pos.length/3;const q=P(x+s[0]/n,y+s[1]/n,z+s[2]/n);pos.push(...q)}
 const st=[1,D[0],D[0]*D[1]];for(let z=1;z<D[2]-1;z++)for(let y=1;y<D[1]-1;y++)for(let x=1;x<D[0]-1;x++){const i=id(x,y,z),a=occ[i]>iso;for(let k=0;k<3;k++){const b=occ[i+st[k]]>iso;if(a===b)continue;const u=st[(k+1)%3],w=st[(k+2)%3],q=[vid[i-u-w],vid[i-w],vid[i],vid[i-u]];if(q.some(t=>t<0))continue;a?idx.push(q[0],q[1],q[2],q[0],q[2],q[3]):idx.push(q[0],q[2],q[1],q[0],q[3],q[2])}}
 const nv=pos.length/3,nb=Array.from({length:nv},()=>new Set());for(let i=0;i<idx.length;i+=3)for(let j=0;j<3;j++){const a=idx[i+j],b=idx[i+(j+1)%3];nb[a].add(b);nb[b].add(a)}const nbs=nb.map(s=>[...s]);
 for(let it=0;it<14;it++){const l=it%2?-.42:.4,q=pos.slice();for(let i=0;i<nv;i++)for(let k=0;k<3;k++){let a=0;for(const u of nbs[i])a+=pos[u*3+k];q[i*3+k]+=(a/nbs[i].length-pos[i*3+k])*l}pos=q}
 // 权重：先硬分区，再沿表面扩散
 let W=Array.from({length:nv},()=>new Float32Array(NB));const Le=Math.hypot(E[0]-J.sh[0],E[1]-J.sh[1],E[2]-J.sh[2]);
 for(let i=0;i<nv;i++){const p=[pos[i*3],pos[i*3+1],pos[i*3+2]],s=p[0]>0?1:-1,k=s>0?0:1,ax=Math.abs(p[0]),y=p[1],t=proj(p,J.sh,E,s);let b;
  if(t>.0&&ax>.14&&y>1.05-.4*(ax-.14)&&proj(p,J.sh,E,s)>0&&ax>.165+(1.3945-y)*.2)b=proj(p,E,Wr,s)>0?B.farm[k]:B.uarm[k];
  else if(y>1.56)b=4;else if(y>1.47)b=3;else if(y>1.33&&ax>.085)b=B.gird[k];else if(y>1.10)b=2;else if(y>1.01)b=1;
  else{const f=ss(-.07,.05,p[2]),c=(.815+ax*.25)*(1-f)+(.835+ax*.75)*f;b=y>c?0:y>.4495?B.thigh[k]:B.shin[k]}W[i][b]=1}
 for(let it=0;it<70;it++){const Q=W.map((w,i)=>{const o=new Float32Array(NB),l=nbs[i].length;for(const u of nbs[i])for(let b=0;b<NB;b++)o[b]+=W[u][b];for(let b=0;b<NB;b++)o[b]=w[b]*.4+o[b]/l*.6;return o});W=Q}
 // 外扩 4 毫米，再把手臂从外展姿势还原到模型静止姿势
 const nr=new Float64Array(nv*3);for(let i=0;i<idx.length;i+=3){const [a,b,c]=[0,1,2].map(j=>idx[i+j]*3),u=[0,1,2].map(j=>pos[b+j]-pos[a+j]),w=[0,1,2].map(j=>pos[c+j]-pos[a+j]),x=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]];for(const v of [a,b,c])for(let j=0;j<3;j++)nr[v+j]+=x[j]}
 let vol=0;for(let i=0;i<idx.length;i+=3){const [a,b,c]=[0,1,2].map(j=>idx[i+j]*3);vol+=pos[a]*(pos[b+1]*pos[c+2]-pos[b+2]*pos[c+1])-pos[a+1]*(pos[b]*pos[c+2]-pos[b+2]*pos[c])+pos[a+2]*(pos[b]*pos[c+1]-pos[b+1]*pos[c])}
 if(vol<0){for(let i=0;i<idx.length;i+=3)[idx[i+1],idx[i+2]]=[idx[i+2],idx[i+1]];for(let i=0;i<nr.length;i++)nr[i]*=-1}
 for(let i=0;i<nv;i++){const l=Math.hypot(nr[i*3],nr[i*3+1],nr[i*3+2])||1;for(let j=0;j<3;j++)pos[i*3+j]+=nr[i*3+j]/l*.004}
 if(idx.length/3>34000){const [r]=S.simplify(new Uint32Array(idx),new Float32Array(pos),3,34000*3,.004,[]);idx=Array.from(r)}
 const wl=W.map(w=>Array.from(w).map((v,b)=>[b,v]));let cw;[pos,idx,cw]=compact(pos,idx,wl);
 for(let i=0;i<pos.length/3;i++){const s=pos[i*3]>0?1:-1,k=s>0?0:1,w=(cw[i].find(x=>x[0]===B.uarm[k])[1]+cw[i].find(x=>x[0]===B.farm[k])[1]);if(w<.004)continue;
  // 混合矩阵 (1-w)I + wR 的逆
  const x=pos[i*3]*s,y=pos[i*3+1],a=1-w+w*cs,b=w*sn,tx=w*(J.sh[0]-J.sh[0]*cs+J.sh[1]*sn),ty=w*(J.sh[1]-J.sh[0]*sn-J.sh[1]*cs),X=x-tx,Y=y-ty,d=a*a+b*b;pos[i*3]=s*(a*X+b*Y)/d;pos[i*3+1]=(-b*X+a*Y)/d}
 console.log('suit',pos.length/3,idx.length/3,'vol',vol/6);emit('skin','skin',pos,idx,cw);
}
fs.writeFileSync('src/body.json','[\n'+out.join(',\n')+'\n]\n');console.log(TV,TT,fs.statSync('src/body.json').size);
