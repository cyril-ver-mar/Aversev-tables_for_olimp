// Проверка тренажёров T-20: buffer, galvanic, equilibrium, ellingham (node tools/test-trainers.mjs)
import fs from 'node:fs';
import { createRequire } from 'node:module';
const rq = createRequire(import.meta.url);
const TR = rq('../assets/trainer.js'), K = rq('../assets/trainer-tasks.js');
const ref = JSON.parse(fs.readFileSync(new URL('../data/reference.json', import.meta.url), 'utf8'));
const B = rq('../assets/buffer.js'); B.setRef(ref, rq('../assets/titration.js'));
const G = rq('../assets/galvanic.js'); G.setRef(ref);
const Q = rq('../assets/equilibrium.js'); Q.setRef(ref);
const E = rq('../assets/ellingham.js'); E.setRef(ref);
let bad = 0;
const ok = (n, c, x = '') => { if (!c) bad++; console.log((c ? 'ok   ' : 'FAIL ') + n + (x !== '' ? ' — ' + x : '')); };
const N = 300;
const pages = {
  buffer: { gen: (r) => K.buffer(B, r), verify: (t) => Math.abs(t.fields[0].answer - B.pH(t.data.id, t.data.Ca, t.data.Cs, t.data.add)) < 1e-12 && t.fields[0].answer > 0 && t.fields[0].answer < 14 },
  galvanic: { gen: (r) => K.galvanic(G, r), verify: (t) => isFinite(t.fields[0].answer) && (t.kind !== 'galvanic-emf' || (t.fields[0].answer > 0 && t.fields[0].answer < 5)) && (t.kind !== 'galvanic-dg' || t.fields[0].answer < 0) },
  equilibrium: { gen: (r) => K.equilibrium(Q, r), verify: (t) => t.choices ? t.choices.answer === (Math.abs(Math.log10(t.data.Q) - Math.log10(t.data.K)) < 0.02 ? 2 : t.data.Q < t.data.K ? 0 : 1) : t.fields[0].answer > 0 && Math.abs(t.fields[0].answer / Q.K(Q.preset(t.data.id), t.data.T) - 1) < 1e-9 },
  ellingham: { gen: (r) => K.ellingham(E, r), verify: (t) => { const T = t.fields[0].answer; return Math.abs(E.dG(t.data.red, T) - E.dG(t.data.ox, T)) < 0.05 && E.dG(t.data.red, T + 5) < E.dG(t.data.ox, T + 5) && E.dG(t.data.red, T - 5) > E.dG(t.data.ox, T - 5); } }
};
for (const [pg, P] of Object.entries(pages)) {
  const rng = TR.helpers(TR.mulberry32(20261213));
  const kinds = {}; let solv = 0, exact = 0, wrong = 0, ver = 0;
  for (let i = 0; i < N; i++) {
    const t = P.gen(rng); kinds[t.kind] = (kinds[t.kind] || 0) + 1;
    if (TR.solvable(t)) solv++;
    if (P.verify(t)) ver++;
    if (t.choices) {
      if (TR.checkTask(t, t.choices.answer)) exact++;
      if (!TR.checkTask(t, (t.choices.answer + 1) % t.choices.options.length)) wrong++;
    } else {
      const f = t.fields[0], tol = f.tol != null ? f.tol : (f.rel || 0) * Math.abs(f.answer) + (f.abs || 0);
      // точный ответ, введённый с запятой и с округлением
      const typed = Math.abs(f.answer) < 1e-3 || Math.abs(f.answer) >= 1e4 ? f.answer.toExponential(4).replace('.', ',') : f.answer.toFixed(Math.min(f.digits + 1, 6)).replace('.', ',');
      if (TR.checkTask(t, [typed]) && TR.checkTask(t, [f.answer])) exact++;
      const far = Math.abs(f.answer) > 1e-3 && Math.abs(f.answer) < 1e4 ? f.answer + 5 * tol + 0.5 : f.answer * 3 + 1e-3;
      if (!TR.checkTask(t, [String(far).replace('.', ',')]) && !TR.checkTask(t, [''])) wrong++;
    }
  }
  ok(pg + ': ' + N + ' задач решаемы', solv === N, solv + '/' + N + '; виды: ' + JSON.stringify(kinds));
  ok(pg + ': ответ совпадает с моделью страницы', ver === N, ver + '/' + N);
  ok(pg + ': проверка принимает точный ответ', exact === N, exact + '/' + N);
  ok(pg + ': проверка отклоняет неверный и пустой ответ', wrong === N, wrong + '/' + N);
}
ok('разбор ввода: «1,2·10⁻³» = 0,0012', Math.abs(TR.parseNum('1,2·10⁻³') - 0.0012) < 1e-15);
ok('разбор ввода: «−0,5» = -0.5', TR.parseNum('−0,5') === -0.5);
for (const pg of Object.keys(pages)) {
  const h = fs.readFileSync(new URL('../' + pg + '.html', import.meta.url), 'utf8');
  ok(pg + '.html подключает trainer.js и trainer-tasks.js', h.includes('assets/trainer.js') && h.includes('assets/trainer-tasks.js'));
}
console.log(bad ? 'ПРОВАЛЕНО: ' + bad : 'все проверки пройдены');
process.exit(bad ? 1 : 0);
