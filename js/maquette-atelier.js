// Prépare la géométrie des bâtiments et des rues hors du fil principal, pour ne jamais figer la page.
import { ShapeUtils, Vector2, Color } from './vendor/three.module.min.js';
const h1 = (n) => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
const paires = (a, i = 0) => { const q = []; for (; i < a.length; i += 2) q.push([a[i], -a[i + 1]]); return q; };
const dedans = (x, z, q) => { let r = false; for (let i = 0, j = q.length - 1; i < q.length; j = i++) if ((q[i][1] > z) !== (q[j][1] > z) && x < (q[j][0] - q[i][0]) * (z - q[i][1]) / (q[j][1] - q[i][1]) + q[i][0]) r = !r; return r; };
const dBord = (x, z, q, ouvert) => { let m = 1e9; for (let i = ouvert ? 1 : 0, j = ouvert ? 0 : q.length - 1; i < q.length; j = i++) { const dx = q[j][0] - q[i][0], dz = q[j][1] - q[i][1], t = Math.max(0, Math.min(1, ((x - q[i][0]) * dx + (z - q[i][1]) * dz) / (dx * dx + dz * dz || 1))); m = Math.min(m, Math.hypot(x - q[i][0] - t * dx, z - q[i][1] - t * dz)); } return m; };
onmessage = async ({ data: { url, leger } }) => {
  const D = await (await fetch(url)).json(), place = paires(D.pl), trajets = Object.values(D.c).map((c) => paires(c.p));
  const P = [], N = [], C = [], A = [], c = new Color();
  D.b.forEach((b, k) => {
    if (k === D.r) return; const h = b[0], q = paires(b, 1); let cx = 0, cz = 0; for (const p of q) { cx += p[0] / q.length; cz += p[1] / q.length; }
    // petit appareil : on garde le centre et ce qui borde les chemins, le reste se perd dans la brume
    if (leger && Math.hypot(cx + 40, cz) > 450 && !trajets.some((t) => dBord(cx, cz, t, true) < 120)) return;
    const pr = Math.exp(-(dedans(cx, cz, place) ? 0 : dBord(cx, cz, place)) / 34); c.setHSL(.035 + h1(k) * .03, .54 + h1(k + 9) * .16, .30 + h1(k + 5) * .12); const R = c.r * 255, V = c.g * 255, B = c.b * 255;
    const put = (x, y, z, nx, ny, nz, u, t) => { P.push(x, y, z); N.push(nx * 127, ny * 127, nz * 127, 0); C.push(R, V, B, 255); A.push(u, y, k % 997, t ? -1 - pr : pr); }; let long = 0;
    for (let i = 0; i < q.length; i++) { const a = q[i], d = q[(i + 1) % q.length], l = Math.hypot(d[0] - a[0], d[1] - a[1]) || 1, nx = -(d[1] - a[1]) / l, nz = (d[0] - a[0]) / l, u0 = long, u1 = long += l; for (const [p, y, u] of [[a, 0, u0], [d, 0, u1], [d, h, u1], [a, 0, u0], [d, h, u1], [a, h, u0]]) put(p[0], y, p[1], nx, 0, nz, u); }
    for (const f of ShapeUtils.triangulateShape(q.map((p) => new Vector2(p[0], -p[1])), [])) for (const i of f) put(q[i][0], h, q[i][1], 0, 1, 0, 0, 1);
  });
  const S = []; for (const r of D.v) { const w = r[0] / 2, q = paires(r, 1); for (let i = 1; i < q.length; i++) { const [a, d] = [q[i - 1], q[i]], l = Math.hypot(d[0] - a[0], d[1] - a[1]) || 1, nx = -(d[1] - a[1]) / l * w, nz = (d[0] - a[0]) / l * w, e = (p, s) => [p[0] + nx * s, .22, p[1] + nz * s]; S.push(...e(a, 1), ...e(d, 1), ...e(d, -1), ...e(a, 1), ...e(d, -1), ...e(a, -1)); } }
  const M = { P: new Float32Array(P), N: new Int8Array(N), C: new Uint8Array(C), A: new Float32Array(A), S: new Float32Array(S) };
  postMessage({ ...M, D: { r: D.r, rb: D.b[D.r], pl: D.pl, pa: D.pa, c: D.c, k: D.k } }, Object.values(M).map((x) => x.buffer));
};
