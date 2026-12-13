// Проверка кривых титрования (node tools/test-titration.mjs)
import fs from 'node:fs';
import { createRequire } from 'node:module';
const T = createRequire(import.meta.url)('../assets/titration.js');
const ref = JSON.parse(fs.readFileSync(new URL('../data/reference.json', import.meta.url), 'utf8'));
T.setRef(ref);
const V = k => ref.values[k].value;
let bad = 0;
const ok = (n, c, x = '') => { if (!c) bad++; console.log((c ? 'ok   ' : 'FAIL ') + n + (x !== '' ? ' — ' + x : '')); };
const near = (a, b, t) => Math.abs(a - b) <= t;
// смесь: колба V0=25 мл, титрант v мл
const mix = (a, t, v, V0 = 25) => { const Vt = V0 + v; return [...a.map(c => ({ ...c, C: c.C * V0 / Vt })), ...t.map(c => ({ ...c, C: c.C * v / Vt }))]; };
const NaOH = C => ({ type: 'sb', C }), HCl = C => ({ type: 'sa', C });
const AcOH = C => ({ type: 'wa', C, Ka: [V('Ka.CH3COOH')] });

let p = T.pHmix(mix([HCl(0.1)], [NaOH(0.1)], 25));
ok('0,1 M HCl + 0,1 M NaOH: pH в т.э. = 7,00', near(p, 7, 0.005), p.toFixed(3));
p = T.pHmix(mix([HCl(0.1)], [], 0)); ok('0,1 M HCl: pH = 1,00', near(p, 1, 0.005), p.toFixed(3));
p = T.pHmix(mix([HCl(0.1)], [NaOH(0.1)], 12.5)); ok('HCl, половина: pH ≈ 1,48', near(p, 1.477, 0.01), p.toFixed(3));
p = T.pHmix(mix([HCl(0.1)], [NaOH(0.1)], 30)); ok('HCl после т.э. (30 мл): pH ≈ 11,96', near(p, 11.96, 0.02), p.toFixed(3));
const pKa = -Math.log10(V('Ka.CH3COOH'));
p = T.pHmix(mix([AcOH(0.1)], [NaOH(0.1)], 12.5)); ok('CH₃COOH, полуэквивалентность: pH = pKa ≈ ' + pKa.toFixed(2), near(p, pKa, 0.03), p.toFixed(3));
p = T.pHmix(mix([AcOH(0.1)], [NaOH(0.1)], 25)); ok('CH₃COOH, т.э.: pH ≈ 8,72', near(p, 8.72, 0.03), p.toFixed(3));
p = T.pHmix(mix([AcOH(0.1)], [], 0)); ok('0,1 M CH₃COOH: pH ≈ 2,88', near(p, 2.88, 0.03), p.toFixed(3));
const P = C => ({ type: 'wa', C, Ka: [V('Ka.H3PO4'), V('Ka.H2PO4-'), V('Ka.HPO42-')] });
p = T.pHmix(mix([P(0.1)], [NaOH(0.1)], 25)); ok('H₃PO₄, 1-я т.э.: pH ≈ ½(pKa1+pKa2) = ' + ((-Math.log10(V('Ka.H3PO4')) - Math.log10(V('Ka.H2PO4-'))) / 2).toFixed(2), near(p, (-Math.log10(V('Ka.H3PO4')) - Math.log10(V('Ka.H2PO4-'))) / 2, 0.1), p.toFixed(3));
p = T.pHmix(mix([P(0.1)], [NaOH(0.1)], 50)); ok('H₃PO₄, 2-я т.э.: pH ≈ 9,7', near(p, (-Math.log10(V('Ka.H2PO4-')) - Math.log10(V('Ka.HPO42-'))) / 2, 0.25), p.toFixed(3));
p = T.pHmix(mix([{ type: 'wb', C: 0.1, Kb: V('Kb.NH3') }], [HCl(0.1)], 25)); ok('NH₃ + HCl, т.э.: pH < 7', p < 7 && p > 4.5, p.toFixed(3));
p = T.pHmix(mix([HCl(0.1)], [{ type: 'wb', C: 0.1, Kb: V('Kb.NH3') }], 25)); ok('HCl, титрант NH₃, т.э.: pH < 7', p < 7, p.toFixed(3));
// монотонность
let mono = true, prev = -1; for (let v = 0; v <= 40; v += 0.5) { const q = T.pHmix(mix([AcOH(0.1)], [NaOH(0.1)], v)); if (q < prev - 1e-6) mono = false; prev = q; }
ok('CH₃COOH + NaOH: pH растёт с объёмом', mono);

// ЭДТА
ok('α(Y⁴⁻) растёт с pH', T.edtaAlpha4(4) < T.edtaAlpha4(8) && T.edtaAlpha4(8) < T.edtaAlpha4(12));
ok('α(Y⁴⁻) при pH 12 ≈ 0,98', near(T.edtaAlpha4(12), 0.98, 0.02), T.edtaAlpha4(12).toFixed(3));
const oc = { CM: 0.01, VM: 25, CY: 0.01, lgK: V('tit.lgK.CaY'), pH: 10 };
ok('Ca²⁺ + ЭДТА: до т.э. pCa ≈ 2,4', near(T.complexCurve(oc, 10), -Math.log10(0.01 * 15 / 35), 0.05), T.complexCurve(oc, 10).toFixed(2));
ok('Ca²⁺ + ЭДТА: pCa растёт через т.э.', T.complexCurve(oc, 24) < T.complexCurve(oc, 25) && T.complexCurve(oc, 25) < T.complexCurve(oc, 26));
ok('при меньшем pH скачок меньше', (T.complexCurve({ ...oc, pH: 6 }, 26) - T.complexCurve({ ...oc, pH: 6 }, 24)) < (T.complexCurve(oc, 26) - T.complexCurve(oc, 24)));

// осаждение
const op = { CAg: 0.1, VAg: 25, swap: true, halides: [{ C: 0.1, Ksp: V('Ksp.AgCl') }] };
ok('Cl⁻ + Ag⁺: т.э. pAg = ½pKsp = ' + (-Math.log10(Math.sqrt(V('Ksp.AgCl')))).toFixed(2), near(T.precipCurve(op, 25), -Math.log10(Math.sqrt(V('Ksp.AgCl'))), 0.01), T.precipCurve(op, 25).toFixed(3));
ok('Cl⁻ + Ag⁺: до т.э. pAg большой, после — малый', T.precipCurve(op, 10) > T.precipCurve(op, 25) && T.precipCurve(op, 25) > T.precipCurve(op, 40));

// редокс
const orr = { CR: 0.1, VR: 25, CT: 0.1, nT: 1, ER: V('E.18'), ET: V('tit.E.Ce') };
const eeq = (V('E.18') + V('tit.E.Ce')) / 2;
ok('Fe²⁺ + Ce⁴⁺: E в т.э. = (E°Fe + E°Ce)/2 = ' + eeq.toFixed(3), near(T.redoxCurve(orr, 25), eeq, 1e-6), T.redoxCurve(orr, 25).toFixed(3));
ok('Fe²⁺ + Ce⁴⁺: полуэквивалентность E = E°Fe', near(T.redoxCurve(orr, 12.5), V('E.18'), 1e-9));
const omn = { CR: 0.1, VR: 25, CT: 0.02, nT: 5, ER: V('E.18'), ET: V('E.05'), pH: 0, hdep: true };
ok('Fe²⁺ + MnO₄⁻: т.э. при 5·Cт·V = C·V₀ → 25 мл', near(0.1 * 25 / (0.02 * 5), 25, 1e-9));
ok('Fe²⁺ + MnO₄⁻ (pH 0): E т.э. = (E°Fe + 5·1,51)/6', near(T.redoxCurve(omn, 25), (V('E.18') + 5 * V('E.05')) / 6, 1e-6), T.redoxCurve(omn, 25).toFixed(3));
ok('MnO₄⁻: при большем pH потенциал ниже', T.redoxCurve({ ...omn, pH: 2 }, 30) < T.redoxCurve(omn, 30));
console.log(bad ? 'ПРОВАЛОВ: ' + bad : 'всё в порядке'); process.exit(bad ? 1 : 0);
