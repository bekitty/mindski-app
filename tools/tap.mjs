// 真实点按流程。参数：端口 宽 高 语言
import {chromium} from 'playwright-core';import http from 'http';import fs from 'fs';import path from 'path';const D=path.resolve('dist');
http.createServer((q,r)=>{const u=q.url.split('?')[0],f=path.join(D,u==='/'?'index.html':u);if(!fs.existsSync(f)){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':{'.html':'text/html','.js':'text/javascript','.json':'application/json'}[path.extname(f)]||'application/octet-stream'});r.end(fs.readFileSync(f))}).listen(+process.argv[2]);
const b=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const pg=await(await b.newContext({viewport:{width:+process.argv[3],height:+process.argv[4]},isMobile:true,hasTouch:true,locale:process.argv[5],ignoreHTTPSErrors:true})).newPage();pg.on('pageerror',e=>console.log('ERR',e.message));await pg.addInitScript(()=>{window.__stop=1});await pg.goto('http://127.0.0.1:'+process.argv[2]+'/#see=3');await pg.waitForFunction(()=>window.__app&&document.getElementById('load').hidden,null,{timeout:60000});

const s=()=>pg.evaluate(()=>[__app.S.lv,__app.S.ch,'错误'+__app.S.fi,__app.S.mode,__app.S.view,'倍速'+__app.S.speed,document.querySelector('#mtext h2,#mtext .k')?.textContent,'→'+mgo.textContent].join(' '));
const sw=async(dx)=>pg.evaluate(dx=>{const f=(t,x)=>mbox.dispatchEvent(new PointerEvent(t,{clientX:x,clientY:400,bubbles:true}));f('pointerdown',200);f('pointermove',200+dx/2);f('pointerup',200+dx)},dx);
console.log('打开',await s());await pg.tap('#mgo');console.log('主按钮',await s());await pg.tap('#mgo');console.log('分步页',await s());await pg.tap('#mback');console.log('返回',await s());await sw(-90);console.log('左滑',await s());await sw(90);console.log('右滑',await s());
await pg.tap('#mseg button:nth-child(6)');console.log('点第6段',await s());await pg.tap('#mgo');console.log('怎么改',await s());await pg.tap('#mgo');console.log('下一个错误',await s());await pg.tap('.chips button:nth-child(4)');console.log('点第4个',await s());
await pg.tap('#mseg button:nth-child(7)');await pg.tap('#mback');console.log('从练习返回应到最后一个错误',await s());
await pg.tap('#mset');await pg.tap('[data-a=layer][data-v=bone]');await pg.tap('[data-a=view][data-v=side]');await pg.tap('[data-a=speed][data-v="0.2"]');console.log('设置',await s(),await pg.evaluate(()=>JSON.stringify(__app.S.layers)));await pg.tap('#mgo');console.log('完成',await s());
await pg.tap('#play');const p0=await pg.evaluate(()=>__app.S.play);await pg.evaluate(()=>{scrub.value=500;scrub.oninput({target:scrub})});console.log('播放',p0,'拖时间轴后暂停',await pg.evaluate(()=>!__app.S.play));
await pg.tap('#mname');console.log('目录',await s());await pg.tap('.tomap');console.log('路线图开',await pg.evaluate(()=>!document.getElementById('map').hidden));await pg.tap('[data-l="6"]');console.log('选半犁式',await s());
await pg.setViewportSize({width:1200,height:760});await pg.waitForTimeout(400);console.log('变宽：时间轴到播放条',await pg.evaluate(()=>[mrow.parentNode.id,document.body.className].join()));
await pg.setViewportSize({width:393,height:590});await pg.waitForTimeout(400);console.log('变窄',await pg.evaluate(()=>mrow.parentNode.id),await s());
await b.close();process.exit(0);
