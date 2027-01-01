global.THREE=require('../src/three.min.js');const fs=require('fs');
(0,eval)(fs.readFileSync(process.argv[2]||require('path').join(__dirname,'../src/pose.js'),'utf8').replace(/^const |^let /gm,'var '));
// 每个关节（相对骨盆中心）的速度与加速度，单位 m/s、m/s²；时间按 half 秒一个弯
const N=800;for(let L=0;L<5;L++)for(const e of [0,1]){const T=MOVES[L].half*2,dt=T/N,Q={};for(let i=0;i<N;i++){const s=solve(L,i/N*2*Math.PI,e,[7,9,13,15,22][L]*Math.PI/180);const o=s.root;
 s.legs.forEach((g,k)=>{const n='LR'[k];for(const j of ['knee','ankle','hip','hand','elbow','tip'])(Q[n+j]??=[]).push(g[j].clone().sub(o));(Q[n+'kneeN']??=[]).push(g.n.clone().multiplyScalar(.3));});
 [[0,'pelv'],[2,'chest'],[4,'head']].forEach(([b,n])=>{const E=s.bones[b].elements;(Q[n+'Rot']??=[]).push(new THREE.Vector3(E[0],E[1],E[2]).multiplyScalar(.3))});(Q.com??=[]).push(s.com.clone().sub(o));}
 const out=[];for(const k in Q){const q=Q[k];let mv=0,ma=0,at=0,jm=0,sum=0;for(let i=0;i<N;i++){const a=q[(i+N-1)%N],b=q[i],c=q[(i+1)%N];const v=c.clone().sub(a).length()/2/dt,ac=c.clone().add(a).addScaledVector(b,-2).length()/dt/dt;sum+=ac*ac;mv=Math.max(mv,v);if(ac>ma){ma=ac;at=i/N*2}}out.push([k,mv,ma,ma/Math.sqrt(sum/N),at])}
 out.sort((a,b)=>b[2]-a[2]);console.log('L'+L,'err'+e,out.slice(0,9).map(r=>`${r[0]} v${r[1].toFixed(1)} a${r[2].toFixed(0)} pk${r[3].toFixed(1)}@${r[4].toFixed(2)}π`).join(' | '))}
