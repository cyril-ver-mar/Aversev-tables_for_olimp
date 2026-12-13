#!/usr/bin/env node
// Проверка ядра комплексов: node tools/test-complexes.mjs
import { createRequire } from 'module';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const C = createRequire(import.meta.url)(path.join(root, 'assets/complexes.js'));
const ref = JSON.parse(fs.readFileSync(path.join(root, 'data/reference.json'), 'utf8')); C.setRef(ref);
let bad = 0;
const ok = (n, c, x = '') => { if (!c) bad++; console.log((c ? 'ok   ' : 'FAIL ') + n + (x !== '' ? ': ' + x : '')); };
const sys = C.systems(ref);
const cu = sys.find(s => s.id === 'k:Cu-NH3'), ag = sys.find(s => s.id === 'k:Ag-NH3');
ok('Cu–NH3: 4 ступени', cu && cu.beta.length === 4, cu && cu.forms.join(' '));
ok('Ag–NH3: 2 ступени', ag && ag.beta.length === 2, ag && ag.forms.join(' '));
let worst = 0;
sys.forEach(s => { const b = s.beta.map(x => x == null ? 0 : x); for (let lg = -25; lg <= 5; lg += 0.25) { const a = C.alphas(b, Math.pow(10, lg)); worst = Math.max(worst, Math.abs(a.reduce((x, y) => x + y, 0) - 1)); } });
ok('сумма долей = 1 для всех систем', worst < 1e-12, worst);
// баланс масс: Cu, C_M = 0,01; C_L = 0,04
for (const [s, CM, CL] of [[cu, 0.01, 0.04], [cu, 0.01, 0.005], [ag, 0.005, 0.02], [cu, 0.1, 1.0]]) {
  const l = C.solveFreeL(s.beta, CM, CL), nb = C.nbar(s.beta, l), res = l + nb * CM - CL;
  ok('баланс масс ' + s.id + ' CM=' + CM + ' CL=' + CL, Math.abs(res) < 1e-9 * Math.max(CL, 1e-6), 'L=' + l.toExponential(3) + ', невязка ' + res.toExponential(2) + ', n̄=' + nb.toFixed(3));
}
// βn = 1/Kнест: Ag(NH3)2+ из памяток
const agm = sys.find(s => s.id === 'm:Ag1-NH3');
ok('Ag(NH3)2+ из памяток: β2 = 1/Kнест', agm && Math.abs(agm.beta[1] * ref.values['Kinst.Ag(NH3)2+'].value - 1) < 1e-9, agm && agm.beta[1].toExponential(3));
console.log(bad ? 'ОШИБОК: ' + bad : 'всё в порядке'); process.exit(bad ? 1 : 0);
