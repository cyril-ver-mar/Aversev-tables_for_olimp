// Проверка T-21: уточнённые фазовые кривые и изломы Эллингема (node tools/test-t21.mjs)
import fs from 'node:fs';
import { createRequire } from 'node:module';
const rq = createRequire(import.meta.url);
const ph = rq('../assets/phase.js'), E = rq('../assets/ellingham.js');
const ref = JSON.parse(fs.readFileSync(new URL('../data/reference.json', import.meta.url), 'utf8'));
ph.setRef(ref); E.setRef(ref);
let bad = 0;
const ok = (n, c, x = '') => { if (!c) bad++; console.log((c ? 'ok   ' : 'FAIL ') + n + (x !== '' ? ' — ' + x : '')); };
const near = (a, b, tol) => Math.abs(a - b) <= tol;
const line = (id, name) => ph.lines(id).find(l => l.name.startsWith(name));
const at = (l, T) => { // P на линии при T (линейная интерполяция по точкам)
  const p = l.pts; for (let i = 1; i < p.length; i++) if ((p[i - 1][0] - T) * (p[i][0] - T) <= 0) { const f = (T - p[i - 1][0]) / (p[i][0] - p[i - 1][0]); return Math.exp(Math.log(p[i - 1][1]) + f * (Math.log(p[i][1]) - Math.log(p[i - 1][1]))); } return NaN;
};
// CO2: сублимация Span–Wagner: при 194,7 K давление около 1 атм (сухой лёд)
const sub = line('CO2', 'твёрдое ⇄ газ');
ok('CO₂: сублимация — уравнение Span–Wagner', /Span/.test(sub.eq), sub.eq);
ok('CO₂: сублимация при 194,686 K ≈ 101,325 кПа', near(at(sub, 194.686) / 101325, 1, 0.01), (at(sub, 194.686) / 1e3).toFixed(2) + ' кПа');
const vap = line('CO2', 'жидкость ⇄ газ');
ok('CO₂: пар при 273,15 K ≈ 3,49 МПа', near(at(vap, 273.15) / 3.485e6, 1, 0.01), (at(vap, 273.15) / 1e6).toFixed(3) + ' МПа');
// N2: кипение 77,355 K при 101,325 кПа
const nv = line('N2', 'жидкость ⇄ газ');
ok('N₂: кипение 77,355 K = 101,325 кПа', near(at(nv, 77.355) / 101325, 1, 0.002), (at(nv, 77.355) / 1e3).toFixed(2) + ' кПа');
const ns = line('N2', 'твёрдое ⇄ газ');
ok('N₂: сублимация — Fray–Schmitt', /Fray/.test(ns.eq), ns.eq);
ok('N₂: сублимация монотонна и непрерывна около 35 K', ns.pts.every((p, i) => i === 0 || p[1] > ns.pts[i - 1][1]));
// I2: жидкость кипит при 457,5 K
const iv = line('I2', 'жидкость ⇄ газ');
ok('I₂: кипение около 457,5 K при 101,325 кПа', near(at(iv, 457.5) / 101325, 1, 0.03), (at(iv, 457.5) / 1e3).toFixed(1) + ' кПа');
// вода: лёд III/V/VI
const names = ph.lines('H2O').map(l => l.name);
ok('H₂O: есть кривые плавления льда III, V, VI', ['лёд III', 'лёд V', 'лёд VI'].every(n => names.some(x => x.startsWith(n))), names.join('; '));
ok('H₂O: 250 K, 300 МПа — лёд (твёрдое); 255 K, 300 МПа — жидкость', ph.phase('H2O', 250, 3e8) === 'solid' && ph.phase('H2O', 255, 3e8) === 'liquid');
ok('H₂O: 260 K, 500 МПа — лёд; 300 K, 800 МПа — жидкость', ph.phase('H2O', 260, 5e8) === 'solid' && ph.phase('H2O', 300, 8e8) === 'liquid');
// непрерывность кривых плавления воды в стыках
const mI = line('H2O', 'лёд I'), mIII = line('H2O', 'лёд III'), mV = line('H2O', 'лёд V'), mVI = line('H2O', 'лёд VI');
const ends = (l) => [l.pts[0], l.pts[l.pts.length - 1]];
ok('H₂O: лёд I и лёд III стыкуются при 208,6 МПа', near(ends(mI)[0][1] / ends(mIII)[0][1], 1, 1e-6), ends(mI)[0][1].toExponential(4));
ok('H₂O: лёд III и лёд V стыкуются', near(ends(mIII)[1][1] / ends(mV)[0][1], 1, 1e-6));
ok('H₂O: лёд V и лёд VI стыкуются', near(ends(mV)[1][1] / ends(mVI)[0][1], 1, 1e-5));
// Эллингем
for (const [id, T, sym] of [['Fe/FeO', 1811, 'Fe'], ['Ni', 1728, 'Ni'], ['Mn', 1519, 'Mn'], ['Si', 1687, 'Si'], ['Ti', 1941, 'Ti'], ['Cr', 2180, 'Cr']]) {
  const t = E.transitions(id);
  ok('Эллингем ' + id + ': излом при плавлении ' + sym + ' (' + T + ' K)', t.some(x => Math.abs(x.T - T) < 0.5), t.map(x => x.T).join(','));
}
const pb = E.transitions('Pb');
ok('Эллингем Pb: излом при плавлении PbO (1160 K)', pb.some(x => x.ox && Math.abs(x.T - 1160) < 0.5), pb.map(x => x.kind + ' ' + x.T).join(', '));
const slope = (id, a, b) => (E.dG(id, b) - E.dG(id, a)) / (b - a);
ok('Эллингем Pb: выше плавления PbO наклон меньше', slope('Pb', 1170, 1220) < slope('Pb', 1100, 1150));
ok('Эллингем Fe/FeO: выше плавления Fe наклон больше', slope('Fe/FeO', 1820, 1870) > slope('Fe/FeO', 1750, 1800));
ok('Эллингем: ΔG° непрерывно в точках переходов', Math.abs(E.dG('Pb', 1160.001) - E.dG('Pb', 1159.999)) < 0.01 && Math.abs(E.dG('Fe/FeO', 1811.001) - E.dG('Fe/FeO', 1810.999)) < 0.01);
// новые ключи
const nk = Object.keys(ref.values).filter(k => /^(ph\.(CO2\.(subsw|vsat|meltsw)|N2\.(vsat|meltsw|subFS)|I2\.(subAN|vapAN|mmHg)|H2O\.m(III|V|VI))|ell\.(Tm|Hm)\.(Fe|Ni|Mn|Si|Ti|Cr|Hg|PbO)$|ell\.(Tb|Hb)\.(Al|Ag|Cu)$)/.test(k));
ok('новые ключи T-21 есть (' + nk.length + ') и все verified:false, с источником и единицей', nk.length >= 80 && nk.every(k => ref.values[k].verified === false && ref.sources[ref.values[k].source] && 'unit' in ref.values[k]));
console.log(bad ? 'ПРОВАЛОВ: ' + bad : 'всё в порядке'); process.exit(bad ? 1 : 0);
