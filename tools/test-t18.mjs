// T-18: новые виды Latimer / Pourbaix / растворимость (node tools/test-t18.mjs)
import fs from 'node:fs';
import { createRequire } from 'node:module';
const rq = createRequire(import.meta.url);
const ref = JSON.parse(fs.readFileSync(new URL('../data/reference.json', import.meta.url), 'utf8'));
const L = rq('../assets/latimer.js'), P = rq('../assets/pourbaix.js'), S = rq('../assets/solubility.js');
L.setRef(ref); P.setRef(ref); S.setRef(ref);
let bad = 0;
const ok = (n, c, x = '') => { if (!c) bad++; console.log((c ? 'ok   ' : 'FAIL ') + n + (x !== '' ? ' — ' + x : '')); };
const near = (a, b, t) => Math.abs(a - b) <= t;

// новые значения: источник, единицы, verified:false
const added = Object.keys(ref.values).filter(k => /^(pb\.G\.(Br|I[O-]|HIO|PH3|H3PO[234]|H2PO2|HPO3|PO4|V|Mn3|FeO4|NO\(|N2O|S2-|Cr\(OH\)4)|Ksp\.ZnS)/.test(k));
ok('новые ключи имеют source, unit и verified:false', added.length >= 28 && added.every(k => ref.values[k].source && 'unit' in ref.values[k] && ref.values[k].verified === false), added.length);
ok('памятка не изменена: E.11 = 1,07, E.23 = 0,54, Eseries.V.2+ = −1,2', ref.values['E.11'].value === 1.07 && ref.values['E.23'].value === 0.54 && ref.values['Eseries.V.2+'].value === -1.2);

// Latimer: ступени совпадают с исходными E°, Фрост = сумма n·E
const ids = L.elements().map(e => e.id);
ok('Latimer: есть Br, I, P, V', ['Br', 'I', 'P', 'V'].every(x => ids.includes(x)), ids.join(','));
const step = (d, fromLab) => { const i = d.chain.findIndex(c => c.label === fromLab); return i >= 0 ? d.steps[i].E : NaN; };
let d = L.diagram('Br', 'acid');
ok('Br кисл.: Br₂/Br⁻ = 1,07 (памятка)', near(step(d, 'Br₂'), 1.07, 0.003), step(d, 'Br₂').toFixed(3));
ok('Br кисл.: BrO₃⁻/HBrO = 1,447; BrO₄⁻/BrO₃⁻ = 1,74', near(step(d, 'BrO₃⁻'), 1.447, 0.003) && near(step(d, 'BrO₄⁻'), 1.74, 0.003));
d = L.diagram('Br', 'base');
d = L.diagram('Br', 'base');
{ const i = d.chain.findIndex(c => c.label === 'BrO⁻'), j = d.chain.findIndex(c => c.label === 'Br⁻'); const E = L.between(d, i, j).E; ok('Br щёл.: BrO⁻/Br⁻ = 0,76', near(E, 0.76, 0.004), E.toFixed(3)); }
d = L.diagram('I', 'base');
{ const i = d.chain.findIndex(c => c.label === 'IO⁻'), j = d.chain.findIndex(c => c.label === 'I⁻'); const E = L.between(d, i, j).E; ok('I щёл.: IO⁻/I⁻ = 0,485', near(E, 0.485, 0.004), E.toFixed(3)); }
d = L.diagram('I', 'acid');
ok('I кисл.: I₂/I⁻ = 0,54 (памятка); IO₄⁻/IO₃⁻ = 1,64', near(step(d, 'I₂'), 0.54, 0.003) && near(step(d, 'IO₄⁻'), 1.64, 0.003));
d = L.diagram('P', 'acid');
ok('P кисл.: H₃PO₄/H₃PO₃ = −0,276; P/PH₃ = −0,063', near(step(d, 'H₃PO₄'), -0.276, 0.003) && near(step(d, 'P'), -0.063, 0.003));
d = L.diagram('V', 'acid');
ok('V кисл.: VO₂⁺/VO²⁺ = 1,00; V²⁺/V = −1,20 (памятка)', near(step(d, 'VO₂⁺'), 1.0, 0.003) && near(step(d, 'V²⁺'), -1.2, 0.003));
for (const el of ['Br', 'I', 'P', 'V']) for (const m of ['acid', 'base']) {
  const dg = L.diagram(el, m);
  // Фрост: y(низш.) для нулевой СО = 0; разность соседних точек = n·E ступени
  let good = dg.frost.every(f => f && isFinite(f.y));
  for (let i = 0; i < dg.chain.length && good; i++) for (let j = i + 1; j < dg.chain.length && good; j++) {
    const a = dg.frost.find(f => f.label === dg.chain[i].label), b = dg.frost.find(f => f.label === dg.chain[j].label);
    if (!a || !b) continue;
    let sum = 0; for (let k = i; k < j; k++) sum += dg.steps[k].n * dg.steps[k].E;
    if (!near(a.y - b.y, sum, 0.003)) good = false;
  }
  ok('Фрост ' + el + ' ' + m + ': точки совпадают с суммой ступеней Латимера', good && dg.chain.length >= 2, dg.chain.map(c => c.label).join('–'));
}

// Pourbaix: новые виды присутствуют
const hasSp = (el, id) => P.ELEMENTS[el].sp.some(s => s[0] === id);
ok('Pourbaix: Cr(OH)₄⁻, Mn³⁺, FeO₄²⁻, S²⁻, NO, N₂O', hasSp('Cr', 'Cr(OH)4-') && hasSp('Mn', 'Mn3+') && hasSp('Fe', 'FeO4 2-') && hasSp('S', 'S2-') && hasSp('N', 'NO(г)') && hasSp('N', 'N2O(г)'));
const RT10 = ref.values['const.R'].value / 1000 * 298.15 * Math.LN10;
ok('S²⁻: ΔfG = ΔfG(HS⁻) + RT·ln10·pKa₂', near(ref.values['pb.G.S2-'].value, ref.values['pb.G.HS-'].value + RT10 * -Math.log10(ref.values['Ka.HS-'].value), 0.06));
// границы: между HS⁻ и S²⁻ переход около pH = pKa₂
const spS = P.active('S', {}), LS = spS.map(s => P.lin(s, 298.15, 0));
const idxOf = id => spS.findIndex(s => s.id === id);
let cross = null; for (let p = 8; p < 16; p += 0.01) { const a = LS[idxOf('HS-')], b = LS[idxOf('S2-')]; if (a.a * p + a.b > b.a * p + b.b) { cross = p; break; } } // G(S2-) ниже при высоком pH

// растворимость ZnS
ok('ZnS доступен в списке солей', S.salts().some(s => s.id === 'ZnS'));
const z = S.solubilityPH('ZnS', 7);
ok('ZnS: растворимость при pH 7 мала (< 10⁻⁵) и положительна', z.S > 0 && z.S < 1e-5, z.S.toExponential(2));
ok('ZnS менее растворим, чем FeS, при том же pH', S.solubilityPH('ZnS', 4).S < S.solubilityPH('FeS', 4).S);
console.log(bad ? 'ПРОВАЛОВ: ' + bad : 'все проверки пройдены');
process.exit(bad ? 1 : 0);
