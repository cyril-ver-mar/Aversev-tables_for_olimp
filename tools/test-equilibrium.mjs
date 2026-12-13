// Проверка калькулятора равновесий (node tools/test-equilibrium.mjs)
import fs from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const eq = require('../assets/equilibrium.js');
eq.setRef(JSON.parse(fs.readFileSync(new URL('../data/reference.json', import.meta.url), 'utf8')));
let bad = 0;
const ok = (n, c, x = '') => { if (!c) bad++; console.log((c ? 'ok   ' : 'FAIL ') + n + (x ? ' — ' + x : '')); };
const near = (a, b, tol) => Math.abs(a - b) <= tol;
const P = (id) => eq.preset(id);
let rx = P('caco3'), t = eq.thermo(rx);
ok('CaCO₃: ΔH° ≈ 178,4 кДж/моль', near(t.dH, 178.4, 0.5), t.dH.toFixed(2));
ok('CaCO₃: T(ΔG°=0) ≈ 1110 K', near(eq.tZero(rx), 1110, 25), eq.tZero(rx).toFixed(1));
rx = P('haber'); t = eq.thermo(rx);
ok('Габер: ΔH° ≈ −92,2 кДж/моль', near(t.dH, -92.2, 0.3), t.dH.toFixed(2));
ok('Габер: K(298 K) порядка 6·10⁵', eq.K(rx, 298.15) > 1e5 && eq.K(rx, 298.15) < 5e6, eq.K(rx, 298.15).toExponential(3));
ok('Габер: Δn(газ) = −2', eq.dnGas(rx) === -2);
ok('Габер: K падает с ростом T', eq.K(rx, 700) < eq.K(rx, 500));
rx = P('n2o4'); ok('N₂O₄: ΔH° ≈ 57,2', near(eq.thermo(rx).dH, 57.24, 0.3), eq.thermo(rx).dH.toFixed(2));
rx = P('so3'); ok('SO₃: экзотермическая', eq.thermo(rx).dH < 0, eq.thermo(rx).dH.toFixed(2));
rx = P('wgs'); ok('конверсия водяного газа: Δn = 0', eq.dnGas(rx) === 0);
// Q и направление
rx = P('haber');
let q = eq.Q(rx, [1, 1, 1, 1]); ok('Q при всех p = 1 равно 1', near(q, 1, 1e-12));
ok('ΔG = ΔG° при Q = 1', near(eq.dGactual(rx, 500, 1), eq.dG(rx, 500), 1e-12));
// равновесие: H2 + I2 = 2HI, начало 1 + 1, K известно
rx = P('hi');
let e = eq.equilibrium(rx, [1, 1, 0], 700, 1, 1);
let K = eq.K(rx, 700); const n = e.n; const Kcalc = (n[2] * n[2]) / (n[0] * n[1]);
ok('H₂+I₂: равновесие удовлетворяет K', e.ok && near(Kcalc / K, 1, 1e-6), Kcalc.toExponential(4) + ' vs ' + K.toExponential(4));
ok('H₂+I₂: сохранение атомов', near(n[0] + n[2] / 2, 1, 1e-9) && near(n[1] + n[2] / 2, 1, 1e-9));
// Габер: стехиометрия 1:3
rx = P('haber'); e = eq.equilibrium(rx, [1, 3, 0], 700, 200, 1);
ok('Габер 700 K, 200 бар: есть равновесие, ξ в (0;1)', e.ok && e.xi > 0 && e.xi < 1, e.ok ? e.xi.toFixed(4) : e.msg);
if (e.ok) { const nn = e.n, tot = nn[0] + nn[1] + nn[2]; const Kc = Math.pow(nn[2] / tot * 200, 2) / ((nn[0] / tot * 200) * Math.pow(nn[1] / tot * 200, 3)); ok('Габер: Kp из состава = K', near(Kc / eq.K(rx, 700), 1, 1e-5), Kc.toExponential(4)); }
const e2 = eq.equilibrium(rx, [1, 3, 0], 700, 1, 1);
ok('Габер: при большем P выход NH₃ выше', e.ok && e2.ok && e.n[2] > e2.n[2], e.n[2].toFixed(4) + ' > ' + e2.n[2].toFixed(4));
// раствор: этерификация
rx = P('ester'); e = eq.equilibrium(rx, [1, 1, 0, 0], 298.15, 1, 1);
ok('этерификация: равновесие найдено', e.ok, e.ok ? 'ξ=' + e.xi.toFixed(4) + ' K=' + eq.K(rx, 298.15).toFixed(3) : e.msg);
// все пресеты считаются
for (const p of eq.PRESETS) { const r = eq.preset(p.id); const tt = eq.thermo(r); ok('пресет ' + p.id + ': ΔH, K конечны', isFinite(tt.dH) && isFinite(tt.dS) && isFinite(eq.K(r, 500))); }
console.log(bad ? 'ПРОВАЛОВ: ' + bad : 'всё в порядке'); process.exit(bad ? 1 : 0);
