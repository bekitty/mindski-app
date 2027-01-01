// en.mjs PORT 名 宽x高 mobile lang 列表(lv,ch,phase|map)
import {chromium} from 'playwright-core';import http from 'http';import fs from 'fs';import path from 'path';
const [,,port,nm,vp,mob,lg,...list]=process.argv,D=path.resolve('dist');http.createServer((q,r)=>{const u=q.url.split('?')[0],f=path.join(D,u==='/'?'index.html':u);if(!fs.existsSync(f)){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':{'.html':'text/html','.js':'text/javascript','.json':'application/json'}[path.extname(f)]||'application/octet-stream'});r.end(fs.readFileSync(f))}).listen(+port);
const b=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const [w,h]=vp.split('x').map(Number);
const pg=await(await b.newContext({viewport:{width:w,height:h},isMobile:mob==='1',hasTouch:mob==='1',locale:lg==='en'?'en-US':'zh-CN',ignoreHTTPSErrors:true})).newPage();pg.on('pageerror',e=>console.log(nm,'ERR',e.message));
await pg.goto('http://127.0.0.1:'+port+'/#see=3');await pg.waitForFunction(()=>window.__app&&document.getElementById('load').hidden,null,{timeout:60000});await pg.waitForTimeout(500);let n=0;
const chk=()=>pg.evaluate(()=>{const vis=e=>e.getClientRects().length;const han=[];const tw=document.createTreeWalker(document.getElementById('app'),4);let t;while(t=tw.nextNode())if(/[\u4e00-\u9fff]/.test(t.data)&&!t.parentElement.closest('#lang'))han.push(t.data);
 const cut=[...document.querySelectorAll('button,h1,h2,#names span')].filter(e=>vis(e)&&e.scrollWidth>e.clientWidth+1&&getComputedStyle(e).display!=='inline').map(e=>e.textContent);
 const ns=[...document.querySelectorAll('#names span')].filter(vis).map(e=>e.getBoundingClientRect());let ov=0;ns.forEach((r,i)=>{if(i&&ns[i-1].right>r.left)ov++});
 return {lang:document.documentElement.lang,title:document.title,han:han.length,ex:han.slice(0,3),cut,ov,sw:document.documentElement.scrollWidth-innerWidth,bar:document.getElementById('mrow').scrollWidth-document.getElementById('mrow').clientWidth}});
// 实时运行：进入错误页后应自动慢放，出错时刻最慢；换错误、怎么改都继续放；离开后恢复原速度
const g=()=>pg.evaluate(()=>[__app.S.lv,__app.S.ch,__app.S.fi,__app.S.mode,'放'+__app.S.play,'相位'+(__app.S.phase/Math.PI).toFixed(2),'速'+__app.S.pv.toFixed(3),'倍速'+(LEVELS[__app.S.lv].c[__app.S.ch].faults?__app.S.fs??.2:__app.S.speed)].join(' '));
const zz=t=>pg.waitForTimeout(t);await zz(800);const T=a=>pg.evaluate(a);
for(const [l,c] of [[3,5],[1,5]]){await pg.evaluate(([l,c])=>__app.go(l,c),[l,c]);await zz(2500);console.log('进入',await g());await zz(2500);console.log('之后',await g())}
await pg.evaluate(()=>__app.go(2,5));await zz(1500);
if(mob==='1'){await T(()=>mgo.click());await zz(1500);console.log('怎么改',await g());await T(()=>mgo.click());await zz(2500);console.log('下一个',await g())}else{await T(()=>document.querySelectorAll('.chips button')[2].click());await zz(2500);console.log('第三个',await g())}
await T(()=>play.click());await zz(1500);const a=await g();await zz(800);console.log('暂停',a,'|',await g());await T(()=>__app.go(2,0));await zz(1500);console.log('回整体',await g());
// 速度曲线
console.log('错误速度',await T(()=>{const A=__app;A.go(2,5);return 'ok'}));await b.close();process.exit(0);
