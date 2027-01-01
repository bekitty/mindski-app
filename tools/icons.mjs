// 从 src/favicon.svg 生成 favicon.ico 和 favicon-192.png。Google 的图标支持格式里没有 SVG，所以网页用这两个
import { chromium } from 'playwright-core'; import fs from 'fs';
const svg = fs.readFileSync('src/favicon.svg', 'utf8'), b = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox'] }), pg = await b.newPage();
const png = async n => { await pg.setViewportSize({ width: n, height: n }); await pg.setContent(`<style>body{margin:0}svg{display:block;width:${n}px;height:${n}px}</style>` + svg); return pg.screenshot({ omitBackground: true }); };
fs.writeFileSync('src/favicon-192.png', await png(192));
// ICO：文件头，每个尺寸一条目录，后面直接放 PNG
const sizes = [16, 32, 48], pics = []; for (const n of sizes) pics.push(await png(n)); await b.close();
const head = Buffer.alloc(6 + 16 * sizes.length); head.writeUInt16LE(1, 2); head.writeUInt16LE(sizes.length, 4); let at = head.length;
sizes.forEach((n, i) => { const o = 6 + 16 * i; head[o] = head[o + 1] = n; head.writeUInt16LE(1, o + 4); head.writeUInt16LE(32, o + 6); head.writeUInt32LE(pics[i].length, o + 8); head.writeUInt32LE(at, o + 12); at += pics[i].length; });
fs.writeFileSync('src/favicon.ico', Buffer.concat([head, ...pics]));
