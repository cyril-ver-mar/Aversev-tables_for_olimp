// Проверка фазовых диаграмм (node tools/test-phase.mjs)
import fs from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const ph = require('../assets/phase.js');
ph.setRef(JSON.parse(fs.readFileSync(new URL('../data/reference.json', import.meta.url), 'utf8')));
let bad = 0;
const ok = (n, c, x = '') => { if (!c) bad++; console.log((c ? 'ok   ' : 'FAIL ') + n + (x ? ' — ' + x : '')); };
const near = (a, b, tol) => Math.abs(a - b) <= tol;
const tr = (id) => ph.triples(id)[0], cr = (id) => ph.critical(id);
ok('H₂O тройная 273,16 K / 611,7 Па', near(tr('H2O').T, 273.16, 0.001) && near(tr('H2O').P, 611.657, 0.01));
ok('H₂O критическая 647,1 K / 22,06 МПа', near(cr('H2O').T, 647.096, 0.001) && near(cr('H2O').P, 22.064e6, 1e3));
ok('H₂O: пар над жидкостью при 373,12 K = 101,3 кПа', near(ph.wagner('H2O', 373.124), 101325, 300), (ph.wagner('H2O', 373.124) / 1e3).toFixed(2) + ' кПа');
ok('H₂O: фазы', ph.phase('H2O', 250, 1e5) === 'solid' && ph.phase('H2O', 300, 1e5) === 'liquid' && ph.phase('H2O', 400, 1e5) === 'gas' && ph.phase('H2O', 700, 3e7) === 'sc' && ph.phase('H2O', 300, 1e3) === 'gas', [ph.phase('H2O', 250, 1e5), ph.phase('H2O', 300, 1e5), ph.phase('H2O', 400, 1e5), ph.phase('H2O', 700, 3e7), ph.phase('H2O', 300, 1e3)].join(','));
ok('H₂O: лёд плавится при повышении давления (270 K, 50 МПа — жидкость; 270 K, 0,1 МПа — лёд)', ph.phase('H2O', 270, 5e7) === 'liquid' && ph.phase('H2O', 270, 1e5) === 'solid', ph.phase('H2O', 270, 5e7) + ',' + ph.phase('H2O', 270, 1e5));
ok('H₂O: на границе сублимации лёд/пар', ph.phase('H2O', 260, 1e5) === 'solid');
ok('CO₂ тройная 216,6 K / 0,518 МПа', near(tr('CO2').T, 216.592, 0.001) && near(tr('CO2').P, 0.51795e6, 100));
ok('CO₂: 298 K, 1 атм — газ; 298 K, 10 МПа — жидкость; 250 K, 1 атм — газ', ph.phase('CO2', 298, 101325) === 'gas' && ph.phase('CO2', 298, 1e7) === 'liquid' && ph.phase('CO2', 250, 101325) === 'gas', [ph.phase('CO2', 298, 101325), ph.phase('CO2', 298, 1e7)].join(','));
ok('CO₂: 190 K, 1 атм — твёрдый (сухой лёд); 196 K — газ', ph.phase('CO2', 190, 101325) === 'solid' && ph.phase('CO2', 196, 101325) === 'gas', ph.phase('CO2', 190, 101325) + ',' + ph.phase('CO2', 196, 101325));
ok('CO₂: сверхкритический 320 K, 10 МПа', ph.phase('CO2', 320, 1e7) === 'sc');
ok('N₂: кипение 77,4 K при 101 кПа', near(ph.wagner('N2', 77.355), 101325, 8000), (ph.wagner('N2', 77.355) / 1e3).toFixed(2));
ok('I₂: твёрдый при 350 K, 1 атм; газ при 400 K, 1 кПа', ph.phase('I2', 350, 101325) === 'solid' && ph.phase('I2', 400, 1e3) === 'gas', ph.phase('I2', 350, 101325) + ',' + ph.phase('I2', 400, 1e3));
ok('I₂: жидкость при 400 K, 1 атм', ph.phase('I2', 400, 101325) === 'liquid', ph.phase('I2', 400, 101325));
ok('S: α при 300 K, 1 атм; β при 380 K; жидкость при 420 K', ph.phase('S', 300, 1e5) === 'alpha' && ph.phase('S', 380, 1e5) === 'beta' && ph.phase('S', 420, 1e5) === 'liquid', [ph.phase('S', 300, 1e5), ph.phase('S', 380, 1e5), ph.phase('S', 420, 1e5)].join(','));
ok('S: при 200 МПа моноклинной нет — α и жидкость', ph.phase('S', 400, 2e8) === 'alpha' && ph.phase('S', 500, 2e8) === 'liquid', ph.phase('S', 400, 2e8) + ',' + ph.phase('S', 500, 2e8));
ok('C: графит при 1 атм, алмаз при 10 ГПа и 1000 K, жидкость при 5500 K', ph.phase('C', 1000, 1e5) === 'graphite' && ph.phase('C', 1000, 1e10) === 'diamond' && ph.phase('C', 5500, 1e5) === 'gas' && ph.phase('C', 5500, 1e9) === 'liquid', [ph.phase('C', 1000, 1e5), ph.phase('C', 1000, 1e10), ph.phase('C', 5500, 1e5)].join(','));
// все вещества: линии строятся
for (const id of ph.IDS) { const L = ph.lines(id); ok(id + ': линий ' + L.length + ', точки конечны', L.length >= 3 && L.every(l => l.pts.every(p => isFinite(p[0]) && isFinite(p[1]) && p[1] > 0))); }
// бинарная
const b = ph.bin('PbSn');
ok('Pb–Sn: ликвидус в эвтектике = Te', near(b.liquidus(b.xe), b.Te, 1e-9) && near(b.liquidus(0), b.TA, 1e-9) && near(b.liquidus(100), b.TB, 1e-9));
let s = ph.binState('PbSn', 30, 250);
ok('Pb–Sn 30 %, 250 °C: α + жидкость, рычаг', s.phases[0] === 'α + жидкость' && s.lever && near(s.lever.a.frac + s.lever.b.frac, 1, 1e-9), JSON.stringify(s.lever));
if (s.lever) { const L = s.lever; ok('рычаг: баланс масс x = Σ f·x', near(L.a.frac * L.a.x + L.b.frac * L.b.x, 30, 1e-6)); }
s = ph.binState('PbSn', 40, 350); ok('Pb–Sn 40 %, 350 °C: расплав', /расплав/.test(s.phases[0]));
s = ph.binState('PbSn', 40, 100); ok('Pb–Sn 40 %, 100 °C: α + β', /α \+ β/.test(s.phases[0]));
s = ph.binState('BiCd', 70, 200); ok('Bi–Cd 70 %, 200 °C: жидкость + β', s.phases[0] === 'жидкость + β', s.phases[0]);
{ const V = JSON.parse(fs.readFileSync(new URL('../data/reference.json', import.meta.url), 'utf8')).values; const Tt = V['ph.CO2.Tt'].value; const sub = Math.exp(V['ph.CO2.sub.A'].value - V['ph.CO2.sub.B'].value / Tt), vap = Math.exp(V['ph.CO2.vap.A'].value - V['ph.CO2.vap.B'].value / Tt), pt = V['ph.CO2.Pt'].value * 1e6; ok('CO₂: сублимация и испарение сходятся в тройной точке 0,518 МПа', near(sub, pt, 300) && near(vap, pt, 300), (sub / 1e6).toFixed(5) + ' / ' + (vap / 1e6).toFixed(5) + ' МПа'); }
{ const V = JSON.parse(fs.readFileSync(new URL('../data/reference.json', import.meta.url), 'utf8')).values; const Tt = V['ph.N2.Tt'].value; const sub = Math.exp(V['ph.N2.sub.A'].value - V['ph.N2.sub.B'].value / Tt), vap = Math.exp(V['ph.N2.vap.A'].value - V['ph.N2.vap.B'].value / Tt), pt = V['ph.N2.Pt'].value * 1e3; ok('N₂: сублимация и испарение сходятся в тройной точке 12,52 кПа', near(sub, pt, 30) && near(vap, pt, 30), (sub / 1e3).toFixed(3) + ' / ' + (vap / 1e3).toFixed(3) + ' кПа'); }

// все тройные точки всех веществ: каждая граница, приходящая в точку, заканчивается точно в ней
const NM = { H2O: 'H₂O', CO2: 'CO₂', N2: 'N₂', I2: 'I₂', S: 'S', C: 'C' };
let nTri = 0;
for (const id of ph.IDS) {
  const L = ph.lines(id), ends = [];
  L.forEach(l => { ends.push([l.name, l.pts[0]]); ends.push([l.name, l.pts[l.pts.length - 1]]); });
  for (const t of ph.triples(id)) {
    nTri++;
    const hit = ends.filter(([, p]) => Math.abs(p[0] - t.T) <= 0.05 && Math.abs(Math.log(p[1] / t.P)) <= 0.01);
    const near = ends.filter(([, p]) => Math.abs(p[0] - t.T) <= 0.03 * t.T && Math.abs(Math.log(p[1] / t.P)) <= 0.7);
    ok(NM[id] + ' тройная (' + t.label + ') ' + t.T + ' K / ' + t.P.toExponential(3) + ' Па: границ сходится ' + hit.length + ', рядом обрывается мимо точки ' + (near.length - hit.length), hit.length >= 3 && near.length === hit.length, hit.map(h => h[0]).join('; '));
  }
}
ok('проверено тройных точек: ' + nTri, nTri === 9);
console.log(bad ? 'ПРОВАЛОВ: ' + bad : 'всё в порядке'); process.exit(bad ? 1 : 0);
