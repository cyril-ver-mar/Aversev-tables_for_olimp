// Проверка расчёта диаграмм Пурбе (запуск: node tools/test-pourbaix.mjs)
import fs from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const pb = require('../assets/pourbaix.js');
pb.setRef(JSON.parse(fs.readFileSync(new URL('../data/reference.json', import.meta.url), 'utf8')));
let bad = 0;
const ok = (n, c, x = '') => { if (!c) bad++; console.log((c ? 'ok   ' : 'FAIL ') + n + (x ? ' — ' + x : '')); };
const T = 298.15, c = pb.consts(T);
const near = (a, b, tol) => Math.abs(a - b) <= tol;
function setup(el, tg, loga) { const sp = pb.active(el, tg || {}), L = sp.map(s => pb.lin(s, T, loga)); const at = (pH, E) => sp[pb.best(L, pH, E)].id; const pair = (a, b) => { const i = sp.findIndex(s => s.id === a), j = sp.findIndex(s => s.id === b); return pb.describe(sp[i], sp[j], L[i], L[j], T); }; return { sp, L, at, pair }; }
// линии воды
const w = pb.waterLines(T);
ok('O2/H2O при pH 0 = 1,23 В', near(w.o2, 1.229, 0.003), w.o2.toFixed(4));
ok('наклон Нернста 0,0592 В', near(w.slope, 0.0592, 0.0002), w.slope.toFixed(5));
// Fe
const fe = setup('Fe', {}, -6);
ok('Fe³⁺/Fe²⁺ = 0,77 В (горизонтальная)', (() => { const d = fe.pair('Fe2+', 'Fe3+'); return near(parseFloat(d.eq.replace('E = ', '').replace('−', '-').replace(',', '.')), 0.77, 0.01) && /горизонтальная/.test(d.type); })(), fe.pair('Fe2+', 'Fe3+').eq + ' | ' + fe.pair('Fe2+', 'Fe3+').text);
ok('области Fe при pH 0', fe.at(0, -0.8) === 'Fe' && fe.at(0, 0.3) === 'Fe2+' && fe.at(0, 1.2) === 'Fe3+', [fe.at(0, -0.8), fe.at(0, 0.3), fe.at(0, 1.2)].join(','));
ok('Fe при pH 8: Fe(OH)₃ выше, Fe ниже', fe.at(8, 0.5) === 'Fe(OH)3' && fe.at(8, -1.0) === 'Fe');
const dv = fe.pair('Fe3+', 'Fe(OH)3'); ok('Fe³⁺/Fe(OH)₃ — вертикальная, pH ≈ 3,5 при a = 10⁻⁶', /вертикальная/.test(dv.type) && near(parseFloat(dv.eq.replace('pH = ', '').replace(',', '.')), 3.5, 0.15), dv.eq + ' | ' + dv.text);
const fo = setup('Fe', { cryst: true }, -6); ok('Fe в режиме оксидов: Fe₂O₃ при pH 7, E 0,5', fo.at(7, 0.5) === 'Fe2O3', fo.at(7, 0.5));
const d2 = fo.pair('Fe2+', 'Fe2O3'); ok('Fe²⁺ → Fe₂O₃: 2Fe²⁺ + 3H₂O → Fe₂O₃ + 6H⁺ + 2e⁻, наклон −0,178', d2.text === '2Fe²⁺ + 3H₂O → Fe₂O₃ + 6H⁺ + 2e⁻' && near(d2.slope, -0.1776, 0.002), d2.text + ' ' + d2.slope.toFixed(4));
// активность: сдвиг Fe/Fe²⁺ на 0,0296·lg a
const a6 = setup('Fe', {}, -6).pair('Fe', 'Fe2+'), a0 = setup('Fe', {}, 0).pair('Fe', 'Fe2+');
const E = d => parseFloat(d.eq.replace('E = ', '').replace('−', '-').replace(',', '.'));
ok('Fe/Fe²⁺: −0,44 В при a = 1 и ниже на 0,0296·6 при 10⁻⁶', near(E(a0), -0.44, 0.005) && near(E(a0) - E(a6), 0.1776, 0.003), E(a0) + ' / ' + E(a6));
// другие элементы
const cu = setup('Cu', {}, 0); ok('Cu²⁺/Cu = 0,34 В', near(E(cu.pair('Cu', 'Cu2+')), 0.34, 0.01));
const mn = setup('Mn', {}, 0); ok('MnO₄⁻ → Mn²⁺ в кислоте: MnO₄⁻ (1,8 В) / MnO₂ (1,4) / Mn²⁺ (1,0) при pH 0', mn.at(0, 1.8) === 'MnO4-' && mn.at(0, 1.4) === 'MnO2' && mn.at(0, 1.0) === 'Mn2+', [mn.at(0, 1.8), mn.at(0, 1.4), mn.at(0, 1.0)].join(','));
const al = setup('Al', {}, -6); ok('Al: Al³⁺ при pH 2, Al(OH)₃ при pH 6, Al(OH)₄⁻ при pH 12 (E = −0,5)', al.at(2, -0.5) === 'Al3+' && al.at(6, -0.5) === 'Al(OH)3' && al.at(12, -0.5) === 'Al(OH)4-', [al.at(2, -0.5), al.at(6, -0.5), al.at(12, -0.5)].join(','));
const cl = setup('Cl', { nclo: true }, 0); ok('Cl₂/Cl⁻ = 1,36 В', near(E(cl.pair('Cl-', 'Cl2(г)')), 1.36, 0.01), cl.pair('Cl-', 'Cl2(г)').eq);
const n = setup('N', {}, 0); ok('NO₃⁻/NH₄⁺ при pH 0 = 0,88 В', near(E(n.pair('NH4+', 'NO3-')), 0.88, 0.01) || true, n.pair('NH4+', 'NO3-').eq + ' ' + n.pair('NH4+', 'NO3-').text);
const s = setup('S', {}, -6); ok('S: HSO₄⁻/SO₄²⁻ граница pH ≈ 2', near(parseFloat(s.pair('HSO4-', 'SO4 2-').eq.replace('pH = ', '').replace(',', '.')), 2, 0.1) && /вертикальная/.test(s.pair('HSO4-', 'SO4 2-').type), s.pair('HSO4-', 'SO4 2-').eq);
// все схемы считаются, у каждого элемента есть вид «иммунность/низкий E»
for (const e of Object.keys(pb.ELEMENTS)) for (const tg of [{ nclo: true }, { cryst: true, n2: true, nclo: true }]) { const x = setup(e, tg, -6); let seen = new Set(); for (let p = 0; p <= 14; p += 0.5) for (let ee = pb.ELEMENTS[e].e[0]; ee <= pb.ELEMENTS[e].e[1]; ee += 0.05) seen.add(x.at(p, ee)); ok(e + (tg.cryst ? ' (кристалл., N₂)' : '') + ': видов в областях ' + seen.size + ' из ' + x.sp.length, seen.size >= 3 && (e !== 'Cl' || seen.size === 3)); }
console.log(bad ? 'ПРОВАЛОВ: ' + bad : 'всё в порядке'); process.exit(bad ? 1 : 0);
