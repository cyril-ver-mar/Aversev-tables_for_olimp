// Проверка карты нуклидов (node tools/test-nuclides.mjs)
import fs from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const nc = require('../assets/nuclides.js');
nc.setData(JSON.parse(fs.readFileSync(new URL('../data/nuclides.json', import.meta.url), 'utf8')));
let bad = 0;
const ok = (n, c, x = '') => { if (!c) bad++; console.log((c ? 'ok   ' : 'FAIL ') + n + (x ? ' — ' + x : '')); };
const byA = (sym, A) => nc.list().find(o => o.sym === sym && o.a === A);
const chainOf = (sym, A) => { const o = byA(sym, A); return nc.chain(o.z, o.n); };
const names = (ch) => ch.map(c => c.o.a + c.o.sym).join(' → ');
ok('нуклидов ≥ 1000', nc.list().length >= 1000, String(nc.list().length));
let ch = chainOf('U', 238);
let na = ch.filter(c => c.mode === 'A').length, nb = ch.filter(c => c.mode === 'B-').length;
ok('U-238 → Pb-206', ch[ch.length - 1].o.a === 206 && ch[ch.length - 1].o.sym === 'Pb' && ch[ch.length - 1].o.stable, names(ch));
ok('U-238: 8 α + 6 β⁻', na === 8 && nb === 6, na + ' α, ' + nb + ' β⁻');
ch = chainOf('Th', 232); ok('Th-232 → Pb-208', ch[ch.length - 1].o.a === 208 && ch[ch.length - 1].o.sym === 'Pb', names(ch));
ch = chainOf('U', 235); ok('U-235 → Pb-207', ch[ch.length - 1].o.a === 207 && ch[ch.length - 1].o.sym === 'Pb', names(ch));
ch = chainOf('Np', 237); ok('Np-237 → Bi-209 (или Tl-205)', ['209Bi', '205Tl'].includes(ch[ch.length - 1].o.a + ch[ch.length - 1].o.sym), names(ch));
ch = chainOf('C', 14); ok('C-14 → N-14 (β⁻)', ch.length === 2 && ch[0].mode === 'B-' && ch[1].o.sym === 'N' && ch[1].o.stable, names(ch));
const c14 = byA('C', 14), yr = c14.sec / nc.YEAR; ok('C-14: t½ ≈ 5730 лет', Math.abs(yr - 5730) / 5730 < 0.02, yr.toFixed(0) + ' лет (в LiveChart 5700)');
ch = chainOf('Sr', 90); ok('Sr-90 → Y-90 → Zr-90', names(ch) === '90Sr → 90Y → 90Zr', names(ch));
// Бейтман: сумма N = 1 для стабильного конца? для цепочки без распада последнего сумма сохраняется только если последний стабилен: проверим сохранение при lambda последнего = 0
const lam = [0.1, 0.05, 0]; let N = nc.bateman(lam, 12); ok('Бейтман: сумма чисел ядер = 1', Math.abs(N.reduce((a, b) => a + b, 0) - 1) < 1e-9, N.map(v => v.toFixed(4)).join(', '));
N = nc.bateman([0.1], 0); ok('Бейтман: t = 0 → N₁ = 1', Math.abs(N[0] - 1) < 1e-12);
// категории
ok('U-238 — α', nc.category(byA('U', 238)) === 'alpha');
ok('C-14 — β⁻', nc.category(c14) === 'bm');
ok('Pb-206 — стабильный', nc.category(byA('Pb', 206)) === 'stable');
// T-26: повторное нажатие снимает выбор; ветви, сходящиеся в ряд
{
  const u8 = byA('U', 238), th = byA('Th', 234), pu = byA('Pu', 242);
  ok('второе нажатие на выбранный нуклид снимает выбор (nextSel → null)', nc.nextSel(u8, u8) === null);
  ok('нажатие на другой нуклид меняет выбор', nc.nextSel(u8, th) === th);
  ok('нажатие без выбора выбирает нуклид', nc.nextSel(null, u8) === u8);
  const ch = chainOf('U', 238), f = nc.feeders(ch), key = (o) => o.z + '_' + o.n;
  ok('ветви U-238: члены ряда помечены chain', ch.every(c => f.set[key(c.o)] === 'chain'));
  ok('ветви U-238: Pu-242 (α → U-238) питает ряд', f.set[key(pu)] === 'feed');
  ok('ветви U-238: питающих нуклидов > 50', f.count > 50, String(f.count));
  ok('ветви: каждая стрелка — реальный распад a → b', f.edges.every(e => { const d = nc.daughter(e.a, e.mode); return d && d.z === e.b.z && d.n === e.b.n; }));
  ok('ветви: каждый питающий нуклид имеет стрелку в ряд или в другой питающий', Object.keys(f.set).filter(k => f.set[k] === 'feed').every(k => f.edges.some(e => key(e.a) === k && f.set[key(e.b)])));
  const f90 = nc.feeders(chainOf('Sr', 90));
  ok('ветви Sr-90: Rb-90 (β⁻ → Sr-90) питает ряд', f90.set[key(byA('Rb', 90))] === 'feed');
  ok('ветви Sr-90: Zr-90 (конец ряда) не питающий', f90.set[key(byA('Zr', 90))] === 'chain');
  const fc = nc.feeders(chainOf('C', 14));
  ok('ветви C-14: B-14 (β⁻ → C-14) питает ряд', fc.set[key(byA('B', 14))] === 'feed');
  ok('основной ряд U-238 не изменился: 15 членов', ch.length === 15, String(ch.length));
}
console.log(bad ? 'ПРОВАЛОВ: ' + bad : 'всё в порядке'); process.exit(bad ? 1 : 0);
