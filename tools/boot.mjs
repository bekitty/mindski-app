// boot.mjs OUT 宽x高 [KB每秒] [语言]：限速打开网站，按时间拍下加载过程，存到 OUT。例：node tools/boot.mjs /tmp/boot 393x590 600 zh-CN
import {chromium} from 'playwright-core';import http from 'http';import fs from 'fs';import path from 'path';import zlib from 'zlib';
const [,,out,vp='1280x800',kb='600',locale='zh-CN']=process.argv,[width,height]=vp.split('x').map(Number),D=path.resolve('dist'),T={'.html':'text/html','.js':'text/javascript','.json':'application/json','.svg':'image/svg+xml','.woff2':'font/woff2','.jpg':'image/jpeg','.mp4':'video/mp4'},hits={};
fs.mkdirSync(out,{recursive:true});const zz=t=>new Promise(r=>setTimeout(r,t));let line=Promise.resolve();
const sv=http.createServer((q,r)=>{const u=q.url.split('?')[0],f=path.join(D,u==='/'?'index.html':u);hits[u]=(hits[u]||0)+1;if(!fs.existsSync(f)||process.env.MISS===u){r.writeHead(404);return r.end()}
  const x=path.extname(f),z=/html|js|json|svg/.test(x),b=z?zlib.gzipSync(fs.readFileSync(f)):fs.readFileSync(f);r.writeHead(200,{'content-type':T[x]||'',...(z?{'content-encoding':'gzip'}:{})});
  (async()=>{for(let i=0;i<b.length;i+=8192){const c=b.subarray(i,i+8192);await(line=line.then(()=>zz(8000/+kb)));r.write(c)}r.end()})()}).listen(0);
const b=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const pg=await(await b.newContext({viewport:{width,height},locale,isMobile:width<600,hasTouch:width<600,reducedMotion:process.env.CALM?'reduce':'no-preference'})).newPage();pg.on('pageerror',e=>console.log('ERR',e.message));
await pg.addInitScript(()=>{window.__log=[];const f=()=>{const l=document.getElementById('load'),r=l&&l.firstElementChild;if(l)__log.push([Math.round(performance.now()),+r.getAttribute('aria-valuenow'),l.className,l.hidden]);l&&l.hidden||requestAnimationFrame(f)};requestAnimationFrame(f)});
const cdp=await pg.context().newCDPSession(pg);let n=0;cdp.on('Page.screencastFrame',e=>{fs.writeFileSync(path.join(out,String(n++).padStart(4,'0')+'_'+Math.round(e.metadata.timestamp*1000%1e7)+'.jpg'),Buffer.from(e.data,'base64'));cdp.send('Page.screencastFrameAck',{sessionId:e.sessionId}).catch(()=>{})});
await cdp.send('Page.startScreencast',{format:'jpeg',quality:85});await pg.goto(`http://127.0.0.1:${sv.address().port}/`,{waitUntil:'commit'});
await pg.waitForFunction(()=>document.getElementById('load')?.hidden||document.querySelector('#wait button'),null,{timeout:90000});await zz(1500);
const log=await pg.evaluate(()=>__log);let gap=[0];for(let i=1;i<log.length;i++)if(log[i][0]-log[i-1][0]>gap[0])gap=[log[i][0]-log[i-1][0],...log[i-1]];
console.log('第一帧',log[0]?.[0],'毫秒，加载画面结束',log.at(-1)[0],'毫秒，最长停顿',gap.join(' '),'人体模型请求',Object.entries(hits).find(([k]) => k.endsWith('.bin'))?.[1],'次，共',n,'帧');await b.close();process.exit(0);
