// Проверка расчёта для 3D-поверхностей комплексообразования (node tools/test-complexes3d.mjs)
import fs from 'node:fs';
import { createRequire } from 'node:module';
const C = createRequire(import.meta.url)('../assets/complexes.js');
const ref = JSON.parse(fs.readFileSync(new URL('../data/reference.json', import.meta.url), 'utf8'));
C.setRef(ref);
let bad = 0;
const ok = (n, c, x = '') => { if (!c) bad++; console.log((c ? 'ok   ' : 'FAIL ') + n + (x !== '' ? ' — ' + x : '')); };
const sys = C.systems(ref).filter(s => !s.partial);
ok('есть системы с полным рядом β', sys.length > 0, sys.length);
let worstBal = 0, worstSum = 0, neg = 0, n = 0;
for (const s of sys) {
  const b = s.beta;
  for (let lm = -6; lm <= 0; lm += 1) for (let ll = -6; ll <= 1; ll += 0.5) {
    const CM = 10 ** lm, CL = 10 ** ll, l = C.solveFreeL(b, CM, CL), a = C.alphas(b, l), nb = C.nbar(b, l);
    worstBal = Math.max(worstBal, Math.abs(l + nb * CM - CL) / CL);
    worstSum = Math.max(worstSum, Math.abs(a.reduce((x, y) => x + y, 0) - 1));
    if (a.some(x => x < -1e-12 || x > 1 + 1e-12) || l < 0 || l > CL * (1 + 1e-12)) neg++;
    n++;
  }
}
ok('баланс масс C(L) = [L] + n̄·C(M) сходится во всех узлах сетки', worstBal < 1e-9, n + ' точек, макс. отн. невязка ' + worstBal.toExponential(1));
ok('Σα = 1', worstSum < 1e-12, worstSum.toExponential(1));
ok('0 ≤ α ≤ 1, 0 ≤ [L] ≤ C(L)', neg === 0, neg);

const cu = sys.find(s => s.id === 'k:Cu-NH3');
if (cu) {
  const b = cu.beta, CM = 0.01;
  // C(L) ≫ C(M): свободный [L] ≈ C(L)
  const l1 = C.solveFreeL(b, 1e-6, 1);
  ok('предел C(L) ≫ C(M): [L] ≈ C(L)', Math.abs(l1 - 1) < 1e-3 * 5, l1.toFixed(6));
  // без лиганда всё — свободный металл
  ok('C(L) → 0: α₀ → 1', C.alphas(b, C.solveFreeL(b, CM, 1e-12))[0] > 0.999999);
  // большой избыток лиганда: преобладает высшая форма
  const a2 = C.alphas(b, C.solveFreeL(b, 1e-4, 10));
  ok('большой избыток L: αn → 1', a2[b.length] > 0.99, a2[b.length].toFixed(4));
  // при C(L) = C(M) связанный лиганд существенен: [L] ≪ C(L)
  const l3 = C.solveFreeL(b, 0.01, 0.01);
  ok('C(L) = C(M) = 0,01: [L] ≪ C(L)', l3 < 0.05 * 0.01, l3.toExponential(2));
  // рост C(M) при постоянной C(L) уменьшает свободный [L]
  ok('[L] убывает с ростом C(M)', C.solveFreeL(b, 0.1, 0.01) < l3);
} else ok('система k:Cu-NH3 найдена', false);
console.log(bad ? 'ПРОВАЛОВ: ' + bad : 'все проверки пройдены');
process.exit(bad ? 1 : 0);
