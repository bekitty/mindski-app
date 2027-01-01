// film.mjs 端口 动作编号...：拍路线图小片（480×640），写进 src/stage/。先 npm run build
import {chromium} from 'playwright-core';import http from 'http';import fs from 'fs';import path from 'path';import {execFileSync} from 'child_process';
const D=path.resolve('dist');http.createServer((q,r)=>{const f=path.join(D,q.url.split('?')[0]==='/'?'index.html':q.url.split('?')[0]);if(!fs.existsSync(f)){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':{'.html':'text/html','.js':'text/javascript','.json':'application/json'}[path.extname(f)]||'application/octet-stream'});r.end(fs.readFileSync(f))}).listen(+process.argv[2]);
const b=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const [w,h]=(process.env.VP||'1000x800').split('x').map(Number);const pg=await (await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:1,isMobile:true,hasTouch:true,ignoreHTTPSErrors:true})).newPage();pg.on('pageerror',e=>console.log('ERR',e.message));
await pg.addInitScript(()=>{window.__stop=1;window.__film=1});await pg.goto('http://127.0.0.1:'+process.argv[2]+'/#see=3');await pg.waitForFunction(()=>window.__app&&document.getElementById('load').hidden,null,{timeout:60000});await pg.waitForTimeout(1000);let n=0;
const fps=24,G=process.env.TEST?1:0;
const box=await pg.evaluate(()=>{const s=document.createElement('style');s.textContent='#app{display:block!important}#gl{height:640px!important;width:480px!important}#m{display:none!important}#app::before{display:none!important}';document.head.append(s);dispatchEvent(new Event('resize'));return [gl.width,gl.height]});
for(const l of process.argv.slice(3).map(Number)){
  const dir='/tmp/film/'+l;fs.rmSync(dir,{recursive:true,force:true});fs.mkdirSync(dir,{recursive:true});
  const n=await pg.evaluate(([l,fps])=>{const A=__app;A.go(l,0);const L=LEVELS[l],s=L.shot;if(s?.fi)A.S.fi=s.fi;A.S.play=false;A.S.to=null;return Math.round(MOVES[(L.c[0].tiers||L.c[0].fun)?.[A.S.fi].mv??L.mv??l].half*2*fps)},[l,fps]);
  const t0=Date.now();for(let i=0;i<n;i+=G?Math.floor(n/3):1){const d=await pg.evaluate(([i,n,l])=>{const A=__app,S=A.S;const v=LEVELS[l].shot||{phase:l===6?.48:.25,az:20,el:15,r:4.7*(MOVES[S.lv].A>4||l>10?1.12:1),y:l>10?.12:0},q={az:v.az,el:v.el,r:v.r,y:v.y};S.phase=(v.phase+i/n*2)*Math.PI;S.loop=null;S.goal=null;Object.assign(A.eye,q);A.settle?.();Object.assign(A.eye,q);A.render();return document.getElementById('gl').toDataURL('image/jpeg',.92)},[i,n,l]);fs.writeFileSync(`${dir}/${String(i).padStart(4,'0')}.jpg`,Buffer.from(d.split(',')[1],'base64'))}
  console.log(l,n,'帧',((Date.now()-t0)/1000).toFixed(0)+'s',box);
  if(!G){const o='src/stage/';fs.mkdirSync(o,{recursive:true});execFileSync('ffmpeg',['-v','error','-y','-framerate',fps,'-i',dir+'/%04d.jpg','-c:v','libx264','-crf','25','-preset','slow','-pix_fmt','yuv420p','-movflags','+faststart',o+l+'.mp4']);fs.copyFileSync(dir+'/0000.jpg',o+l+'.jpg')}
}
if(!G)await import('./covers.mjs');
await b.close();process.exit(0);