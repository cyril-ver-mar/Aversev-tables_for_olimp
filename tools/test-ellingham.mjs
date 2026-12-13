// Проверка диаграмм Эллингема (node tools/test-ellingham.mjs)
import fs from 'node:fs';
import { createRequire } from 'node:module';
const E = createRequire(import.meta.url)('../assets/ellingham.js');
const ref = JSON.parse(fs.readFileSync(new URL('../data/reference.json', import.meta.url), 'utf8'));
E.setRef(ref);
let bad = 0;
const ok = (n, c, x = '') => { if (!c) bad++; console.log((c ? 'ok   ' : 'FAIL ') + n + (x !== '' ? ' — ' + x : '')); };

ok('20 линий доступны', E.lines().length === 20, E.lines().length);
ok('C/CO₂: ΔG°(298) ≈ −394 кДж', Math.abs(E.dG('C/CO2', 298.15) + 394.4) < 1.5, E.dG('C/CO2', 298.15).toFixed(1));
const x1 = E.crossings('C/CO', 'Fe/FeO');
ok('C/CO пересекает Fe/FeO около 1000 K', x1.length === 1 && x1[0] > 850 && x1[0] < 1100, x1.map(t => t.toFixed(0)).join(','));
ok('выше пересечения углерод (до CO) восстанавливает FeO', x1.length === 1 && E.dG('C/CO', x1[0] + 200) < E.dG('Fe/FeO', x1[0] + 200) && E.dG('C/CO', x1[0] - 200) > E.dG('Fe/FeO', x1[0] - 200));
const xb = E.crossings('C/CO', 'C/CO2');
ok('C/CO и C/CO₂ пересекаются около 980 K', xb.length === 1 && Math.abs(xb[0] - 980) < 40, xb.map(t => t.toFixed(0)).join(','));
ok('Al ниже Fe/FeO при 300–2200 K', [300, 1000, 1500, 2200].every(T => E.dG('Al', T) < E.dG('Fe/FeO', T)));
const ag = E.zeroT('Ag');
ok('Ag₂O: ΔG° = 0 около 460 K', ag && Math.abs(ag - 460) < 40, ag && ag.toFixed(0));
ok('Ag₂O: p(O₂) = 1 бар при этой T', ag && Math.abs(E.pO2('Ag', ag) - 1) < 1e-6);
ok('линии металлов идут вверх (ΔS < 0)', E.dG('Cu', 1500) > E.dG('Cu', 300) && E.dG('Mg', 800) > E.dG('Mg', 300));
ok('линия C/CO идёт вниз', E.dG('C/CO', 1500) < E.dG('C/CO', 300));
const tz = E.transitions('Zn');
ok('Zn: изломы при плавлении и кипении', tz.length === 2, tz.map(t => t.T).join(','));
ok('Zn: выше кипения наклон круче', (E.dG('Zn', 1400) - E.dG('Zn', 1300)) > (E.dG('Zn', 1100) - E.dG('Zn', 1000)));
const newKeys = Object.keys(ref.values).filter(k => k.startsWith('ell.'));
ok('новые ключи ell.* verified:false (' + newKeys.length + ')', newKeys.length > 0 && newKeys.every(k => ref.values[k].verified === false));
console.log(bad ? 'Ошибок: ' + bad : 'Все проверки пройдены');
process.exit(bad ? 1 : 0);
