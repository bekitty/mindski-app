// covers.mjs：把 src/stage/ 的封面（jpg）做成网页用的小图（webp），再把每张缩成拇指大小写进 src/covers.js，图还没到时先垫在底下。换了封面就运行一次，film.mjs 拍完会自动运行
import fs from 'fs';import {execFileSync} from 'child_process';
const o='src/stage/',list=fs.readdirSync(o).filter(f=>/^\d+\.jpg$/.test(f)).map(f=>parseInt(f)).sort((a,b)=>a-b),webp=(i,q,...more)=>execFileSync('ffmpeg',['-v','error','-i',o+i+'.jpg',...more,'-c:v','libwebp','-quality',q,'-compression_level','6','-map_metadata','-1','-f','webp','-'].map(String));
const tiny=list.map(i=>{fs.writeFileSync(o+i+'.webp',webp(i,80));return webp(i,40,'-vf','scale=18:24:flags=area').toString('base64')});
fs.writeFileSync('src/covers.js','// 由 tools/covers.mjs 生成，不要手改。每个动作的封面缩成 18×24，图还没到时先显示它\nconst TINY = [\n'+tiny.map(t=>`  '${t}',\n`).join('')+'];\n');
console.log(list.length,'张，共',Math.round(list.reduce((s,i)=>s+fs.statSync(o+i+'.webp').size,0)/1024),'KB，拇指图',tiny.join('').length,'字节');
