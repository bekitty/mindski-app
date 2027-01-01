// 量每帧开销：把 GPU 绘制换成计数，只量脚本时间；并统计绘制次数、三角形、每秒帧数。参数：端口
// en.mjs PORT 名 宽x高 mobile lang 列表(lv,ch,phase|map)
import {chromium} from 'playwright-core';import http from 'http';import fs from 'fs';import path from 'path';
const [,,port,nm,vp,mob,lg,...list]=process.argv,D=path.resolve('dist');http.createServer((q,r)=>{const u=q.url.split('?')[0],f=path.join(D,u==='/'?'index.html':u);if(!fs.existsSync(f)){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':{'.html':'text/html','.js':'text/javascript','.json':'application/json'}[path.extname(f)]||'application/octet-stream'});r.end(fs.readFileSync(f))}).listen(+port);
const b=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const [w,h]=vp.split('x').map(Number);
const pg=await(await b.newContext({viewport:{width:w,height:h},isMobile:mob==='1',deviceScaleFactor:mob==="1"?3:1,hasTouch:mob==='1',locale:lg==='en'?'en-US':'zh-CN',ignoreHTTPSErrors:true})).newPage();pg.on('pageerror',e=>console.log(nm,'ERR',e.message));
await pg.goto('http://127.0.0.1:'+port+'/#see=3');await pg.waitForFunction(()=>window.__app&&document.getElementById('load').hidden,null,{timeout:60000});await pg.waitForTimeout(500);let n=0;
const chk=()=>pg.evaluate(()=>{const vis=e=>e.getClientRects().length;const han=[];const tw=document.createTreeWalker(document.getElementById('app'),4);let t;while(t=tw.nextNode())if(/[\u4e00-\u9fff]/.test(t.data)&&!t.parentElement.closest('#lang'))han.push(t.data);
 const cut=[...document.querySelectorAll('button,h1,h2,#names span')].filter(e=>vis(e)&&e.scrollWidth>e.clientWidth+1&&getComputedStyle(e).display!=='inline').map(e=>e.textContent);
 const ns=[...document.querySelectorAll('#names span')].filter(vis).map(e=>e.getBoundingClientRect());let ov=0;ns.forEach((r,i)=>{if(i&&ns[i-1].right>r.left)ov++});
 return {lang:document.documentElement.lang,title:document.title,han:han.length,ex:han.slice(0,3),cut,ov,sw:document.documentElement.scrollWidth-innerWidth,bar:document.getElementById('mrow').scrollWidth-document.getElementById('mrow').clientWidth}});

// 静止后不重画，但任何操作都要立刻唤醒
await pg.evaluate(()=>{__app.go(2,3)});const zz=t=>pg.waitForTimeout(t);await zz(9000);
const nd=()=>pg.evaluate(()=>window.__drawn);const chk2=async(name,f)=>{const a=await nd();await zz(600);const idle=await nd()-a;const b=await nd();await pg.evaluate(f);await zz(1200);console.log(name,'操作前重画',idle,'操作后重画',await nd()-b);await zz(5500)};
await chk2('换肌肉层',()=>{mset.click();document.querySelector('[data-a=layer][data-v=mus]').click()});await chk2('换视角',()=>document.querySelector('[data-a=view][data-v=side]').click());await chk2('关设置',()=>mgo.click());await chk2('拖时间轴',()=>{scrub.value=300;scrub.oninput({target:scrub})});await chk2('切回页面',()=>dispatchEvent(new Event('pageshow')));
await b.close();process.exit(0);
