// Проверка растворимости и осаждения (node tools/test-solubility.mjs)
import fs from 'node:fs';
import { createRequire } from 'node:module';
const S = createRequire(import.meta.url)('../assets/solubility.js');
const ref = JSON.parse(fs.readFileSync(new URL('../data/reference.json', import.meta.url), 'utf8'));
S.setRef(ref);
const V = k => ref.values[k].value;
let bad = 0;
const ok = (n, c, x = '') => { if (!c) bad++; console.log((c ? 'ok   ' : 'FAIL ') + n + (x !== '' ? ' — ' + x : '')); };
const near = (a, b, t) => Math.abs(a - b) <= t * Math.abs(b);
const e = x => Number(x).toExponential(3);

ok('27 солей доступны (добавлен ZnS)', S.salts().length === 27, S.salts().length);
let w = S.solubilityWater('CaF2');
const caf = Math.cbrt(V('Ksp.CaF2') / 4);
ok('CaF2 в воде: S = (Ksp/4)^(1/3) ≈ 2,04·10⁻⁴', near(w.S, caf, 0.02), e(w.S) + ' vs ' + e(caf));
w = S.solubilityWater('Mg(OH)2');
const mg = Math.cbrt(V('Ksp.Mg(OH)2') / 4);
ok('Mg(OH)2 в воде: S = (Ksp/4)^(1/3) ≈ 1,11·10⁻⁴', near(w.S, mg, 1e-6), e(w));
ok('CaF2: в кислоте растворимость выше', S.solubilityPH('CaF2', 1).S > S.solubilityPH('CaF2', 7).S * 5, e(S.solubilityPH('CaF2', 1).S));
ok('CaCO3: в кислоте растворимость выше', S.solubilityPH('CaCO3', 4).S > S.solubilityPH('CaCO3', 8).S * 10);
const al = S.curveA('Al(OH)3').min;
ok('Al(OH)3: минимум около pH 6', Math.abs(al.pH - 6) < 0.6, al.pH.toFixed(2));
ok('Al(OH)3: в щелочи растворяется снова', S.solubilityPH('Al(OH)3', 13).S > al.S * 100);
for (const id of ['Zn(OH)2', 'Pb(OH)2', 'Cr(OH)3']) { const m = S.curveA(id).min; ok(id + ': минимум внутри 0–14', m.pH > 0.5 && m.pH < 13.5, m.pH.toFixed(2)); }
ok('Mg(OH)2: S падает с pH', S.solubilityPH('Mg(OH)2', 12).S < S.solubilityPH('Mg(OH)2', 9).S);

const b = C => S.solubilityLigand('AgCl-Cl', C).S;
ok('AgCl без избытка: S = √Ksp', near(b(0), Math.sqrt(V('Ksp.AgCl')), 1e-4), e(b(0)));
ok('AgCl: общий ион уменьшает S', b(1e-3) < b(0) / 10, e(b(1e-3)));
ok('AgCl: комплексообразование в избытке Cl⁻ увеличивает S', b(1) > b(0.01) * 10, e(b(1)));
ok('AgCl в NH3: S растёт с C', S.solubilityLigand('AgCl-NH3', 1).S > S.solubilityLigand('AgCl-NH3', 0.01).S * 5);
ok('AgBr в S2O3: S растёт с C', S.solubilityLigand('AgBr-S2O3', 0.1).S > S.solubilityLigand('AgBr-S2O3', 1e-3).S * 5);

const fr = S.fracHalides([{ name: 'Cl', C: 0.01, ksp: 'Ksp.AgCl' }, { name: 'Br', C: 0.01, ksp: 'Ksp.AgBr' }]);
ok('Br⁻ осаждается раньше Cl⁻', fr[0].name === 'Br', fr.map(r => r.name).join('→'));
ok('Br⁻: [Ag⁺] начала = Ksp/C = 4,4·10⁻¹¹', near(fr[0].start, V('Ksp.AgBr') / 0.01, 1e-9));
ok('Br⁻ осталось 0,282 % к началу осаждения Cl⁻ (не разделяются)', near(fr[0].leftAtNext, 0.282, 0.01) && !fr[0].separated, fr[0].leftAtNext.toFixed(3));
const fe = S.hydroxideStart('Ksp.Fe(OH)3', 3, 0.01), ni = S.hydroxideStart('Ksp.Ni(OH)2', 2, 0.01);
ok('Fe(OH)3 начинает осаждаться раньше Ni(OH)2', fe < ni - 3, fe.toFixed(2) + ' / ' + ni.toFixed(2));
const cu = S.sulfideStart('Ksp.CuS', 0.01, 0.1), mn = S.sulfideStart('Ksp.MnS', 0.01, 0.1);
ok('CuS осаждается при меньшем pH, чем MnS', cu < mn, cu.toFixed(2) + ' / ' + mn.toFixed(2));
for (const k of ['sol.Al.Ks4', 'sol.Cr.Ks4', 'sol.Pb.Ks3', 'sol.sep.crit']) ok(k + ' verified:false', ref.values[k] && ref.values[k].verified === false);
for (const id of ['Al(OH)3', 'Zn(OH)2', 'Pb(OH)2', 'Cr(OH)3', 'Cu(OH)2', 'Mg(OH)2']) {
  const ww = S.solubilityWater(id), cc = S.curveA(id);
  const onCurve = S.solubilityPH(id, ww.pH).S;
  const notBelow = ww.S >= cc.min.S * (1 - 1e-6);
  ok(id + ': S в чистой воде лежит на кривой lg S(pH) и не ниже минимума', Math.abs(ww.S / onCurve - 1) < 1e-9 && notBelow, ww.S.toExponential(3) + ' при pH ' + ww.pH.toFixed(2));
}
const alw = S.solubilityWater('Al(OH)3');
ok('Al(OH)3: S в воде больше упрощённого (Ksp/27)^(1/4) из-за Al(OH)4−', alw.S > 1.5 * Math.pow(V('Ksp.Al(OH)3') / 27, 0.25), alw.S.toExponential(3));
console.log(bad ? 'Ошибок: ' + bad : 'Все проверки пройдены');
process.exit(bad ? 1 : 0);
