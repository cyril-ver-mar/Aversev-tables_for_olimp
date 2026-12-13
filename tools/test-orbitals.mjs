#!/usr/bin/env node
// Проверка математики просмотрщика орбиталей: node tools/test-orbitals.mjs
import { createRequire } from 'module';
import path from 'path';
import { fileURLToPath } from 'url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const M = createRequire(import.meta.url)(path.join(root, 'assets/orb/math.js'));
let bad = 0;
const eq = (n, got, want, tol = 1e-6) => { const ok = Math.abs(got - want) <= tol; if (!ok) bad++; console.log((ok ? 'ok   ' : 'FAIL ') + n + ': ' + got + (ok ? '' : ' (ждали ' + want + ')')); };
// нормировка радиальных функций и число узлов
for (const [n, l] of [[1, 0], [2, 1], [3, 2], [4, 3], [5, 4], [7, 0], [7, 4], [7, 6]]) {
  const i = M.radialInfo(n, l);
  eq('∫R²r²dr (' + n + ',' + l + ')', i.norm, 1, 2e-3);
  eq('радиальных узлов (' + n + ',' + l + ')', i.nodes.length, n - l - 1, 0);
  eq('<r> (' + n + ',' + l + ')', (() => { let s = 0, h = i.r[1]; for (let k = 0; k < i.r.length; k++) s += i.r[k] * i.P[k] * h; return s; })(), i.mean, 0.01 * i.mean);
}
eq('r90(1s) ≈ 2.67 a0', M.radialInfo(1, 0).r90, 2.67, 0.03);
// ортонормированность вещественных гармоник (интегрирование по сфере)
function inner(l, k1, k2) { let s = 0; const nt = 200, np = 400; for (let i = 0; i < nt; i++) { const th = Math.PI * (i + 0.5) / nt, ct = Math.cos(th), st = Math.sin(th); for (let j = 0; j < np; j++) { const ph = 2 * Math.PI * (j + 0.5) / np; s += M.Ylm(l, k1, ct, ph) * M.Ylm(l, k2, ct, ph) * st; } } return s * (Math.PI / nt) * (2 * Math.PI / np); }
for (let l = 0; l <= 4; l++) { eq('Y norm l=' + l + ' k=' + 2 * l, inner(l, 2 * l, 2 * l), 1, 1e-3); if (l > 0) eq('Y orth l=' + l, inner(l, 0, 2 * l), 0, 1e-3); }
eq('pz знак', M.Ylm(1, 0, 1, 0) > 0 ? 1 : 0, 1, 0); eq('px знак', M.Ylm(1, 1, 0, 0) > 0 ? 1 : 0, 1, 0);
// гибриды: ортонормированность sp3d2
const S = Math.sqrt, a = M.ang;
const oct = [[0, 0, 1], [0, 0, -1], [1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0]].map(([x, y, z]) => (u, v, w) => {
  const p = x * a.px(u, v, w) + y * a.py(u, v, w) + z * a.pz(u, v, w);
  const d = z ? 1 / S(3) * a.dz2(u, v, w) : (-1 / (2 * S(3)) * a.dz2(u, v, w) + (x ? 0.5 : -0.5) * a.dx2y2(u, v, w));
  const sgn = (x + y + z); return 1 / S(6) * a.s() + (1 / S(2)) * p + d;
});
function ip(f, g) { let s = 0; const nt = 120, np = 240; for (let i = 0; i < nt; i++) { const th = Math.PI * (i + 0.5) / nt, ct = Math.cos(th), st = Math.sin(th); for (let j = 0; j < np; j++) { const ph = 2 * Math.PI * (j + 0.5) / np, x = st * Math.cos(ph), y = st * Math.sin(ph); s += f(x, y, ct) * g(x, y, ct) * st; } } return s * (Math.PI / nt) * (2 * Math.PI / np); }
eq('sp3d2: <h1|h1>', ip(oct[0], oct[0]), 1, 2e-3); eq('sp3d2: <h1|h3> (90°)', ip(oct[0], oct[2]), 0, 2e-3); eq('sp3d2: <h1|h2> (180°)', ip(oct[0], oct[1]), 0, 2e-3); eq('sp3d2: <h3|h5>', ip(oct[2], oct[4]), 0, 2e-3);
// Хюккель: бензол, бутадиен
const ring = (n) => Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (Math.abs(i - j) === 1 || Math.abs(i - j) === n - 1) ? 1 : 0));
let h = M.huckel(ring(6)); eq('бензол x1', h.vals[0], 2, 1e-9); eq('бензол x2', h.vals[1], 1, 1e-9); eq('бензол x3', h.vals[2], 1, 1e-9); eq('бензол x6', h.vals[5], -2, 1e-9);
const chain = (n) => Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => Math.abs(i - j) === 1 ? 1 : 0));
h = M.huckel(chain(4)); eq('бутадиен x1', h.vals[0], 1.618034, 1e-5); eq('бутадиен x2', h.vals[1], 0.618034, 1e-5);
h = M.huckel(chain(3)); eq('аллил x1', h.vals[0], Math.SQRT2, 1e-9); eq('аллил x2', h.vals[1], 0, 1e-9);
// марш тетраэдров: сфера
{ const n = 33, pos = new Float32Array(3 * n * n * n), val = new Float32Array(n * n * n); let id = 0; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) for (let k = 0; k < n; k++, id++) { const x = (i - 16) / 8, y = (j - 16) / 8, z = (k - 16) / 8; pos.set([x, y, z], 3 * id); val[id] = -(x * x + y * y + z * z); }
  const m = M.marchLattice(n, n, n, pos, val, -1.5 * 1.5); let area = 0, vol = 0; const P = m.positions, I = m.indices;
  for (let t = 0; t < I.length; t += 3) { const A = [0, 1, 2].map(q => P.slice(3 * I[t + q], 3 * I[t + q] + 3)); const u = A[1].map((v, q) => v - A[0][q]), w = A[2].map((v, q) => v - A[0][q]); const c = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; area += Math.hypot(...c) / 2; vol += (A[0][0] * c[0] + A[0][1] * c[1] + A[0][2] * c[2]) / 6; }
  eq('сфера R=1.5: площадь', area, 4 * Math.PI * 2.25, 0.4); eq('сфера: объём > 0 (нормали наружу)', vol, 4 / 3 * Math.PI * 3.375, 0.6); }
// 7g и 7s: время и размер сетки
for (const [n, l, k] of [[1, 0, 0], [3, 2, 4], [7, 0, 0], [7, 4, 8], [7, 3, 5]]) { const t0 = Date.now(), o = M.atomicOrbital(n, l, k), dt = Date.now() - t0; console.log('время ' + n + ',' + l + ',k=' + k + ': ' + dt + ' мс, треугольников ' + (o.pos.indices.length + o.neg.indices.length) / 3 + ', Rmax ' + o.Rmax.toFixed(1) + ' a0, уровень ' + o.level.toExponential(2)); if (dt > 2500) bad++; if (!o.pos.indices.length && !o.neg.indices.length) { bad++; console.log('FAIL пустая поверхность'); } }
// заполнение d
const oh = [{ E: -0.4, set: 0 }, { E: -0.4, set: 0 }, { E: -0.4, set: 0 }, { E: 0.6, set: 1 }, { E: 0.6, set: 1 }];
const cnt = (o) => o.reduce((s, x) => s + x.up + x.dn, 0), unp = (o) => o.reduce((s, x) => s + (x.up !== x.dn ? 1 : 0), 0);
eq('d6 высокоспиновый: неспаренных', unp(M.fillD(oh, 6, true)), 4, 0); eq('d6 низкоспиновый: неспаренных', unp(M.fillD(oh, 6, false)), 0, 0); eq('d4 низкоспиновый', unp(M.fillD(oh, 4, false)), 2, 0); eq('d10', cnt(M.fillD(oh, 10, true)), 10, 0);
// данные: барицентр d-уровней и согласованность с памяткой
{
  const fs2 = await import('fs'); const ref = JSON.parse(fs2.readFileSync(new URL('../data/reference.json', import.meta.url), 'utf8')).values, v = k => ref[k].value;
  eq('Δt/Δo = 4/9', v('cf.Dt_over_Do'), 4 / 9, 1e-9);
  eq('барицентр октаэдра', 2 * v('cf.oh.eg') + 3 * v('cf.oh.t2g'), 0, 1e-9);
  eq('барицентр тетраэдра', 2 * v('cf.td.e') + 3 * v('cf.td.t2'), 0, 1e-9);
  eq('барицентр квадрата', v('cf.sq.dz2') + 2 * v('cf.sq.dxzyz') + v('cf.sq.dxy') + v('cf.sq.dxy') + v('cf.sq.dsq'), 0, 1e-9);
  eq('Δsq = 1,3 (памятка)', v('cf.sq.dsq'), 1.3, 1e-9);
  console.log('ok   данные cf.* согласованы');
}
console.log(bad ? 'ОШИБОК: ' + bad : 'всё в порядке'); process.exit(bad ? 1 : 0);
