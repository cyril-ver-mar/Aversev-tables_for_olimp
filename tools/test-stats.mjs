#!/usr/bin/env node
// Проверка ядра тренажёра статистики (без браузера): node tools/test-stats.mjs
import { createRequire } from 'module';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const S = createRequire(import.meta.url)(path.join(root, 'assets/stats.js'));
S.setRef(JSON.parse(fs.readFileSync(path.join(root, 'data/reference.json'), 'utf8')));
let bad = 0;
const eq = (name, got, want, tol = 1e-9) => { const ok = Math.abs(got - want) <= tol; if (!ok) bad++; console.log((ok ? 'ok   ' : 'FAIL ') + name + ': ' + got + (ok ? '' : ' (ждали ' + want + ')')); };
eq('mean', S.mean([1, 2, 3, 4]), 2.5);
eq('sd (n-1)', S.sd([2, 4, 4, 4, 5, 5, 7, 9]), Math.sqrt(32 / 7));
const r = S.regress([1, 2, 3, 4, 5], [2.2, 4.1, 6.2, 7.9, 10.1]);
eq('slope', r.a, 1.96, 1e-9); eq('intercept', r.b, 0.22, 1e-9); eq('R2', r.r2, 19.6 * 19.6 / (10 * 38.46), 1e-9);
eq('t95 f=4', S.tCrit(95, 4).v, 2.776); eq('t99 f=9', S.tCrit(99, 9).v, 3.25); eq('t95 f=35 → f=30', S.tCrit(95, 35).v, 2.042); eq('t95 f=500 → ∞', S.tCrit(95, 500).v, 1.96);
const q = S.qtest([10.1, 10.2, 10.15, 10.18, 10.9], 95);
eq('Q', q.q, 0.7 / 0.8, 1e-9); if (!q.reject) { bad++; console.log('FAIL Q-тест должен отклонять 10.9'); }
eq('calc 2+3*4^2', S.calcEval('2+3*4^2', {}), 50); eq('calc -2^2', S.calcEval('-2^2', {}), -4); eq('calc 1,5+0,5', S.calcEval('1,5+0,5', {}), 2);
eq('calc mean(;)', S.calcEval('mean(1; 2; 6)', { mean: (...a) => a.reduce((x, y) => x + y) / a.length }), 3);
for (const bt of ['2+', '(1', '1 1', 'foo(1)']) { try { S.calcEval(bt, {}); bad++; console.log('FAIL нет ошибки для «' + bt + '»'); } catch (e) { console.log('ok   ошибка для «' + bt + '»: ' + e.message); } }
// 300 случайных наборов: решение согласовано, Q-тест однозначен
let out = 0;
for (let seed = 1; seed <= 300; seed++) {
  const t = S.genReplicates(seed), s = S.solveReplicates(t);
  if (!(s.sd > 0) || !(s.delta > 0) || t.n < 5 || t.n > 8) { bad++; console.log('FAIL набор', seed); }
  if (s.reject) out++;
  const c = S.genCalib(seed), g = S.solveCalib(c);
  if (!(g.r2 > 0.99) || !(g.cx > 0)) { bad++; console.log('FAIL калибровка', seed, g.r2, g.cx); }
}
console.log('наборов с выбросом: ' + out + ' из 300');
console.log(bad ? 'ОШИБОК: ' + bad : 'всё в порядке'); process.exit(bad ? 1 : 0);
