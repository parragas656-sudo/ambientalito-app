/**
 * Ajusta la silueta de un residuo a su filo real.
 *
 * Entrada: los píxeles de la foto y el recuadro que dio la IA.
 * Método: GrabCut (Rother, Kolmogorov y Blake, 2004). Se modelan los colores del objeto y del fondo,
 * y un corte mínimo en el grafo de píxeles pone el borde donde la imagen cambia de verdad.
 * Todo corre en el dispositivo, sin librerías.
 */
export type Punto = [number, number];
export interface Foto { width: number; height: number; data: Uint8ClampedArray }
/** Recuadro en píxeles */
export interface Caja { x0: number; y0: number; x1: number; y1: number }

const BG = 0, FG = 1, PBG = 2, PFG = 3;

// ---------------------------------------------------------------- colores: mezcla de 5 gaussianas
const K = 5;
class Colores {
  w = new Float64Array(K); m = new Float64Array(K * 3); inv = new Float64Array(K * 9); k = new Float64Array(K);
  ajustar(px: Float32Array, idx: Int32Array, n: number, grupo: Uint8Array) {
    const c = new Float64Array(K), s = new Float64Array(K * 3), p = new Float64Array(K * 9);
    for (let i = 0; i < n; i++) {
      const g = grupo[i], o = idx[i] * 3; c[g]++;
      for (let a = 0; a < 3; a++) { s[g * 3 + a] += px[o + a]; for (let b = 0; b < 3; b++) p[g * 9 + a * 3 + b] += px[o + a] * px[o + b]; }
    }
    for (let g = 0; g < K; g++) {
      this.w[g] = c[g] / Math.max(1, n); if (!c[g]) continue;
      const v = new Float64Array(9);
      for (let a = 0; a < 3; a++) this.m[g * 3 + a] = s[g * 3 + a] / c[g];
      for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) v[a * 3 + b] = p[g * 9 + a * 3 + b] / c[g] - this.m[g * 3 + a] * this.m[g * 3 + b] + (a === b ? 4 : 0);
      const d = v[0] * (v[4] * v[8] - v[5] * v[7]) - v[1] * (v[3] * v[8] - v[5] * v[6]) + v[2] * (v[3] * v[7] - v[4] * v[6]);
      const q = [v[4] * v[8] - v[5] * v[7], v[2] * v[7] - v[1] * v[8], v[1] * v[5] - v[2] * v[4], v[5] * v[6] - v[3] * v[8], v[0] * v[8] - v[2] * v[6], v[2] * v[3] - v[0] * v[5], v[3] * v[7] - v[4] * v[6], v[1] * v[6] - v[0] * v[7], v[0] * v[4] - v[1] * v[3]];
      for (let a = 0; a < 9; a++) this.inv[g * 9 + a] = q[a] / d;
      this.k[g] = 1 / Math.sqrt(d);
    }
  }
  private parte(g: number, r: number, v: number, b: number) {
    if (!this.w[g]) return 0;
    const x = r - this.m[g * 3], y = v - this.m[g * 3 + 1], z = b - this.m[g * 3 + 2], o = g * 9, i = this.inv;
    return this.k[g] * Math.exp(-0.5 * (x * (x * i[o] + y * i[o + 3] + z * i[o + 6]) + y * (x * i[o + 1] + y * i[o + 4] + z * i[o + 7]) + z * (x * i[o + 2] + y * i[o + 5] + z * i[o + 8])));
  }
  costo(r: number, v: number, b: number) { let s = 0; for (let g = 0; g < K; g++) s += this.w[g] * this.parte(g, r, v, b); return -Math.log(Math.max(s, 1e-30)); }
  mejor(r: number, v: number, b: number) { let q = 0, t = -1; for (let g = 0; g < K; g++) { const s = this.parte(g, r, v, b); if (s > t) { t = s; q = g; } } return q; }
}

function kmedias(px: Float32Array, idx: Int32Array, n: number): Uint8Array {
  const g = new Uint8Array(n), c = new Float64Array(K * 3), paso = Math.max(1, Math.floor(n / 4000));
  // Semillas alejadas entre sí, sin azar: el resultado siempre es el mismo
  const d = new Float64Array(n).fill(Infinity); let pick = n >> 1;
  for (let k = 0; k < K; k++) {
    for (let a = 0; a < 3; a++) c[k * 3 + a] = px[idx[pick] * 3 + a];
    let far = -1;
    for (let i = 0; i < n; i += paso) {
      const o = idx[i] * 3, e = (px[o] - c[k * 3]) ** 2 + (px[o + 1] - c[k * 3 + 1]) ** 2 + (px[o + 2] - c[k * 3 + 2]) ** 2;
      if (e < d[i]) d[i] = e; if (d[i] > far) { far = d[i]; pick = i; }
    }
  }
  for (let it = 0; it < 8; it++) {
    const s = new Float64Array(K * 3), m = new Float64Array(K), fin = it === 7;
    for (let i = 0; i < n; i += fin ? 1 : paso) {
      const o = idx[i] * 3; let q = 0, t = Infinity;
      for (let k = 0; k < K; k++) { const e = (px[o] - c[k * 3]) ** 2 + (px[o + 1] - c[k * 3 + 1]) ** 2 + (px[o + 2] - c[k * 3 + 2]) ** 2; if (e < t) { t = e; q = k; } }
      g[i] = q; m[q]++; for (let a = 0; a < 3; a++) s[q * 3 + a] += px[o + a];
    }
    if (!fin) for (let k = 0; k < K; k++) if (m[k]) for (let a = 0; a < 3; a++) c[k * 3 + a] = s[k * 3 + a] / m[k];
  }
  return g;
}

// ---------------------------------------------------------------- corte mínimo (Boykov-Kolmogorov) en la cuadrícula
/** cap[d][i]: capacidad de i hacia su vecino d. tr: capacidad terminal (positiva = objeto). Devuelve 1 = objeto */
function corte(w: number, h: number, cap: Float32Array[], tr: Float32Array): Uint8Array {
  const n = w * h, DX = [1, 1, 0, -1, -1, -1, 0, 1], DY = [0, 1, 1, 1, 0, -1, -1, -1];
  const off = DX.map((x, d) => x + DY[d] * w), rev = [4, 5, 6, 7, 0, 1, 2, 3];
  const arbol = new Int8Array(n), padre = new Int8Array(n).fill(-1), marca = new Int32Array(n), dist = new Int32Array(n), enCola = new Uint8Array(n);
  const RAIZ = 8, HUERF = 9; let reloj = 0;
  let cola = new Int32Array(n + 1), ci = 0, cf = 0; const N = n + 1;
  const activar = (i: number) => { if (!enCola[i]) { enCola[i] = 1; cola[cf] = i; cf = (cf + 1) % N; } };
  for (let i = 0; i < n; i++) if (tr[i] !== 0) { arbol[i] = tr[i] > 0 ? 1 : -1; padre[i] = RAIZ; dist[i] = 1; activar(i); }
  const ok = (i: number, d: number) => { const x = i % w + DX[d]; if (x < 0 || x >= w) return false; const j = i + off[d]; return j >= 0 && j < n; };
  const huerf: number[] = [];
  while (ci !== cf) {
    const i = cola[ci];
    if (!arbol[i]) { enCola[i] = 0; ci = (ci + 1) % N; continue; }
    let a = -1, dir = -1; const t = arbol[i];
    for (let d = 0; d < 8; d++) {
      if (!ok(i, d)) continue; const j = i + off[d];
      if ((t > 0 ? cap[d][i] : cap[rev[d]][j]) <= 0) continue;
      if (!arbol[j]) { arbol[j] = t; padre[j] = rev[d]; marca[j] = marca[i]; dist[j] = dist[i] + 1; activar(j); }
      else if (arbol[j] !== t) { a = j; dir = d; break; }
      else if (marca[j] <= marca[i] && dist[j] > dist[i] + 1) { padre[j] = rev[d]; marca[j] = marca[i]; dist[j] = dist[i] + 1; }
    }
    if (a < 0) { enCola[i] = 0; ci = (ci + 1) % N; continue; }
    // camino encontrado: s → p — q → t
    const p = t > 0 ? i : a, q = t > 0 ? a : i, dpq = t > 0 ? dir : rev[dir];
    let f = cap[dpq][p], v = p;
    while (padre[v] !== RAIZ) { const d = padre[v], u = v + off[d]; f = Math.min(f, cap[rev[d]][u]); v = u; } f = Math.min(f, tr[v]);
    v = q; while (padre[v] !== RAIZ) { const d = padre[v]; f = Math.min(f, cap[d][v]); v += off[d]; } f = Math.min(f, -tr[v]);
    cap[dpq][p] -= f; cap[rev[dpq]][q] += f;
    v = p; while (padre[v] !== RAIZ) { const d = padre[v], u = v + off[d]; cap[d][v] += f; if ((cap[rev[d]][u] -= f) <= 0) { padre[v] = HUERF; huerf.push(v); } v = u; } if ((tr[v] -= f) <= 0) { padre[v] = HUERF; huerf.push(v); }
    v = q; while (padre[v] !== RAIZ) { const d = padre[v], u = v + off[d]; cap[rev[d]][u] += f; if ((cap[d][v] -= f) <= 0) { padre[v] = HUERF; huerf.push(v); } v = u; } if ((tr[v] += f) >= 0) { padre[v] = HUERF; huerf.push(v); }
    reloj++;
    while (huerf.length) {
      const o = huerf.pop()!, s = arbol[o]; let mejor = -1, md = 1e9;
      for (let d = 0; d < 8; d++) {
        if (!ok(o, d)) continue; const j = o + off[d];
        if (arbol[j] !== s || (s > 0 ? cap[rev[d]][j] : cap[d][o]) <= 0) continue;
        let u = j, l = 0;
        for (;;) { if (marca[u] === reloj) { l += dist[u]; break; } const e = padre[u]; l++; if (e === RAIZ) { marca[u] = reloj; dist[u] = 1; break; } if (e === HUERF || e < 0) { l = 1e9; break; } u += off[e]; }
        if (l < 1e9) { if (l < md) { md = l; mejor = d; } let z = j; while (marca[z] !== reloj) { marca[z] = reloj; dist[z] = l--; z += off[padre[z]]; } }
      }
      if (mejor >= 0) { padre[o] = mejor; marca[o] = reloj; dist[o] = md + 1; }
      else {
        marca[o] = 0;
        for (let d = 0; d < 8; d++) {
          if (!ok(o, d)) continue; const j = o + off[d]; if (arbol[j] !== s) continue;
          if ((s > 0 ? cap[rev[d]][j] : cap[d][o]) > 0) activar(j);
          if (padre[j] < 8 && padre[j] >= 0 && j + off[padre[j]] === o) { padre[j] = HUERF; huerf.push(j); }
        }
        arbol[o] = 0; padre[o] = -1;
      }
    }
  }
  const r = new Uint8Array(n); for (let i = 0; i < n; i++) r[i] = arbol[i] > 0 ? 1 : 0; return r;
}

/** `apoyo`: preferencia por píxel hacia objeto (+) o fondo (−) */
function grabcut(px: Float32Array, w: number, h: number, zona: Uint8Array, vueltas: number, apoyo?: Float32Array) {
  const n = w * h, DX = [1, 1, 0, -1], DY = [0, 1, 1, 1];
  const dif = (i: number, j: number) => (px[i * 3] - px[j * 3]) ** 2 + (px[i * 3 + 1] - px[j * 3 + 1]) ** 2 + (px[i * 3 + 2] - px[j * 3 + 2]) ** 2;
  let suma = 0, cnt = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) for (let d = 0; d < 4; d++) { const a = x + DX[d], b = y + DY[d]; if (a >= 0 && a < w && b < h) { suma += dif(y * w + x, b * w + a); cnt++; } }
  const beta = 1 / Math.max(1e-6, (2 * suma) / cnt), GAMMA = 50, peso = [new Float32Array(n), new Float32Array(n), new Float32Array(n), new Float32Array(n)];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) for (let d = 0; d < 4; d++) { const a = x + DX[d], b = y + DY[d]; if (a >= 0 && a < w && b < h) peso[d][y * w + x] = (GAMMA / (d & 1 ? Math.SQRT2 : 1)) * Math.exp(-beta * dif(y * w + x, b * w + a)); }
  const fi = new Int32Array(n), bi = new Int32Array(n); let gf: Colores | null = null, gb: Colores | null = null;
  for (let it = 0; it < vueltas; it++) {
    let nf = 0, nb = 0; for (let i = 0; i < n; i++) (zona[i] & 1) ? (fi[nf++] = i) : (bi[nb++] = i);
    if (nf < 30 || nb < 30) return;
    const sep = (g: Colores | null, idx: Int32Array, m: number) => { if (!g) return kmedias(px, idx, m); const r = new Uint8Array(m); for (let i = 0; i < m; i++) { const o = idx[i] * 3; r[i] = g.mejor(px[o], px[o + 1], px[o + 2]); } return r; };
    const a = sep(gf, fi, nf), b = sep(gb, bi, nb); gf = new Colores(); gb = new Colores(); gf.ajustar(px, fi, nf, a); gb.ajustar(px, bi, nb, b);
    const cap = Array.from({ length: 8 }, () => new Float32Array(n)), tr = new Float32Array(n), DURO = 9 * GAMMA;
    for (let i = 0; i < n; i++) {
      const z = zona[i], o = i * 3;
      tr[i] = z === BG ? -DURO : z === FG ? DURO : gb.costo(px[o], px[o + 1], px[o + 2]) - gf.costo(px[o], px[o + 1], px[o + 2]) + (apoyo ? apoyo[i] : 0);
    }
    for (let d = 0; d < 4; d++) for (let i = 0; i < n; i++) if (peso[d][i]) { cap[d][i] = peso[d][i]; cap[d + 4][i + DX[d] + DY[d] * w] = peso[d][i]; }
    const r = corte(w, h, cap, tr); let cambios = 0;
    for (let i = 0; i < n; i++) if (zona[i] > 1) { const z = r[i] ? PFG : PBG; if (z !== zona[i]) { zona[i] = z; cambios++; } }
    if (cambios < n * 0.001) break;
  }
}

// ---------------------------------------------------------------- utilidades de máscara
function recorte(f: Foto, c: Caja, lado: number) {
  const s = Math.min(1, lado / Math.max(c.x1 - c.x0, c.y1 - c.y0)), w = Math.max(8, Math.round((c.x1 - c.x0) * s)), h = Math.max(8, Math.round((c.y1 - c.y0) * s));
  const px = new Float32Array(w * h * 3), fx = (c.x1 - c.x0) / w, fy = (c.y1 - c.y0) / h;
  for (let y = 0; y < h; y++) {
    const a = Math.floor(c.y0 + y * fy), b = Math.max(a + 1, Math.floor(c.y0 + (y + 1) * fy));
    for (let x = 0; x < w; x++) {
      const p = Math.floor(c.x0 + x * fx), q = Math.max(p + 1, Math.floor(c.x0 + (x + 1) * fx)); let r = 0, g = 0, l = 0, m = 0;
      for (let v = a; v < b && v < f.height; v++) for (let u = p; u < q && u < f.width; u++) { const o = (v * f.width + u) * 4; r += f.data[o]; g += f.data[o + 1]; l += f.data[o + 2]; m++; }
      const o = (y * w + x) * 3; m = Math.max(1, m); px[o] = r / m; px[o + 1] = g / m; px[o + 2] = l / m;
    }
  }
  return { px, w, h, fx, fy };
}
/** Distancia aproximada (3-4) de cada píxel al borde más cercano de la máscara */
function distancia(m: Uint8Array, w: number, h: number, valor: number) {
  const d = new Float32Array(w * h); for (let i = 0; i < w * h; i++) d[i] = m[i] === valor ? 1e6 : 0;
  const R = Math.SQRT2;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (!d[i]) continue; if (x) d[i] = Math.min(d[i], d[i - 1] + 1); if (y) { d[i] = Math.min(d[i], d[i - w] + 1); if (x) d[i] = Math.min(d[i], d[i - w - 1] + R); if (x < w - 1) d[i] = Math.min(d[i], d[i - w + 1] + R); } }
  for (let y = h - 1; y >= 0; y--) for (let x = w - 1; x >= 0; x--) { const i = y * w + x; if (!d[i]) continue; if (x < w - 1) d[i] = Math.min(d[i], d[i + 1] + 1); if (y < h - 1) { d[i] = Math.min(d[i], d[i + w] + 1); if (x < w - 1) d[i] = Math.min(d[i], d[i + w + 1] + R); if (x) d[i] = Math.min(d[i], d[i + w - 1] + R); } }
  return d;
}
/** Deja las piezas importantes y tapa los huecos (brillos, letras) */
function limpiar(m: Uint8Array, w: number, h: number) {
  const n = w * h, id = new Int32Array(n), pila = new Int32Array(n);
  const inundar = (v: number, diag: boolean) => {
    id.fill(0); const area = [0], borde = [false]; let k = 0;
    for (let s = 0; s < n; s++) {
      if (m[s] !== v || id[s]) continue; k++; area.push(0); borde.push(false); let t = 0; pila[t++] = s; id[s] = k;
      while (t) { const i = pila[--t], x = i % w, y = (i / w) | 0; area[k]++; if (!x || !y || x === w - 1 || y === h - 1) borde[k] = true;
        for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { if ((!a && !b) || (!diag && a && b)) continue; const p = x + a, q = y + b; if (p < 0 || q < 0 || p >= w || q >= h) continue; const j = q * w + p; if (m[j] === v && !id[j]) { id[j] = k; pila[t++] = j; } } }
    }
    return { area, borde };
  };
  const f = inundar(1, false), max = Math.max(...f.area); for (let i = 0; i < n; i++) if (m[i] && f.area[id[i]] < max * 0.12) m[i] = 0;
  let total = 0; for (let i = 0; i < n; i++) total += m[i];
  const b = inundar(0, true); for (let i = 0; i < n; i++) if (!m[i] && !b.borde[id[i]] && b.area[id[i]] < total * 0.2) m[i] = 1;
}
function suavizar(m: Uint8Array, w: number, h: number, radio: number) {
  let a = Float32Array.from(m), b = new Float32Array(w * h);
  for (let v = 0; v < 3; v++) for (const eje of [0, 1]) {
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let s = 0; for (let k = -radio; k <= radio; k++) { const p = eje ? x : Math.min(w - 1, Math.max(0, x + k)), q = eje ? Math.min(h - 1, Math.max(0, y + k)) : y; s += a[q * w + p]; } b[y * w + x] = s / (2 * radio + 1); }
    [a, b] = [b, a];
  }
  return a;
}
/** Curvas de nivel 0,5 con precisión menor a un píxel */
function contornos(v: Float32Array, w: number, h: number): Punto[][] {
  const W = w + 2, H = h + 2, at = (x: number, y: number) => (x < 1 || y < 1 || x > w || y > h ? 0 : v[(y - 1) * w + x - 1]);
  const sig = new Map<number, [number, Punto]>(), clave = (x: number, y: number, vert: boolean) => (y * W + x) * 2 + (vert ? 1 : 0);
  const t = (a: number, b: number) => (0.5 - a) / (b - a);
  for (let y = 0; y < H - 1; y++) for (let x = 0; x < W - 1; x++) {
    const a = at(x, y), b = at(x + 1, y), c = at(x + 1, y + 1), d = at(x, y + 1), k = (a >= 0.5 ? 1 : 0) | (b >= 0.5 ? 2 : 0) | (c >= 0.5 ? 4 : 0) | (d >= 0.5 ? 8 : 0);
    if (!k || k === 15) continue;
    const N: [number, Punto] = [clave(x, y, false), [x + t(a, b), y]], E: [number, Punto] = [clave(x + 1, y, true), [x + 1, y + t(b, c)]], S: [number, Punto] = [clave(x, y + 1, false), [x + t(d, c), y + 1]], O: [number, Punto] = [clave(x, y, true), [x, y + t(a, d)]];
    const L = (p: [number, Punto], q: [number, Punto]) => sig.set(p[0], [q[0], p[1]]);
    switch (k) { case 1: L(N, O); break; case 2: L(E, N); break; case 3: L(E, O); break; case 4: L(S, E); break; case 5: L(N, O); L(S, E); break; case 6: L(S, N); break; case 7: L(S, O); break; case 8: L(O, S); break; case 9: L(N, S); break; case 10: L(E, N); L(O, S); break; case 11: L(E, S); break; case 12: L(O, E); break; case 13: L(N, E); break; case 14: L(O, N); break; }
  }
  const out: Punto[][] = [];
  while (sig.size) { const ini = sig.keys().next().value as number; const r: Punto[] = []; let k = ini; while (sig.has(k)) { const [s, p] = sig.get(k)!; sig.delete(k); r.push([p[0] - 0.5, p[1] - 0.5]); k = s; } if (r.length > 8) out.push(r); }
  return out;
}
function simplificar(p: Punto[], tol: number): Punto[] {
  const dp = (q: Punto[]): Punto[] => {
    if (q.length < 3) return q; const [ax, ay] = q[0], [bx, by] = q[q.length - 1], L = Math.hypot(bx - ax, by - ay); let m = 0, k = 0;
    for (let i = 1; i < q.length - 1; i++) { const e = L < 1e-9 ? Math.hypot(q[i][0] - ax, q[i][1] - ay) : Math.abs((bx - ax) * (ay - q[i][1]) - (ax - q[i][0]) * (by - ay)) / L; if (e > m) { m = e; k = i; } }
    return m <= tol ? [q[0], q[q.length - 1]] : [...dp(q.slice(0, k + 1)).slice(0, -1), ...dp(q.slice(k))];
  };
  const mid = p.length >> 1; return [...dp(p.slice(0, mid + 1)).slice(0, -1), ...dp([...p.slice(mid), p[0]]).slice(0, -1)];
}

const area = (m: Uint8Array) => { let s = 0; for (let i = 0; i < m.length; i++) s += m[i]; return s; };

/** Cuánto cambia el color al cruzar el borde (0 a 1) y qué tan parejo es el contorno */
function calidadBorde(px: Float32Array, m: Uint8Array, w: number, h: number) {
  const s = suavizar(m, w, h, 1); let n = 0, fuerza = 0, largo = 0, llenos = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x; if (!m[i]) continue; llenos++;
    if (x && y && x < w - 1 && y < h - 1 && m[i - 1] && m[i + 1] && m[i - w] && m[i + w]) continue;
    largo++;
    const gx = s[y * w + Math.min(w - 1, x + 1)] - s[y * w + Math.max(0, x - 1)], gy = s[Math.min(h - 1, y + 1) * w + x] - s[Math.max(0, y - 1) * w + x], g = Math.hypot(gx, gy); if (g < 1e-3) continue;
    const ax = Math.round(x + (gx / g) * 2), ay = Math.round(y + (gy / g) * 2), bx = Math.round(x - (gx / g) * 2.4), by = Math.round(y - (gy / g) * 2.4);
    if (ax < 0 || ay < 0 || bx < 0 || by < 0 || ax >= w || bx >= w || ay >= h || by >= h) continue; // sale de la foto
    const p = (ay * w + ax) * 3, q = (by * w + bx) * 3, d = Math.hypot(px[p] - px[q], px[p + 1] - px[q + 1], px[p + 2] - px[q + 2]);
    fuerza += d / (d + 28); n++;
  }
  return { borde: n ? fuerza / n : 0, redondez: Math.min(1, (3.4 * Math.sqrt(llenos)) / Math.max(1, largo)) };
}

/** Silueta en píxeles de la foto a partir del recuadro, o null si no hay un borde confiable */
export function siluetaDe(foto: Foto, caja: Caja): Punto[][] | null {
  const bw = caja.x1 - caja.x0, bh = caja.y1 - caja.y0; if (bw < 6 || bh < 6) return null;
  const aire = 0.14 * Math.max(bw, bh) + 4;
  const z: Caja = { x0: Math.max(0, Math.floor(caja.x0 - aire)), y0: Math.max(0, Math.floor(caja.y0 - aire)), x1: Math.min(foto.width, Math.ceil(caja.x1 + aire)), y1: Math.min(foto.height, Math.ceil(caja.y1 + aire)) };

  // 1. Pasada gruesa con varias hipótesis. El recuadro es ajustado: la silueta debe llegar a sus cuatro lados
  const g = recorte(foto, z, 170), n = g.w * g.h, bx0 = (caja.x0 - z.x0) / g.fx, bx1 = (caja.x1 - z.x0) / g.fx, by0 = (caja.y0 - z.y0) / g.fy, by1 = (caja.y1 - z.y0) / g.fy;
  const cx = (bx0 + bx1) / 2, cy = (by0 + by1) / 2, rx = (bx1 - bx0) / 2, ry = (by1 - by0) / 2;
  const hx = 1.5 + rx * 0.05, hy = 1.5 + ry * 0.05; // el recuadro de la IA puede quedarse corto
  const pruebas: { c: Uint8Array; t: number }[] = [];
  // Formas de partida: recuadro lleno, óvalo y objeto tumbado en una u otra diagonal
  for (const [forma, empuje] of [[0, 0], [0, 2], [0, 5], [1, 0], [1, 3], [1, 6], [2, 1], [2, 4], [2, 8], [3, 1], [3, 4], [3, 8]]) {
    const zona = new Uint8Array(n), apoyo = new Float32Array(n);
    for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) {
      const i = y * g.w + x, u = (x + 0.5 - cx) / rx, v = (y + 0.5 - cy) / ry, e = forma === 2 ? u - v : u + v, o = forma === 2 ? u + v : u - v;
      const d = forma < 2 ? u * u + v * v : (e * e) / 2 / 1.5 + (o * o) / 2 / 0.42;
      const dentro = x >= bx0 - hx && x < bx1 + hx && y >= by0 - hy && y < by1 + hy;
      zona[i] = !dentro ? BG : forma && d > 1 ? PBG : PFG;
      apoyo[i] = empuje * (1.35 - d); // a favor del centro, en contra de las esquinas
    }
    grabcut(g.px, g.w, g.h, zona, 5, apoyo);
    const c = new Uint8Array(n); for (let i = 0; i < n; i++) c[i] = zona[i] & 1; limpiar(c, g.w, g.h);
    let x0 = g.w, x1 = 0, y0 = g.h, y1 = 0; for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) if (c[y * g.w + x]) { x0 = Math.min(x0, x); x1 = Math.max(x1, x + 1); y0 = Math.min(y0, y); y1 = Math.max(y1, y + 1); }
    const falta = Math.max(0, x0 - bx0) / (2 * rx) + Math.max(0, bx1 - x1) / (2 * rx) + Math.max(0, y0 - by0) / (2 * ry) + Math.max(0, by1 - y1) / (2 * ry), llena = area(c) / (4 * rx * ry);
    if (llena < 0.2 || falta > 0.45) continue;
    const q = calidadBorde(g.px, c, g.w, g.h), t = q.borde ** 1.6 * q.redondez ** 0.6 * Math.exp(-3.5 * Math.max(0, falta - 0.02)) * (1 - 0.008 * empuje);
    pruebas.push({ c, t });
  }
  if (!pruebas.length) return null;
  // Gana la de mejor borde que además coincide con las otras: una forma que solo sale una vez suele ser un error
  let m = pruebas[0].c, nota = -1, confianza = 0;
  for (const a of pruebas) {
    let acuerdo = 0, peso = 0;
    for (const b of pruebas) { let y = 0, o = 0; for (let i = 0; i < n; i++) { y += a.c[i] & b.c[i]; o += a.c[i] | b.c[i]; } acuerdo += b.t * (y / o); peso += b.t; }
    const t = a.t * (acuerdo / peso); if (t > nota) { nota = t; m = a.c; confianza = acuerdo / peso; }
  }

  if (confianza < 0.83) return null; // las hipótesis no coinciden: mejor no dibujar un borde falso

  // 2. Pasada fina: solo se decide una franja angosta alrededor del borde
  const f = recorte(foto, z, 460); let fina = m, fw = g.w, fh = g.h, sx = g.fx, sy = g.fy;
  if (f.w > g.w * 1.15) {
    const e = f.w / g.w, sube = suavizar(m, g.w, g.h, 1), grande = new Uint8Array(f.w * f.h);
    for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) { const u = Math.min(g.w - 1.001, Math.max(0, (x + 0.5) / e - 0.5)), v = Math.min(g.h - 1.001, Math.max(0, ((y + 0.5) * g.h) / f.h - 0.5)), a = u | 0, b = v | 0, p = u - a, q = v - b, o = b * g.w + a; grande[y * f.w + x] = (sube[o] * (1 - p) + sube[o + 1] * p) * (1 - q) + (sube[o + g.w] * (1 - p) + sube[o + g.w + 1] * p) * q >= 0.5 ? 1 : 0; }
    const den = distancia(grande, f.w, f.h, 1), fue = distancia(grande, f.w, f.h, 0), zf = new Uint8Array(f.w * f.h), franja = e * 2.2;
    for (let i = 0; i < zf.length; i++) zf[i] = grande[i] ? (den[i] > franja ? FG : PFG) : fue[i] > franja ? BG : PBG;
    grabcut(f.px, f.w, f.h, zf, 2); for (let i = 0; i < zf.length; i++) grande[i] = zf[i] & 1; limpiar(grande, f.w, f.h);
    fina = grande; fw = f.w; fh = f.h; sx = f.fx; sy = f.fy;
  }
  const anillos = contornos(suavizar(fina, fw, fh, Math.max(1, Math.round(Math.max(fw, fh) / 160))), fw, fh)
    .map((r) => simplificar(r, 0.35).map(([x, y]): Punto => [z.x0 + x * sx, z.y0 + y * sy]))
    .filter((r) => r.length >= 4);
  return anillos.length ? anillos : null;
}
