// 解开人体模型 body.bin。tools/pack-body.mjs 打包时用同一套规则，两边走的步骤完全一样，所以点的位置、权重和面一个不差。
// 原理：从一个三角面开始往外铺，每次只记下一个面怎么接上来；新的点只记它和预测位置差多少，再按出现的概率压成更少的位
const BODY_PACK = (() => {
  const TOP = 2 ** 24, NEW = 1, NEXT = 2, PREV = 3, OLD = 4; // 一条边外面：0 没有面，1 接一个新点，2、3 接到边界上的下一个或上一个点，4 接到别的旧点
  // 读：r.bit(概率表, 位置) 返回 0 或 1。写的一方在 pack-body.mjs，接口相同，但会把要写的值传进来
  const reader = b => {
    let code = 0, range = 2 ** 32 - 1, at = 1; for (let i = 0; i < 4; i++) code = (code * 256 + b[at++]) >>> 0;
    return { bit(P, i) {
      const p = P[i], x = (range >>> 12) * p; let v;
      if (code < x) { range = x; P[i] = p + ((4096 - p) >> 5); v = 0; } else { code = (code - x) >>> 0; range -= x; P[i] = p - (p >> 5); v = 1; }
      while (range < TOP) { range = range * 256; code = (code * 256 + (b[at++] | 0)) >>> 0; } return v;
    } };
  };
  const table = n => new Uint16Array(n).fill(2048);
  // 把一个网格走一遍。r.bit 的第三个参数只有写的时候用；ask 在写的时候给出真实的值，读的时候不存在
  const model = r => {
    const T = { sym: table(9 * 5 * 9 * 8), fresh: table(4), raw: table(32), pos: table(3 * 16 * 32), hi: table(3 * 20 * 16), same: table(8), wt: table(4 * 32), whi: table(4 * 20 * 16), byte: table(8 * 256) };
    const tree = (P, o, bits, v) => { let m = 1; for (let k = bits - 1; k >= 0; k--) m = m * 2 + r.bit(P, o + m, v >> k & 1); return m - (1 << bits); };
    const raw = (bits, v) => { let x = 0; for (let k = bits - 1; k >= 0; k--) x = x * 2 + r.bit(T.raw, k, v >> k & 1); return x; };
    // 有正负的整数：先记有几位，再记最高的几位，剩下的几乎是随机的
    const num = (P, o, H, h, v) => {
      const u = v < 0 ? -v * 2 - 1 : v * 2, n = tree(P, o, 5, 32 - Math.clz32(u)); if (n < 2) return n ? -1 : 0;
      let x = 1, m = 1; for (let k = n - 2; k >= 0; k--) { const b = u >> k & 1, top = n - 2 - k; const g = top < 3 ? r.bit(H, h + n * 16 + m, b) : r.bit(T.raw, 31, b); if (top < 3) m = m * 2 + g; x = x * 2 + g; }
      return x & 1 ? -(x + 1) / 2 : x / 2;
    };
    return function mesh(nv, nt, ask) {
      const p = new Int16Array(nv * 3), w = new Uint8Array(nv * 8), ix = new Uint16Array(nt * 3), val = new Uint16Array(nv), out = new Int32Array(nv).fill(-1); let n = 0, t = 0, last = 0;
      const cap = nt * 2 + 3, A = new Int32Array(cap), B = new Int32Array(cap), C = new Int32Array(cap), N = new Int32Array(cap), Q = new Int32Array(cap), dead = new Uint8Array(cap), stack = []; let ne = 0; // 边：起点、终点、对面的点、下一条、上一条
      const edge = (a, b, c) => { A[ne] = a; B[ne] = b; C[ne] = c; out[a] = ne; stack.push(ne); return ne++; }, link = (x, y) => { N[x] = y; Q[y] = x; };
      const vertex = (a, b, c, d) => { // 新的点：猜它和对面的点关于这条边对称
        const i = n++, near = a < 0 ? 0 : 32 - Math.clz32(Math.abs(p[a * 3] - p[b * 3]) + Math.abs(p[a * 3 + 1] - p[b * 3 + 1]) + Math.abs(p[a * 3 + 2] - p[b * 3 + 2]));
        for (let k = 0; k < 3; k++) { const g = a < 0 ? (i ? p[i * 3 - 3 + k] : 0) : Math.round((p[a * 3 + k] + p[b * 3 + k]) * .8 - p[c * 3 + k] * .6); p[i * 3 + k] = g + num(T.pos, (k * 16 + Math.min(15, near)) * 32, T.hi, k * 320, d && d.p[k] - g); }
        const from = a < 0 ? i - 1 : a, to = a < 0 ? i - 1 : b, eq = (x, l) => { for (let k = 0; k < l; k++) if (d.w[k] !== w[x * 8 + k]) return 0; return 1; };
        const copy = (x, l) => { for (let k = 0; k < l; k++) w[i * 8 + k] = w[x * 8 + k]; };
        if (from >= 0 && r.bit(T.same, 0, d && eq(from, 8))) copy(from, 8);
        else if (from >= 0 && r.bit(T.same, 1, d && eq(from, 4))) { copy(from, 4); let mix = 1; for (let k = 0; k < 4; k++) if (w[from * 8 + k] !== w[to * 8 + k]) mix = 0; for (let k = 0; k < 4; k++) { const g = mix ? w[from * 8 + 4 + k] + w[to * 8 + 4 + k] >> 1 : w[from * 8 + 4 + k]; w[i * 8 + 4 + k] = g + num(T.wt, k * 32, T.whi, k * 320, d && d.w[4 + k] - g); } }
        else for (let k = 0; k < 8; k++) w[i * 8 + k] = tree(T.byte, k * 256, 8, d && d.w[k]);
        return i;
      };
      const wide = 32 - Math.clz32(nv), face = (a, b, c) => { ix[t * 3] = a; ix[t * 3 + 1] = b; ix[t * 3 + 2] = c; t++; val[a]++; val[b]++; val[c]++; };
      while (t < nt) {
        const s = ask && ask.start(), v = []; for (let k = 0; k < 3; k++) v.push(r.bit(T.fresh, 0, s && s[k].fresh) ? vertex(-1, 0, 0, s && s[k]) : raw(wide, s && s[k].i));
        face(...v); const e = [edge(v[0], v[1], v[2]), edge(v[1], v[2], v[0]), edge(v[2], v[0], v[1])]; link(e[0], e[1]); link(e[1], e[2]); link(e[2], e[0]);
        while (stack.length) {
          const g = stack.pop(); if (dead[g]) continue; const a = A[g], b = B[g], nx = N[g], pv = Q[g], s = ask && ask.at(a, b, B[nx], A[pv]);
          const q = tree(T.sym, ((Math.min(8, val[b]) * 5 + last) * 9 + Math.min(8, val[a])) * 8, 3, s && s.q); last = q; dead[g] = 1;
          if (!q) { link(pv, nx); continue; } // 这条边是网格的边缘
          const x = q === NEW ? vertex(a, b, C[g], s && s.d) : q === NEXT ? B[nx] : q === PREV ? A[pv] : raw(wide, s && s.i); face(b, a, x);
          if (q === NEXT) { dead[nx] = 1; const h = edge(a, x, b); link(pv, h); link(h, N[nx]); if (x === A[pv]) { dead[h] = dead[pv] = 1; link(Q[pv], N[h]); } } // 三条边刚好围住这个面
          else if (q === PREV) { dead[pv] = 1; const h = edge(x, b, a); link(Q[pv], h); link(h, nx); }
          else { const o = q === OLD && out[x] >= 0 && !dead[out[x]] ? out[x] : -1, h = edge(a, x, b), j = edge(x, b, a); link(pv, h); link(j, nx); if (o < 0) link(h, j); else { const z = Q[o]; link(h, o); link(z, j); } }
        }
      }
      return { p, w, i: ix };
    };
  };
  function* open(bytes) { // 一块一块解，画面有空隙继续动
    const n = new DataView(bytes.buffer, bytes.byteOffset).getUint32(0, true), list = JSON.parse(new TextDecoder().decode(bytes.subarray(4, 4 + n))), mesh = model(reader(bytes.subarray(4 + n)));
    for (const [name, kind, nv, nt] of list) yield { name, kind, count: list.length, ...mesh(nv, nt) };
  }
  return { model, open, NEW, NEXT, PREV, OLD };
})();
if (typeof module === 'object') module.exports = BODY_PACK;
