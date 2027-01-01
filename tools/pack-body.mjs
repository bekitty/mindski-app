// 把 body.json 压成 body.bin，打包网站时自动运行。压完立刻解开核对：点、权重和面必须和原来完全一样，否则打包失败
import { createRequire } from 'module';
const PACK = createRequire(import.meta.url)('../src/unpack.js');

function writer() { // 和 unpack.js 里的 reader 对应
  let low = 0, range = 2 ** 32 - 1, cache = 0, wait = 1; const out = [];
  const shift = () => { if (low < 0xff000000 || low >= 2 ** 32) { const c = low >= 2 ** 32 ? 1 : 0; do { out.push(cache + c & 255); cache = 255; } while (--wait); cache = Math.floor(low / 2 ** 24) & 255; } wait++; low = low % 2 ** 24 * 256; };
  return {
    bit(P, i, v) { const p = P[i], x = (range >>> 12) * p; if (!v) { range = x; P[i] = p + ((4096 - p) >> 5); } else { low += x; range -= x; P[i] = p - (p >> 5); } while (range < 2 ** 24) { range *= 256; shift(); } return v ? 1 : 0; },
    end() { for (let i = 0; i < 5; i++) shift(); return Buffer.from(out); },
  };
}

export function pack(json) {
  const w = writer(), mesh = PACK.model(w), stat = [0, 0, 0, 0, 0];
  const raw = JSON.parse(json).map(d => { const b = (s, T) => { const x = Buffer.from(s, 'base64'); return new T(x.buffer.slice(x.byteOffset, x.byteOffset + x.length)); }; return { name: d.name, kind: d.kind, p: b(d.p, Int16Array), w: b(d.w, Uint8Array), i: b(d.i, Uint16Array) }; });
  const maps = raw.map(d => {
    const nv = d.p.length / 3, nt = d.i.length / 3, id = new Int32Array(nv).fill(-1), used = new Uint8Array(nt), by = new Map(); let n = 0, from = 0;
    for (let t = 0; t < nt; t++) for (let k = 0; k < 3; k++) { const e = d.i[t * 3 + k] * 65536 + d.i[t * 3 + (k + 1) % 3]; if (by.has(e)) by.get(e).push(t); else by.set(e, [t]); }
    const back = [], see = o => { if (id[o] >= 0) return { fresh: 0, i: id[o] }; id[o] = n++; back.push(o); return { fresh: 1, p: d.p.subarray(o * 3, o * 3 + 3), w: d.w.subarray(o * 8, o * 8 + 8) }; };
    mesh(nv, nt, {
      start() { while (used[from]) from++; used[from] = 1; return [0, 1, 2].map(k => see(d.i[from * 3 + k])); },
      at(a, b, next, prev) { // 边 a→b 外面的面里，这条边是反过来的 b→a
        const A = back[a], B = back[b], t = by.get(B * 65536 + A)?.find(t => !used[t]); if (t === undefined) { stat[0]++; return { q: 0 }; } used[t] = 1;
        let k = 0; while (d.i[t * 3 + k] !== B || d.i[t * 3 + (k + 1) % 3] !== A) k++; const x = see(d.i[t * 3 + (k + 2) % 3]);
        const q = x.fresh ? PACK.NEW : x.i === next ? PACK.NEXT : x.i === prev ? PACK.PREV : PACK.OLD; stat[q]++; return { q, i: x.i, d: x };
      },
    });
    if (n !== nv) throw new Error(`${d.name} 有 ${nv - n} 个点没有用到`); return back;
  });
  const head = Buffer.from(JSON.stringify(raw.map(d => [d.name, d.kind, d.p.length / 3, d.i.length / 3]))), size = Buffer.alloc(4); size.writeUInt32LE(head.length);
  const file = Buffer.concat([size, head, w.end()]);

  // 核对：把面写成和起点、顺序无关的样子，再和原来逐个比
  const faces = (ix, f = x => x) => { const l = []; for (let t = 0; t < ix.length; t += 3) { const v = [f(ix[t]), f(ix[t + 1]), f(ix[t + 2])], k = v.indexOf(Math.min(...v)); l.push((v[k] * 65536 + v[(k + 1) % 3]) * 65536 + v[(k + 2) % 3]); } return Float64Array.from(l).sort(); };
  let m = 0; for (const g of PACK.open(new Uint8Array(file))) {
    const d = raw[m], back = maps[m++], bad = back.some((o, i) => [0, 1, 2].some(k => g.p[i * 3 + k] !== d.p[o * 3 + k]) || [0, 1, 2, 3, 4, 5, 6, 7].some(k => g.w[i * 8 + k] !== d.w[o * 8 + k]));
    const a = faces(g.i, i => back[i]), b = faces(d.i); if (bad || g.name !== d.name || g.kind !== d.kind || a.length !== b.length || a.some((v, i) => v !== b[i])) throw new Error(`人体模型 ${d.name} 压缩后和原来不一样`);
  }
  if (m !== raw.length) throw new Error('人体模型少了部位');
  return { file, stat };
}
