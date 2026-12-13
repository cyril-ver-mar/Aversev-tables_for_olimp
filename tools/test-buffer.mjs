// Проверка буферных растворов (node tools/test-buffer.mjs)
import fs from 'node:fs';
import { createRequire } from 'node:module';
const rq = createRequire(import.meta.url);
const B = rq('../assets/buffer.js'), T = rq('../assets/titration.js');
B.setRef(JSON.parse(fs.readFileSync(new URL('../data/reference.json', import.meta.url), 'utf8')), T);
let bad = 0;
const ok = (n, c, x = '') => { if (!c) bad++; console.log((c ? 'ok   ' : 'FAIL ') + n + (x !== '' ? ' — ' + x : '')); };

const p = B.pH('AcOH', 0.1, 0.1);
ok('0,1/0,1 CH₃COOH/CH₃COO⁻: pH ≈ 4,76 (по Ka памятки 4,745)', Math.abs(p - 4.76) < 0.02, p.toFixed(3));
ok('то же по Гендерсону–Хассельбаху = pKa', Math.abs(B.hh('AcOH', 0.1, 0.1) - B.pKa('AcOH')) < 1e-12);
const pa = B.pH('AcOH', 0.1, 0.1, 0.01);
ok('+0,01 моль/л HCl → pH ≈ 4,67', Math.abs(pa - 4.67) < 0.015, pa.toFixed(3));
ok('+0,01 моль/л NaOH → pH ≈ 4,83', Math.abs(B.pH('AcOH', 0.1, 0.1, -0.01) - 4.83) < 0.015, B.pH('AcOH', 0.1, 0.1, -0.01).toFixed(3));
ok('та же HCl к воде → pH 2,00', Math.abs(B.pH('AcOH', 0, 0, 0.01) - 2) < 0.01, B.pH('AcOH', 0, 0, 0.01).toFixed(3));
for (const s of B.systems()) {
  const c = B.betaCurve(s.id, 0.1);
  ok('β max у pKa: ' + s.name, c.max && Math.abs(c.max.x - B.pKa(s.id)) <= 0.11, c.max ? c.max.x + ' vs ' + B.pKa(s.id).toFixed(2) : 'нет');
}
const bm = B.betaCurve('AcOH', 0.1).max.y;
ok('βmax ≈ 0,576·C', Math.abs(bm / 0.1 - 0.576) < 0.01, bm.toFixed(4));
ok('фосфат H₂PO₄⁻/HPO₄²⁻ 0,1/0,1: pH ≈ pKa2', Math.abs(B.pH('H3PO4-2', 0.1, 0.1) - B.pKa('H3PO4-2')) < 0.02, B.pH('H3PO4-2', 0.1, 0.1).toFixed(3));
ok('NH₄⁺/NH₃ 0,1/0,1: pH ≈ 9,25', Math.abs(B.pH('NH3', 0.1, 0.1) - 9.25) < 0.02, B.pH('NH3', 0.1, 0.1).toFixed(3));
ok('свой pKa 9: 0,1/0,1 → 9,00', Math.abs(B.pH('AcOH', 0.1, 0.1, 0, 9) - 9) < 1e-3);
const d = B.pH('AcOH', 0.001, 0.0005) - B.hh('AcOH', 0.001, 0.0005);
ok('разбавленный буфер: точный pH отличается от Г–Х', Math.abs(d) > 0.01, d.toFixed(3));
const pr = B.prepare('AcOH', 5, 0.2);
ok('приготовление pH 5, C 0,2: отношение ≈ 1,8, точный pH ≈ 5', Math.abs(pr.ratio - 1.8) < 0.05 && Math.abs(pr.pExact - 5) < 0.01, pr.ratio.toFixed(3) + ' ' + pr.pExact.toFixed(3));
console.log(bad ? 'ПРОВАЛОВ: ' + bad : 'все проверки пройдены');
process.exit(bad ? 1 : 0);
