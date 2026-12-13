#!/usr/bin/env node
// Проверка ядра кинетики: node tools/test-kinetics.mjs
import { createRequire } from 'module';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const K = createRequire(import.meta.url)(path.join(root, 'assets/kinetics.js'));
K.setRef(JSON.parse(fs.readFileSync(path.join(root, 'data/reference.json'), 'utf8')));
let bad = 0;
const ok = (n, c, x = '') => { if (!c) bad++; console.log((c ? 'ok   ' : 'FAIL ') + n + (x !== '' ? ': ' + x : '')); };
const cases = {
  zero: { A: 1, k: 0.05 }, first: { A: 1, k: 0.2 }, second: { A: 1, k: 0.2 }, secondAB: { A: 1, B: 0.6, k: 0.3 },
  rev: { A: 1, B: 0, k1: 0.3, k2: 0.1 }, consec: { A: 1, k1: 0.4, k2: 0.15 }, parallel: { A: 1, k1: 0.3, k2: 0.1 }
};
for (const [id, p] of Object.entries(cases)) {
  const tr = K.simulate(id, p, 10, 600), s = K.SCHEMES[id]; let worst = 0;
  tr.t.forEach((t, i) => { const a = s.analytic(p, t); a.forEach((v, j) => { worst = Math.max(worst, Math.abs(v - tr.y[i][j])); }); });
  ok('RK4 ≈ аналитика: ' + id, worst < 1e-6, 'макс. расхождение ' + worst.toExponential(2));
}
// сохранение массы
for (const [id, p, f] of [['consec', cases.consec, y => y[0] + y[1] + y[2]], ['parallel', cases.parallel, y => y[0] + y[1] + y[2]], ['rev', cases.rev, y => y[0] + y[1]], ['first', cases.first, y => y[0] + y[1]]]) {
  const tr = K.simulate(id, p, 10, 600); let w = 0; tr.y.forEach(y => { w = Math.max(w, Math.abs(f(y) - 1)); });
  ok('сохранение массы: ' + id, w < 1e-9, w.toExponential(2));
}
const mm = K.simulate('mm', { S: 1, E: 0.02, k1: 10, km1: 1, k2: 2 }, 10, 600); let w = 0; mm.y.forEach(y => { w = Math.max(w, Math.abs(y[0] + y[1] + y[2] - 1)); });
ok('сохранение массы: Михаэлис–Ментен (S + ES + P)', w < 1e-9, w.toExponential(2));
// первый порядок: t½ = ln2/k
const tr = K.simulate('first', cases.first, 10, 600); let th = null; for (let i = 1; i < tr.t.length; i++) if (tr.y[i][0] <= 0.5) { th = tr.t[i]; break; }
ok('t½ первого порядка ≈ ln2/k', Math.abs(th - Math.LN2 / 0.2) < 0.02, th.toFixed(3));
// Аррениус: рост T увеличивает k
ok('Аррениус: k(308) > k(298)', K.arrhenius(1e10, 50, 308) > K.arrhenius(1e10, 50, 298));
console.log(bad ? 'ОШИБОК: ' + bad : 'всё в порядке'); process.exit(bad ? 1 : 0);
