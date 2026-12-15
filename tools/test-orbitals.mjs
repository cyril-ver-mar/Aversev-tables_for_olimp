#!/usr/bin/env node
// Проверка математики просмотрщика орбиталей: node tools/test-orbitals.mjs
import { createRequire } from 'module';
import path from 'path';
import { fileURLToPath } from 'url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const M = createRequire(import.meta.url)(path.join(root, 'assets/orb/math.js'));
let bad = 0;
const eq = (n, got, want, tol = 1e-6) => { const ok = Math.abs(got - want) <= tol; if (!ok) bad++; console.log((ok ? 'ok   ' : 'FAIL ') + n + ': ' + got + (ok ? '' : ' (ждали ' + want + ')')); };
// нормировка радиальных функций и число узлов
for (const [n, l] of [[1, 0], [2, 1], [3, 2], [4, 3], [5, 4], [7, 0], [7, 4], [7, 6]]) {
  const i = M.radialInfo(n, l);
  eq('∫R²r²dr (' + n + ',' + l + ')', i.norm, 1, 2e-3);
  eq('радиальных узлов (' + n + ',' + l + ')', i.nodes.length, n - l - 1, 0);
  eq('<r> (' + n + ',' + l + ')', (() => { let s = 0, h = i.r[1]; for (let k = 0; k < i.r.length; k++) s += i.r[k] * i.P[k] * h; return s; })(), i.mean, 0.01 * i.mean);
}
eq('r90(1s) ≈ 2.67 a0', M.radialInfo(1, 0).r90, 2.67, 0.03);
// ортонормированность вещественных гармоник (интегрирование по сфере)
function inner(l, k1, k2) { let s = 0; const nt = 200, np = 400; for (let i = 0; i < nt; i++) { const th = Math.PI * (i + 0.5) / nt, ct = Math.cos(th), st = Math.sin(th); for (let j = 0; j < np; j++) { const ph = 2 * Math.PI * (j + 0.5) / np; s += M.Ylm(l, k1, ct, ph) * M.Ylm(l, k2, ct, ph) * st; } } return s * (Math.PI / nt) * (2 * Math.PI / np); }
for (let l = 0; l <= 4; l++) { eq('Y norm l=' + l + ' k=' + 2 * l, inner(l, 2 * l, 2 * l), 1, 1e-3); if (l > 0) eq('Y orth l=' + l, inner(l, 0, 2 * l), 0, 1e-3); }
eq('pz знак', M.Ylm(1, 0, 1, 0) > 0 ? 1 : 0, 1, 0); eq('px знак', M.Ylm(1, 1, 0, 0) > 0 ? 1 : 0, 1, 0);
// гибриды: ортонормированность sp3d2
const S = Math.sqrt, a = M.ang;
const oct = [[0, 0, 1], [0, 0, -1], [1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0]].map(([x, y, z]) => (u, v, w) => {
  const p = x * a.px(u, v, w) + y * a.py(u, v, w) + z * a.pz(u, v, w);
  const d = z ? 1 / S(3) * a.dz2(u, v, w) : (-1 / (2 * S(3)) * a.dz2(u, v, w) + (x ? 0.5 : -0.5) * a.dx2y2(u, v, w));
  const sgn = (x + y + z); return 1 / S(6) * a.s() + (1 / S(2)) * p + d;
});
function ip(f, g) { let s = 0; const nt = 120, np = 240; for (let i = 0; i < nt; i++) { const th = Math.PI * (i + 0.5) / nt, ct = Math.cos(th), st = Math.sin(th); for (let j = 0; j < np; j++) { const ph = 2 * Math.PI * (j + 0.5) / np, x = st * Math.cos(ph), y = st * Math.sin(ph); s += f(x, y, ct) * g(x, y, ct) * st; } } return s * (Math.PI / nt) * (2 * Math.PI / np); }
eq('sp3d2: <h1|h1>', ip(oct[0], oct[0]), 1, 2e-3); eq('sp3d2: <h1|h3> (90°)', ip(oct[0], oct[2]), 0, 2e-3); eq('sp3d2: <h1|h2> (180°)', ip(oct[0], oct[1]), 0, 2e-3); eq('sp3d2: <h3|h5>', ip(oct[2], oct[4]), 0, 2e-3);
// Хюккель: бензол, бутадиен
const ring = (n) => Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (Math.abs(i - j) === 1 || Math.abs(i - j) === n - 1) ? 1 : 0));
let h = M.huckel(ring(6)); eq('бензол x1', h.vals[0], 2, 1e-9); eq('бензол x2', h.vals[1], 1, 1e-9); eq('бензол x3', h.vals[2], 1, 1e-9); eq('бензол x6', h.vals[5], -2, 1e-9);
const chain = (n) => Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => Math.abs(i - j) === 1 ? 1 : 0));
h = M.huckel(chain(4)); eq('бутадиен x1', h.vals[0], 1.618034, 1e-5); eq('бутадиен x2', h.vals[1], 0.618034, 1e-5);
h = M.huckel(chain(3)); eq('аллил x1', h.vals[0], Math.SQRT2, 1e-9); eq('аллил x2', h.vals[1], 0, 1e-9);
// марш тетраэдров: сфера
{ const n = 33, pos = new Float32Array(3 * n * n * n), val = new Float32Array(n * n * n); let id = 0; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) for (let k = 0; k < n; k++, id++) { const x = (i - 16) / 8, y = (j - 16) / 8, z = (k - 16) / 8; pos.set([x, y, z], 3 * id); val[id] = -(x * x + y * y + z * z); }
  const m = M.marchLattice(n, n, n, pos, val, -1.5 * 1.5); let area = 0, vol = 0; const P = m.positions, I = m.indices;
  for (let t = 0; t < I.length; t += 3) { const A = [0, 1, 2].map(q => P.slice(3 * I[t + q], 3 * I[t + q] + 3)); const u = A[1].map((v, q) => v - A[0][q]), w = A[2].map((v, q) => v - A[0][q]); const c = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; area += Math.hypot(...c) / 2; vol += (A[0][0] * c[0] + A[0][1] * c[1] + A[0][2] * c[2]) / 6; }
  eq('сфера R=1.5: площадь', area, 4 * Math.PI * 2.25, 0.4); eq('сфера: объём > 0 (нормали наружу)', vol, 4 / 3 * Math.PI * 3.375, 0.6); }
// 7g и 7s: время и размер сетки
for (const [n, l, k] of [[1, 0, 0], [3, 2, 4], [7, 0, 0], [7, 4, 8], [7, 3, 5]]) { const t0 = Date.now(), o = M.atomicOrbital(n, l, k), dt = Date.now() - t0; console.log('время ' + n + ',' + l + ',k=' + k + ': ' + dt + ' мс, треугольников ' + (o.pos.indices.length + o.neg.indices.length) / 3 + ', Rmax ' + o.Rmax.toFixed(1) + ' a0, уровень ' + o.level.toExponential(2)); if (dt > 2500) bad++; if (!o.pos.indices.length && !o.neg.indices.length) { bad++; console.log('FAIL пустая поверхность'); } }
// заполнение d
const oh = [{ E: -0.4, set: 0 }, { E: -0.4, set: 0 }, { E: -0.4, set: 0 }, { E: 0.6, set: 1 }, { E: 0.6, set: 1 }];
const cnt = (o) => o.reduce((s, x) => s + x.up + x.dn, 0), unp = (o) => o.reduce((s, x) => s + (x.up !== x.dn ? 1 : 0), 0);
eq('d6 высокоспиновый: неспаренных', unp(M.fillD(oh, 6, true)), 4, 0); eq('d6 низкоспиновый: неспаренных', unp(M.fillD(oh, 6, false)), 0, 0); eq('d4 низкоспиновый', unp(M.fillD(oh, 4, false)), 2, 0); eq('d10', cnt(M.fillD(oh, 10, true)), 10, 0);
// данные: барицентр d-уровней и согласованность с памяткой
{
  const fs2 = await import('fs'); const ref = JSON.parse(fs2.readFileSync(new URL('../data/reference.json', import.meta.url), 'utf8')).values, v = k => ref[k].value;
  eq('Δt/Δo = 4/9', v('cf.Dt_over_Do'), 4 / 9, 1e-9);
  eq('барицентр октаэдра', 2 * v('cf.oh.eg') + 3 * v('cf.oh.t2g'), 0, 1e-9);
  eq('барицентр тетраэдра', 2 * v('cf.td.e') + 3 * v('cf.td.t2'), 0, 1e-9);
  eq('барицентр квадрата', v('cf.sq.dz2') + 2 * v('cf.sq.dxzyz') + v('cf.sq.dxy') + v('cf.sq.dxy') + v('cf.sq.dsq'), 0, 1e-9);
  eq('Δsq = 1,3 (памятка)', v('cf.sq.dsq'), 1.3, 1e-9);
  console.log('ok   данные cf.* согласованы');
}

// ---- диаграммы уровней: ниже по энергии — ниже на экране, заполнение снизу вверх ----
{
  const fs3 = await import('fs');
  const src = fs3.readFileSync(new URL('../assets/orb/sections.js', import.meta.url), 'utf8');
  const ref = JSON.parse(fs3.readFileSync(new URL('../data/reference.json', import.meta.url), 'utf8')).values, v = k => ref[k].value;
  const ok = (n, c, x = '') => { if (!c) bad++; console.log((c ? 'ok   ' : 'FAIL ') + n + (x !== '' ? ' — ' + x : '')); };
  // экранная координата: y растёт вниз
  ok('Хюккель: π-МО рисуются через M.huckelY', src.includes('M.huckelY(x, mx, H, pad)'));
  ok('МО: формула Y — большая энергия выше (H − pad − …)', /var Y = function \(E\) \{ return H - pad - \(H - 2 \* pad\)/.test(src));
  ok('d-поле: формула Y — большая энергия выше', /Y = function \(E\) \{ return H - pad - \(H - 2 \* pad\) \* \(E - lo\)/.test(src));
  const yx = x => M.huckelY(x, 2.2, 300, 26);
  ok('Хюккель: x = +2 (ниже по энергии) ниже на экране, чем x = −2', yx(2) > yx(0) && yx(0) > yx(-2), [yx(2), yx(0), yx(-2)].map(y => y.toFixed(1)).join(' > '));
  ok('levelY: меньшая энергия ниже на экране', M.levelY(-5, -10, 0, 300, 20) > M.levelY(-1, -10, 0, 300, 20));
  const beta = v('huckel.beta_eV'), alpha = v('huckel.alpha_eV');
  ok('β < 0', beta < 0, String(beta));
  const ring = (n) => Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (Math.abs(i - j) === 1 || Math.abs(i - j) === n - 1) ? 1 : 0));
  const chainA = (n) => Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => Math.abs(i - j) === 1 ? 1 : 0));
  // заполнение как на странице: уровни по убыванию x (по возрастанию энергии), Хунд внутри группы
  const fill = (xs, ne) => { const groups = []; xs.forEach((x, i) => { if (groups.length && Math.abs(x - xs[groups[groups.length - 1][0]]) < 1e-6) groups[groups.length - 1].push(i); else groups.push([i]); });
    const occ = xs.map(() => 0); let left = ne; groups.forEach(g => { for (const i of g) if (left > 0) { occ[i]++; left--; } for (const i of g) if (left > 0) { occ[i]++; left--; } }); return occ; };
  for (const [nm, adj, ne] of [['этилен', chainA(2), 2], ['аллил', chainA(3), 3], ['бутадиен', chainA(4), 4], ['бензол', ring(6), 6]]) {
    const xs = M.huckel(adj).vals, occ = fill(xs, ne);
    const Es = xs.map(x => alpha + x * beta);
    let ordered = true; for (let i = 1; i < xs.length; i++) if (!(Es[i] >= Es[i - 1] - 1e-9 && yx(xs[i]) <= yx(xs[i - 1]) + 1e-9)) ordered = false;
    // занятые — самые нижние на экране: каждый занятый уровень не выше любого свободного
    let aufbau = true; xs.forEach((x, i) => xs.forEach((x2, j) => { if (occ[i] > 0 && occ[j] === 0 && yx(x) < yx(x2) - 1e-9) aufbau = false; }));
    ok(nm + ': энергия растёт снизу вверх на экране', ordered);
    ok(nm + ': ' + ne + ' π-электронов на нижних уровнях', aufbau && occ.reduce((a, b) => a + b, 0) === ne, occ.join(''));
    if (nm === 'бензол') ok('бензол: 6 π e в 3 нижних орбиталях, верхние 3 пусты', occ[0] === 2 && occ[1] === 2 && occ[2] === 2 && occ[3] === 0 && occ[4] === 0 && occ[5] === 0 && yx(xs[2]) > yx(xs[3]), occ.join(''));
    if (nm === 'бутадиен') ok('бутадиен: ψ1 и ψ2 заняты', occ[0] === 2 && occ[1] === 2 && occ[2] === 0 && occ[3] === 0, occ.join(''));
  }
  // МО: уровни по возрастанию энергии, заполнение снизу
  const moFill = (lv, ne) => { lv = lv.slice().sort((a, b) => a.E - b.E); let left = ne; lv.forEach(l => { l.ne = Math.min(2 * l.deg, left); left -= l.ne; }); return lv; };
  for (const set of ['nomix', 'mix']) {
    const E = k => v('mo.lev.' + set + '.' + k);
    const lv = moFill([{ id: 'σ2s', E: E('sigma2s'), deg: 1, t: 'b' }, { id: 'σ*2s', E: E('sigma2sstar'), deg: 1, t: 'a' }, { id: 'π2p', E: E('pi2p'), deg: 2, t: 'b' }, { id: 'σ2p', E: E('sigma2p'), deg: 1, t: 'b' }, { id: 'π*2p', E: E('pi2pstar'), deg: 2, t: 'a' }, { id: 'σ*2p', E: E('sigma2pstar'), deg: 1, t: 'a' }], 12);
    const g = id => lv.find(l => l.id === id);
    ok('O₂ (' + set + '): связывающие ниже разрыхляющих', g('σ2s').E < v('mo.lev.ao.2s') && g('σ*2s').E > v('mo.lev.ao.2s') && Math.min(g('π2p').E, g('σ2p').E) < v('mo.lev.ao.2p') && g('π*2p').E > v('mo.lev.ao.2p') && g('σ*2p').E > g('π*2p').E);
    ok('O₂ (' + set + '): π* занята двумя электронами по одному (2 неспаренных), σ*2p пуста', g('π*2p').ne === 2 && g('σ*2p').ne === 0 && g('π2p').ne === 4, lv.map(l => l.id + ':' + l.ne).join(' '));
  }
  ok('N₂ (mix): π2p ниже σ2p', v('mo.lev.mix.pi2p') < v('mo.lev.mix.sigma2p'));
  ok('O₂/F₂ (nomix): σ2p ниже π2p', v('mo.lev.nomix.sigma2p') < v('mo.lev.nomix.pi2p'));
  for (const [m, n] of [['HF', 8], ['CO', 10]]) {
    const ids = Object.keys(ref).filter(k => k.startsWith('mo.' + m + '.E.')).map(k => ({ id: k.slice(('mo.' + m + '.E.').length), E: v(k), deg: /pi/.test(k) ? 2 : 1 }));
    const lv = moFill(ids, n);
    ok(m + ': уровни по возрастанию энергии, ВЗМО занята, следующий пуст', lv.every((l, i) => i === 0 || l.E >= lv[i - 1].E) && lv.reduce((s, l) => s + l.ne, 0) === n, lv.map(l => l.id + ':' + l.ne).join(' '));
  }
  // d: октаэдр
  const oh = [{ E: -0.4, set: 0 }, { E: -0.4, set: 0 }, { E: -0.4, set: 0 }, { E: 0.6, set: 1 }, { E: 0.6, set: 1 }];
  const low = M.fillD(oh, 6, false), high = M.fillD(oh, 6, true);
  const cnt = (o, a, b) => o.slice(a, b).reduce((s, x) => s + x.up + x.dn, 0);
  ok('d⁶ низкоспиновый октаэдр: t2g⁶ eg⁰', cnt(low, 0, 3) === 6 && cnt(low, 3, 5) === 0);
  ok('d⁶ высокоспиновый октаэдр: t2g⁴ eg²', cnt(high, 0, 3) === 4 && cnt(high, 3, 5) === 2);
  ok('d-поле: t2g (−0,4) ниже eg (+0,6) на экране', M.levelY(-0.4, -0.75, 1.7, 310, 22) > M.levelY(0.6, -0.75, 1.7, 310, 22));
  const td = [{ E: -0.6 * 4 / 9, set: 0 }, { E: -0.6 * 4 / 9, set: 0 }, { E: 0.4 * 4 / 9, set: 1 }, { E: 0.4 * 4 / 9, set: 1 }, { E: 0.4 * 4 / 9, set: 1 }];
  const t2 = M.fillD(td, 4, true); ok('d⁴ тетраэдр: e² t₂² (в.с.)', cnt(t2, 0, 2) === 2 && cnt(t2, 2, 5) === 2);
}
// T-25: изоповерхность гибридных орбиталей — большая доля вдоль оси, малая — напротив, знаки противоположны
{
  const S3 = Math.sqrt(3), t = [[0.5, 's'], [0.5 / S3 * S3 * 1, 'px'], [0.5, 'py'], [0.5, 'pz']]; // sp3, ось (1,1,1)
  const iso = M.hybridIso(t, { n: 2, frac: 0.35 });
  eq('sp3: есть большая (+) и малая (−) доли', (iso.pos.indices.length > 0 ? 1 : 0) + (iso.neg.indices.length > 0 ? 1 : 0), 2, 0);
  const cen = (g) => { const P = g.positions; let x = 0, y = 0, z = 0, n = P.length / 3; for (let i = 0; i < P.length; i += 3) { x += P[i]; y += P[i + 1]; z += P[i + 2]; } return [x / n, y / n, z / n]; };
  const cp = cen(iso.pos), cn = cen(iso.neg), nrm = (v) => Math.hypot(...v), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  eq('sp3: центр большой доли на оси (1,1,1)', dot(cp, [1, 1, 1]) / (nrm(cp) * S3), 1, 0.02);
  eq('sp3: малая доля напротив (cos = −1)', dot(cn, [1, 1, 1]) / (nrm(cn) * S3), -1, 0.02);
  eq('sp3: малая доля меньше большой', iso.neg.indices.length < iso.pos.indices.length ? 1 : 0, 1, 0);
  // радиальные функции: 2s меняет знак при ρ = 2, 2p — нет
  { const f2s = M.hybridField([[1, 's']], 2), f2p = M.hybridField([[1, 'pz']], 2);
    eq('2s: смена знака за узлом ρ = 2', f2s(0, 0, 1) * f2s(0, 0, 4) < 0 ? 1 : 0, 1, 0);
    eq('2p: без радиального узла', f2p(0, 0, 1) * f2p(0, 0, 4) > 0 ? 1 : 0, 1, 0);
    const f3s = M.hybridField([[1, 's']], 3);
    let ch = 0, prev = Math.sign(f3s(0, 0, 0.05)); for (let r = 0.1; r < 30; r += 0.05) { const sg = Math.sign(f3s(0, 0, r)); if (sg !== prev) { ch++; prev = sg; } }
    eq('3s: два радиальных узла', ch, 2, 0); }
  eq('sp3: малая доля меньше большой (по объёму поверхности)', iso.neg.indices.length < iso.pos.indices.length ? 1 : 0, 1, 0);
  const sp = M.hybridIso([[Math.SQRT1_2, 's'], [Math.SQRT1_2, 'pz']], { n: 2, frac: 0.35 }), c1 = cen(sp.pos);
  eq('sp: большая доля вдоль +z', c1[2] > 0 && Math.abs(c1[0]) < 0.15 && Math.abs(c1[1]) < 0.15 ? 1 : 0, 1, 0);
}

// T-25: режим «учебная капля» — общая радиальная часть без узла e^(−ρ/2); режим по умолчанию (без mode) остаётся водородоподобным
{
  const S3 = Math.sqrt(3), cen = (g) => { const P = g.positions; let x = 0, y = 0, z = 0, n = P.length / 3; for (let i = 0; i < P.length; i += 3) { x += P[i]; y += P[i + 1]; z += P[i + 2]; } return [x / n, y / n, z / n]; };
  const fd = M.hybridField([[1, 's']], 2, 'drop');
  eq('капля: радиальная часть без узла и убывает', fd(0, 0, 0.5) > fd(0, 0, 3) && fd(0, 0, 3) > fd(0, 0, 6) && fd(0, 0, 6) > 0 ? 1 : 0, 1, 0);
  const sp = M.hybridIso([[Math.SQRT1_2, 's'], [Math.SQRT1_2, 'pz']], { mode: 'drop', frac: 0.12 }), c1 = cen(sp.pos), c2 = cen(sp.neg);
  eq('капля sp: есть большая (+) и малая (−) доли', (sp.pos.indices.length > 0 ? 1 : 0) + (sp.neg.indices.length > 0 ? 1 : 0), 2, 0);
  eq('капля sp: большая доля вдоль +z, малая вдоль −z', c1[2] > 0 && c2[2] < 0 && Math.abs(c1[0]) < 0.15 && Math.abs(c2[0]) < 0.15 ? 1 : 0, 1, 0);
  eq('капля sp: малая доля меньше большой (по площади поверхности)', sp.neg.indices.length < sp.pos.indices.length ? 1 : 0, 1, 0);
  let zmin = 1e9; for (let i = 2; i < sp.pos.positions.length; i += 3) zmin = Math.min(zmin, sp.pos.positions[i]);
  eq('капля sp: большая доля начинается у ядра (zmin < 0,2)', zmin < 0.2 ? 1 : 0, 1, 0);
  const t3 = [[0.5, 's'], [0.5 / S3, 'px'], [0.5 / S3, 'py'], [0.5 / S3, 'pz']];
  const d3 = M.hybridIso(t3, { mode: 'drop', frac: 0.12 }), k3 = cen(d3.pos), k3n = cen(d3.neg);
  const nrm = (v) => Math.hypot(...v), dt = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  eq('капля sp3: большая доля на оси (1,1,1), малая напротив', dt(k3, [1, 1, 1]) / (nrm(k3) * S3) > 0.98 && dt(k3n, [1, 1, 1]) / (nrm(k3n) * S3) < -0.98 ? 1 : 0, 1, 0);
  const h3 = M.hybridIso(t3, { n: 2, frac: 0.35 });
  eq('без mode — водородоподобный режим (другая поверхность)', Math.abs(h3.maxNeg - d3.maxNeg) > 1e-6 ? 1 : 0, 1, 0);
}

// T-25: «учебная капля» — схематичный меш: вытянутая доля от ядра, длина/ширина ≥ 1,4, малая задняя доля, лепестки sp3 не пересекаются
{
  const S3 = Math.sqrt(3), dirs = [[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]].map((d) => d.map((c) => c / S3));
  const sc = M.dropScheme(dirs[0]), P = sc.pos.positions, d = dirs[0];
  let zmin = 1e9, zmax = -1e9, perp = 0, half = 0;
  for (let i = 0; i < P.length; i += 3) { const x = P[i], y = P[i + 1], z = P[i + 2], t = x * d[0] + y * d[1] + z * d[2], rr = Math.hypot(x, y, z); zmin = Math.min(zmin, t); zmax = Math.max(zmax, t); perp = Math.max(perp, Math.hypot(x - t * d[0], y - t * d[1], z - t * d[2])); if (rr > 1e-6) half = Math.max(half, Math.acos(Math.max(-1, Math.min(1, t / rr)))); }
  eq('схема: острый конец большой доли в ядре', Math.abs(zmin) < 1e-5 ? 1 : 0, 1, 0);
  eq('схема: длина/ширина большой доли ≥ 1,4', (zmax - zmin) / (2 * perp) >= 1.4 ? 1 : 0, 1, 0);
  let nmin = 1e9, nmax = -1e9; const N = sc.neg.positions;
  for (let i = 0; i < N.length; i += 3) { const t = N[i] * d[0] + N[i + 1] * d[1] + N[i + 2] * d[2]; nmin = Math.min(nmin, t); nmax = Math.max(nmax, t); }
  eq('схема: задняя доля напротив и меньше большой', nmax <= 1e-5 && nmin < 0 && -nmin < zmax ? 1 : 0, 1, 0);
  eq('схема: полуугол доли sp3 меньше половины угла 109,5° (лепестки не сливаются)', half < Math.acos(-1 / 3) / 2 ? 1 : 0, 1, 0);
}

console.log(bad ? 'ОШИБОК: ' + bad : 'всё в порядке'); process.exit(bad ? 1 : 0);
