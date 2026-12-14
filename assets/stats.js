/* Тренажёр по статистике: случайный набор данных, проверка ответов, пошаговое решение, график, мини-калькулятор.
   Критические значения (t Стьюдента, Q, Граббс) берутся из data/reference.json (ключи stat.*).
   Ядро (без DOM) экспортируется в Node для tools/test-stats.mjs. */
(function (root) {
  'use strict';
  var ref = null;

  // ---------- ядро ----------
  function val(id) { var v = ref && ref.values[id]; if (!v) throw new Error('нет в справочнике: ' + id); return v.value; }
  function rng(seed) { var a = seed >>> 0; return function () { a = (a + 0x6D2B79F5) | 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function gauss(r) { var u = 0; while (!u) u = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * r()); }
  function rd(x, d) { return +x.toFixed(d); }
  function sum(a) { var s = 0; a.forEach(function (x) { s += x; }); return s; }
  function mean(a) { return sum(a) / a.length; }
  function sd(a) { var m = mean(a); return Math.sqrt(sum(a.map(function (x) { return (x - m) * (x - m); })) / (a.length - 1)); }
  function tId(P, f) {
    var d = f <= 30 ? f : f < 40 ? 30 : f < 60 ? 40 : f < 120 ? 60 : f === 120 ? 120 : 'inf';
    return { id: 'stat.t.p' + P + '.df' + d, df: d };
  }
  function tCrit(P, f) { var k = tId(P, f); return { v: val(k.id), df: k.df, id: k.id }; }
  function qCrit(P, n) { return val('stat.q.p' + P + '.n' + n); }
  function gCrit(P, n) { return val('stat.g.p' + P + '.n' + n); }
  function regress(x, y) {
    var n = x.length, sx = sum(x), sy = sum(y), sxx = sum(x.map(function (v) { return v * v; })), sxy = sum(x.map(function (v, i) { return v * y[i]; })), syy = sum(y.map(function (v) { return v * v; }));
    var den = n * sxx - sx * sx, a = (n * sxy - sx * sy) / den, b = (sy - a * sx) / n;
    var r = (n * sxy - sx * sy) / Math.sqrt(den * (n * syy - sy * sy));
    return { a: a, b: b, r2: r * r, n: n, sx: sx, sy: sy, sxx: sxx, sxy: sxy, syy: syy };
  }
  // Q-тест: подозрительное — крайнее значение с большим зазором
  function qtest(data, P) {
    var s = data.slice().sort(function (p, q) { return p - q; }), n = s.length;
    var gl = s[1] - s[0], gh = s[n - 1] - s[n - 2], rg = s[n - 1] - s[0];
    var hi = gh >= gl, gap = hi ? gh : gl, sus = hi ? s[n - 1] : s[0], nb = hi ? s[n - 2] : s[1];
    var q = rg > 0 ? gap / rg : 0, qc = qCrit(P, n);
    return { sorted: s, sus: sus, nb: nb, gap: gap, range: rg, q: q, qc: qc, reject: q > qc, hi: hi };
  }
  function removeOne(data, v) { var i = data.indexOf(v), c = data.slice(); if (i >= 0) c.splice(i, 1); return c; }

  function genReplicates(seed) {
    var r = rng(seed), n = 5 + Math.floor(r() * 4), v0 = rd(8 + r() * 22, 2), sg = 0.03 + r() * 0.05;
    var Pci = r() < 0.5 ? 95 : 99, cT = [0.05, 0.1, 0.1, 0.2][Math.floor(r() * 4)], Va = r() < 0.5 ? 10 : 25;
    var withOut = r() < 0.6, data, tries = 0, qt;
    do {
      data = []; for (var i = 0; i < n; i++) data.push(rd(v0 + sg * gauss(r), 2));
      if (withOut) { var k = Math.floor(r() * n), sgn = r() < 0.5 ? -1 : 1; data[k] = rd(v0 + sgn * (4 + r() * 3) * sg, 2); }
      qt = qtest(data, 95); tries++;
    } while (tries < 200 && (withOut ? qt.q < qt.qc + 0.05 : qt.q > qt.qc - 0.07 || qt.range === 0));
    return { type: 1, seed: seed, data: data, n: n, Pci: Pci, cT: cT, Va: Va };
  }
  function solveReplicates(t, decision) {
    var qt = qtest(t.data, 95), reject = decision == null ? qt.reject : decision;
    var kept = reject ? removeOne(t.data, qt.sus) : t.data.slice();
    var m = mean(kept), s = sd(kept), nk = kept.length, f = nk - 1, tc = tCrit(t.Pci, f), delta = tc.v * s / Math.sqrt(nk);
    var c = m * t.cT / t.Va;
    return { qt: qt, reject: reject, kept: kept, n: nk, f: f, mean: m, sd: s, rsd: s / m * 100, tc: tc, delta: delta, c: c, dc: delta * t.cT / t.Va };
  }
  function genCalib(seed) {
    var r = rng(seed), sc = [0.5, 1, 2][Math.floor(r() * 3)], k, b0, noise, x, y, rg, tries = 0, cx, Ax;
    do {
      k = rd(0.04 + r() * 0.08, 3); b0 = r() < 0.5 ? 0 : rd(r() * 0.02, 3); noise = 0.002 + r() * 0.004;
      x = [0, 1, 2, 3, 4, 5].map(function (i) { return rd(i * 2 * sc, 2); });
      y = x.map(function (c) { return rd(b0 + k * c + noise * gauss(r), 3); });
      rg = regress(x, y); cx = rd((0.25 + r() * 0.5) * x[5], 2); Ax = rd(b0 + k * cx + noise * gauss(r), 3); tries++;
    } while (tries < 100 && (rg.r2 < 0.995 || rg.r2 > 0.99995));
    return { type: 2, seed: seed, x: x, y: y, Ax: Ax };
  }
  function solveCalib(t) { var rg = regress(t.x, t.y); rg.cx = (t.Ax - rg.b) / rg.a; return rg; }

  // ---------- мини-калькулятор (без eval) ----------
  function calcEval(src, fns) {
    var s = String(src).replace(/[×·]/g, '*').replace(/[÷:]/g, '/').replace(/[−–]/g, '-').replace(/√/g, 'sqrt').replace(/\s+/g, ' '), i = 0;
    function peek() { while (s[i] === ' ') i++; return s[i]; }
    function num() { var m = /^(\d+([.,]\d*)?|[.,]\d+)([eE][+-]?\d+)?/.exec(s.slice(i)); if (!m) throw new Error('ожидалось число в позиции ' + (i + 1)); i += m[0].length; return parseFloat(m[0].replace(',', '.')); }
    function args() { var a = []; if (peek() === ')') { i++; return a; } for (;;) { a.push(expr()); var c = peek(); i++; if (c === ')') return a; if (c !== ';') throw new Error('ожидалась «;» или «)»'); } }
    function atom() {
      var c = peek();
      if (c === '(') { i++; var v = expr(); if (peek() !== ')') throw new Error('нет закрывающей «)»'); i++; return v; }
      if (c && /[a-zA-Zа-я]/.test(c)) {
        var m = /^[a-zA-Z_][a-zA-Z0-9_]*/.exec(s.slice(i)); if (!m) throw new Error('неизвестный символ «' + c + '»'); i += m[0].length;
        var name = m[0].toLowerCase();
        if (peek() === '(') { i++; var a = args(); var f = fns[name]; if (!f) throw new Error('нет функции ' + name); var out = f.apply(null, a); if (typeof out !== 'number' || isNaN(out)) throw new Error('не удалось вычислить ' + name); return out; }
        if (name in fns && typeof fns[name] === 'number') return fns[name];
        throw new Error('неизвестное имя ' + name);
      }
      return num();
    }
    function pow() { var b = atom(); if (peek() === '^') { i++; return Math.pow(b, unary()); } return b; }
    function unary() { var c = peek(); if (c === '-') { i++; return -unary(); } if (c === '+') { i++; return unary(); } return pow(); }
    function term() { var v = unary(); for (;;) { var c = peek(); if (c === '*') { i++; v *= unary(); } else if (c === '/') { i++; v /= unary(); } else return v; } }
    function expr() { var v = term(); for (;;) { var c = peek(); if (c === '+') { i++; v += term(); } else if (c === '-') { i++; v -= term(); } else return v; } }
    var res = expr(); if (peek() !== undefined) throw new Error('лишний символ «' + peek() + '» в позиции ' + (i + 1));
    return res;
  }
  function parseNum(x) { var t = String(x == null ? '' : x).replace(/\s/g, '').replace('%', '').replace('−', '-').replace(',', '.'); if (t === '' || !/^[-+]?(\d+\.?\d*|\.\d+)([eE][-+]?\d+)?$/.test(t)) return NaN; return parseFloat(t); }

  var core = { rng: rng, mean: mean, sd: sd, regress: regress, qtest: qtest, genReplicates: genReplicates, solveReplicates: solveReplicates, genCalib: genCalib, solveCalib: solveCalib, calcEval: calcEval, parseNum: parseNum, tCrit: tCrit, setRef: function (r) { ref = r; } };
  if (typeof module !== 'undefined' && module.exports) { module.exports = core; return; }
  root.OlStats = core;
  if (typeof document === 'undefined') return;

  // ---------- интерфейс ----------
  var $ = function (id) { return document.getElementById(id); };
  var cur = null, solved = false, chart = null, taskType = 1, lastAns = 0, hist = [];
  function fmt(x, d) { return (typeof d === 'number' ? x.toFixed(d) : String(+x.toPrecision(6))).replace('.', ','); }
  function html(s) { return String(s).replace(/[&<>]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]; }); }

  function seedFromUrl() { var q = new URLSearchParams(location.search), s = parseInt(q.get('seed'), 10); return isNaN(s) ? (Math.floor(Math.random() * 1e9) + 1) : s; }
  function setUrl() { var q = new URLSearchParams({ t: taskType, seed: cur.seed }); history.replaceState(null, '', location.pathname + '?' + q.toString()); }

  function fieldsFor(t) {
    if (t.type === 1) {
      var so = solveReplicates(t); // только для подписей (n и f)
      return [
        { id: 'q', label: 'Q (эксп.) для самого далёкого значения', tol: 0.006, d: 3, get: function (sl) { return sl.qt.q; } },
        { id: 'qt', label: 'Q (табл.), P = 95 %, n = ' + t.n, tol: 0.0015, d: 3, get: function (sl) { return sl.qt.qc; } },
        { id: 'dec', label: 'Это значение — выброс?', select: true },
        { id: 'm', label: 'Среднее x̄', unit: 'мл', tolf: function () { return 0.006; }, d: 3, get: function (sl) { return sl.mean; } },
        { id: 's', label: 'Стандартное отклонение s', unit: 'мл', tolf: function (c) { return Math.max(0.006, 0.02 * c); }, d: 3, get: function (sl) { return sl.sd; } },
        { id: 'rsd', label: 'Относительное СО (RSD)', unit: '%', tolf: function (c) { return Math.max(0.03, 0.02 * c); }, d: 2, get: function (sl) { return sl.rsd; } },
        { id: 't', label: 't(P = ' + t.Pci + ' %, f) из таблицы', tol: 0.002, d: 3, get: function (sl) { return sl.tc.v; } },
        { id: 'dx', label: 'Полуширина доверительного интервала Δx = t·s/√n', unit: 'мл', tolf: function (c) { return Math.max(0.006, 0.03 * c); }, d: 3, get: function (sl) { return sl.delta; } },
        { id: 'c', label: 'Концентрация HCl, c = x̄·c(NaOH)/V(аликвоты)', unit: 'моль/л', tolf: function (c) { return 0.007 * c; }, d: 4, get: function (sl) { return sl.c; } }
      ];
    }
    return [
      { id: 'a', label: 'Наклон a (A = a·c + b)', unit: 'л/мг', tolf: function (c) { return Math.max(0.0003, 0.012 * Math.abs(c)); }, d: 4, get: function (sl) { return sl.a; } },
      { id: 'b', label: 'Свободный член b', unit: '', tolf: function () { return 0.002; }, d: 4, get: function (sl) { return sl.b; } },
      { id: 'r2', label: 'Коэффициент детерминации R²', tol: 0.0006, d: 4, get: function (sl) { return sl.r2; } },
      { id: 'cx', label: 'Концентрация в пробе c(x) = (A − b)/a', unit: 'мг/л', tolf: function (c) { return Math.max(0.02, 0.02 * c); }, d: 3, get: function (sl) { return sl.cx; } }
    ];
  }
  var fields = [];

  function newTask(seed) {
    cur = taskType === 1 ? genReplicates(seed) : genCalib(seed); solved = false;
    $('seedInfo').textContent = 'набор № ' + seed;
    renderTask(); renderFields(); $('solution').hidden = true; $('score').textContent = ''; drawChart(false); setUrl();
  }
  function renderTask() {
    var t = cur, el = $('task');
    if (t.type === 1) {
      el.innerHTML = '<h2>Задача 1. Параллельные титрования</h2><p>Аликвоту <b>' + fmt(t.Va, 2) + ' мл</b> раствора HCl титровали раствором NaOH с концентрацией <b>' + fmt(t.cT, 4) + ' моль/л</b>. В <b>' + t.n + '</b> параллельных опытах объём титранта (мл) составил:</p><div class="dataline">' + t.data.map(function (v) { return '<span>' + fmt(v, 2) + '</span>'; }).join('') + '</div>' +
        '<p>Проверьте самое далёкое значение Q-тестом (P = 95 %), при необходимости исключите его (только один раз), затем найдите x̄, s, RSD, доверительный интервал при <b>P = ' + t.Pci + ' %</b> и концентрацию HCl. Таблицы и калькулятор — ниже.</p>';
    } else {
      el.innerHTML = '<h2>Задача 2. Градуировочный график</h2><p>Для определения вещества фотометрическим методом измерены оптические плотности A стандартных растворов (c, мг/л):</p><table class="dt"><tr><th>c, мг/л</th>' + t.x.map(function (v) { return '<td>' + fmt(v, 2) + '</td>'; }).join('') + '</tr><tr><th>A</th>' + t.y.map(function (v) { return '<td>' + fmt(v, 3) + '</td>'; }).join('') + '</tr></table><p>Оптическая плотность пробы <b>A(x) = ' + fmt(t.Ax, 3) + '</b>. Постройте прямую A = a·c + b методом наименьших квадратов, найдите R² и концентрацию вещества в пробе.</p>';
    }
  }
  function renderFields() {
    fields = fieldsFor(cur);
    $('fields').innerHTML = fields.map(function (f) {
      var inp = f.select ? '<select id="f_' + f.id + '"><option value="">— выберите —</option><option value="1">да, исключить</option><option value="0">нет, оставить</option></select>' :
        '<input id="f_' + f.id + '" type="text" inputmode="decimal" autocomplete="off" placeholder="ответ">';
      return '<div class="field" id="w_' + f.id + '"><label for="f_' + f.id + '">' + html(f.label) + (f.unit ? ' <small>(' + f.unit + ')</small>' : '') + '</label>' + inp + '<span class="mark" aria-hidden="true"></span><div class="ans"></div></div>';
    }).join('');
  }

  function check() {
    var t = cur, ok = 0, tot = 0, notes = [], sl, dec = null;
    if (t.type === 1) {
      var q = solveReplicates(t), dv = $('f_dec').value; dec = dv === '' ? null : dv === '1';
      sl = solveReplicates(t, dec == null ? q.reject : dec); sl.right = q;
    } else sl = solveCalib(t);
    fields.forEach(function (f) {
      var w = $('w_' + f.id), mk = w.querySelector('.mark'), an = w.querySelector('.ans'), good, corr, shown;
      w.classList.remove('ok', 'bad'); an.textContent = '';
      tot++;
      if (f.select) {
        corr = sl.right.reject; good = dec === corr; shown = corr ? 'да, исключить' : 'нет, оставить';
      } else {
        var ans = parseNum($('f_' + f.id).value); corr = f.get(sl);
        var tol = f.tolf ? f.tolf(corr) : f.tol; good = !isNaN(ans) && Math.abs(ans - corr) <= tol; shown = fmt(corr, f.d);
      }
      if (good) { ok++; w.classList.add('ok'); mk.textContent = '✓'; }
      else { w.classList.add('bad'); mk.textContent = '✗'; an.textContent = 'Правильно: ' + shown + (f.unit ? ' ' + f.unit : ''); }
    });
    if (t.type === 1 && dec != null && dec !== sl.right.reject) notes.push('Решение об исключении неверно, поэтому и дальнейшие числа считались для вашего выбора — но верный путь: ' + (sl.right.reject ? 'значение исключить' : 'значение оставить') + '.');
    $('score').innerHTML = 'Верно: ' + ok + ' из ' + tot + (ok === tot ? ' — отлично!' : '.') + (notes.length ? '<div class="hint">' + html(notes[0]) + '</div>' : '');
  }

  function step(title, body) { return '<div class="step"><h3>' + title + '</h3>' + body + '</div>'; }
  function F(s) { return '<div class="formula">' + s + '</div>'; }
  function solution() {
    var t = cur, out = [];
    if (t.type === 1) {
      var sl = solveReplicates(t), q = sl.qt, P = t.Pci, d = function (v, k) { return fmt(v, k); };
      out.push(step('1. Q-тест (P = 95 %)', '<p>Упорядоченный ряд: ' + q.sorted.map(function (v) { return d(v, 2); }).join('; ') + '. Подозрительное значение: <b>' + d(q.sus, 2) + '</b> (ближайшее ' + d(q.nb, 2) + ').</p>' + F('Q = |x<sub>сомн</sub> − x<sub>ближ</sub>| / (x<sub>max</sub> − x<sub>min</sub>) = ' + d(q.gap, 2) + ' / ' + d(q.range, 2) + ' = ' + d(q.q, 3)) +
        '<p>Q<sub>табл</sub>(P = 95 %, n = ' + t.n + ') = ' + d(q.qc, 3) + '. ' + (q.reject ? 'Q<sub>эксп</sub> &gt; Q<sub>табл</sub> → значение <b>исключаем</b> как выброс (один раз).' : 'Q<sub>эксп</sub> &lt; Q<sub>табл</sub> → выброса нет, <b>оставляем</b> все значения.') + '</p>'));
      out.push(step('2. Среднее', '<p>n = ' + sl.n + ': ' + sl.kept.map(function (v) { return d(v, 2); }).join('; ') + '</p>' + F('x̄ = Σx<sub>i</sub> / n = ' + d(sum(sl.kept), 2) + ' / ' + sl.n + ' = ' + d(sl.mean, 3) + ' мл')));
      var sd2 = sl.kept.map(function (v) { return (v - sl.mean) * (v - sl.mean); }), sg = function (v, k) { return (v >= 0 ? '+' : '−') + fmt(Math.abs(v), k); };
      out.push(step('3. Стандартное отклонение', '<p>Порядок: среднее → отклонения от него → квадраты отклонений → сумма → формула.</p><div class="tw"><table class="dt calc"><tr><th>i</th><th>x<sub>i</sub></th><th>x<sub>i</sub> − x̄</th><th>(x<sub>i</sub> − x̄)²</th></tr>' + sl.kept.map(function (v, i) { return '<tr><td>' + (i + 1) + '</td><td>' + d(v, 2) + '</td><td>' + sg(v - sl.mean, 3) + '</td><td>' + d(sd2[i], 6) + '</td></tr>'; }).join('') + '<tr class="sum"><th>Σ</th><th>' + d(sum(sl.kept), 2) + '</th><th>' + d(sum(sl.kept.map(function (v) { return v - sl.mean; })), 3) + '</th><th>' + d(sum(sd2), 6) + '</th></tr></table></div>' +
        '<p>x̄ = ' + d(sl.mean, 3) + ' мл (см. шаг 2). Сумма отклонений ≈ 0 — проверка вычислений.</p>' + F('s = √[ Σ(x<sub>i</sub> − x̄)² / (n − 1) ] = √[ ' + d(sum(sd2), 6) + ' / ' + sl.f + ' ] = ' + d(sl.sd, 3) + ' мл')));
      out.push(step('4. RSD', F('RSD = s / x̄ · 100 % = ' + d(sl.sd, 3) + ' / ' + d(sl.mean, 3) + ' · 100 % = ' + d(sl.rsd, 2) + ' %')));
      out.push(step('5. Доверительный интервал (P = ' + P + ' %)', '<p>Число степеней свободы f = n − 1 = ' + sl.f + '. По таблице t(P = ' + P + ' %, f = ' + sl.f + ') = <b>' + d(sl.tc.v, 3) + '</b>' + (String(sl.tc.df) !== String(sl.f) ? ' (взято для f = ' + (sl.tc.df === 'inf' ? '∞' : sl.tc.df) + ')' : '') + '.</p>' + F('Δx = t · s / √n = ' + d(sl.tc.v, 3) + ' · ' + d(sl.sd, 3) + ' / √' + sl.n + ' = ' + d(sl.delta, 3) + ' мл') + '<p>Результат: x̄ = ' + d(sl.mean, 2) + ' ± ' + d(sl.delta, 2) + ' мл (P = ' + P + ' %, n = ' + sl.n + ').</p>'));
      out.push(step('6. Концентрация HCl', F('c = x̄ · c(NaOH) / V(аликвоты) = ' + d(sl.mean, 3) + ' · ' + d(t.cT, 4) + ' / ' + d(t.Va, 2) + ' = ' + d(sl.c, 4) + ' моль/л') + '<p>Δc = ' + d(sl.dc, 4) + ' моль/л → c = ' + d(sl.c, 4) + ' ± ' + d(sl.dc, 4) + ' моль/л.</p>'));
    } else {
      var r = solveCalib(t), n = r.n, d2 = function (v, k) { return fmt(v, k); };
var xm2 = mean(t.x), ym2 = mean(t.y), dx = t.x.map(function (v) { return v - xm2; }), dy = t.y.map(function (v) { return v - ym2; }), sg2 = function (v, k) { return (v >= 0 ? '+' : '−') + fmt(Math.abs(v), k); };
      var sdx2 = sum(dx.map(function (v) { return v * v; })), sdy2 = sum(dy.map(function (v) { return v * v; })), sdxy = sum(dx.map(function (v, i) { return v * dy[i]; }));
      out.push(step('1. Таблица расчёта', '<p>Порядок: средние x̄ и ȳ → отклонения от них → квадраты и произведения → суммы → формулы.</p><div class="tw"><table class="dt calc"><tr><th>i</th><th>x<sub>i</sub> (c)</th><th>x<sub>i</sub> − x̄</th><th>(x<sub>i</sub> − x̄)²</th><th>y<sub>i</sub> (A)</th><th>y<sub>i</sub> − ȳ</th><th>(x<sub>i</sub> − x̄)(y<sub>i</sub> − ȳ)</th></tr>' + t.x.map(function (c, i) { return '<tr><td>' + (i + 1) + '</td><td>' + d2(c, 2) + '</td><td>' + sg2(dx[i], 3) + '</td><td>' + d2(dx[i] * dx[i], 4) + '</td><td>' + d2(t.y[i], 3) + '</td><td>' + sg2(dy[i], 4) + '</td><td>' + sg2(dx[i] * dy[i], 5) + '</td></tr>'; }).join('') + '<tr class="sum"><th>Σ</th><th>' + d2(r.sx, 2) + '</th><th>' + d2(sum(dx), 3) + '</th><th>' + d2(sdx2, 4) + '</th><th>' + d2(r.sy, 3) + '</th><th>' + d2(sum(dy), 4) + '</th><th>' + d2(sdxy, 5) + '</th></tr></table></div>' +
        '<p>n = ' + n + '; x̄ = Σx<sub>i</sub> / n = ' + d2(r.sx, 2) + ' / ' + n + ' = <b>' + d2(xm2, 3) + '</b>; ȳ = Σy<sub>i</sub> / n = ' + d2(r.sy, 3) + ' / ' + n + ' = <b>' + d2(ym2, 4) + '</b>. Суммы отклонений ≈ 0 — проверка.</p>'));
      out.push(step('2. Наклон и свободный член', F('a = Σ(x<sub>i</sub> − x̄)(y<sub>i</sub> − ȳ) / Σ(x<sub>i</sub> − x̄)² = ' + d2(sdxy, 5) + ' / ' + d2(sdx2, 4) + ' = ' + d2(r.a, 4)) + F('b = ȳ − a·x̄ = ' + d2(ym2, 4) + ' − ' + d2(r.a, 4) + '·' + d2(xm2, 3) + ' = ' + d2(r.b, 4)) + '<p>Прямая проходит через точку (x̄, ȳ).</p>'));
      out.push(step('3. R²', F('R² = [Σ(x<sub>i</sub> − x̄)(y<sub>i</sub> − ȳ)]² / [Σ(x<sub>i</sub> − x̄)² · Σ(y<sub>i</sub> − ȳ)²] = ' + d2(sdxy, 5) + '² / (' + d2(sdx2, 4) + ' · ' + d2(sdy2, 6) + ') = ' + d2(r.r2, 4))));
      out.push(step('4. Концентрация пробы', F('c(x) = (A(x) − b) / a = (' + d2(t.Ax, 3) + ' − ' + d2(r.b, 4) + ') / ' + d2(r.a, 4) + ' = ' + d2(r.cx, 3) + ' мг/л') + '<p>Проба лежит ' + (t.Ax >= Math.min.apply(null, t.y) && t.Ax <= Math.max.apply(null, t.y) ? 'внутри' : '<b>вне</b>') + ' диапазона градуировки — результат ' + (t.Ax <= Math.max.apply(null, t.y) ? 'надёжен' : 'экстраполяция, ненадёжен') + '.</p>'));
    }
    $('solution').innerHTML = '<h2>Решение</h2>' + out.join(''); $('solution').hidden = false; solved = true; drawChart(true);
    $('solution').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function drawChart(sol) {
    if (!window.Chart) { $('chNote').textContent = 'Chart.js не загрузился'; return; }
    if (chart) chart.destroy();
    var t = cur, ink = getComputedStyle(document.body).color, grid = 'rgba(128,128,128,.25)', ds, opts;
    Chart.defaults.color = ink; Chart.defaults.font.size = 12;
    if (t.type === 1) {
      var sl = solveReplicates(t), pts = t.data.map(function (v, i) { return { x: i + 1, y: v }; });
      var supIdx = sol && sl.reject ? t.data.indexOf(sl.qt.sus) : -1;
      ds = [{ label: 'Опыты', data: pts, showLine: false, pointRadius: 6, pointBackgroundColor: pts.map(function (p, i) { return i === supIdx ? '#c0392b' : '#2f6fde'; }) }];
      if (sol) {
        ds.push({ label: 'x̄', data: [{ x: 0.5, y: sl.mean }, { x: t.n + 0.5, y: sl.mean }], type: 'line', borderColor: '#1a8a4a', pointRadius: 0, borderWidth: 2 });
        ds.push({ label: 'x̄ ± Δx', data: [{ x: 0.5, y: sl.mean + sl.delta }, { x: t.n + 0.5, y: sl.mean + sl.delta }], type: 'line', borderColor: '#e08a00', borderDash: [6, 4], pointRadius: 0, borderWidth: 1.5 });
        ds.push({ label: '', data: [{ x: 0.5, y: sl.mean - sl.delta }, { x: t.n + 0.5, y: sl.mean - sl.delta }], type: 'line', borderColor: '#e08a00', borderDash: [6, 4], pointRadius: 0, borderWidth: 1.5 });
      }
      opts = { scales: { x: { type: 'linear', min: 0.5, max: t.n + 0.5, ticks: { stepSize: 1 }, title: { display: true, text: 'номер опыта' }, grid: { color: grid } }, y: { title: { display: true, text: 'V, мл' }, grid: { color: grid } } } };
      $('chTitle').textContent = 'График: объёмы титранта'; $('chNote').textContent = sol ? (sl.reject ? 'Красная точка — выброс по Q-тесту; зелёная линия — среднее, оранжевые — границы доверительного интервала.' : 'Выбросов нет; зелёная линия — среднее, оранжевые — границы доверительного интервала.') : 'Подсказка: на графике сразу видно, какое значение стоит проверять.';
    } else {
      var r = solveCalib(t), xm = t.x[t.x.length - 1];
      ds = [{ label: 'Стандарты', data: t.x.map(function (c, i) { return { x: c, y: t.y[i] }; }), showLine: false, pointRadius: 6, pointBackgroundColor: '#2f6fde' }];
      if (sol) {
        ds.push({ label: 'A = ' + fmt(r.a, 4) + '·c + ' + fmt(r.b, 4), data: [{ x: 0, y: r.b }, { x: xm, y: r.a * xm + r.b }], type: 'line', borderColor: '#1a8a4a', pointRadius: 0, borderWidth: 2 });
        ds.push({ label: 'Проба', data: [{ x: 0, y: t.Ax }, { x: r.cx, y: t.Ax }, { x: r.cx, y: 0 }], type: 'line', borderColor: '#c0392b', borderDash: [5, 4], pointRadius: [0, 0, 6], borderWidth: 1.5 });
      }
      opts = { scales: { x: { type: 'linear', min: 0, title: { display: true, text: 'c, мг/л' }, grid: { color: grid } }, y: { min: 0, title: { display: true, text: 'A' }, grid: { color: grid } } } };
      $('chTitle').textContent = 'График: градуировка'; $('chNote').textContent = sol ? 'Прямая МНК; красный пунктир — определение концентрации пробы по A(x).' : 'Точки стандартов. Прямую и пробу покажем вместе с решением.';
    }
    chart = new Chart($('chart'), { type: 'scatter', data: { datasets: ds }, options: Object.assign({ responsive: true, maintainAspectRatio: false, animation: false, plugins: { legend: { labels: { filter: function (it) { return !!it.text; }, boxWidth: 14 } } } }, opts) });
  }

  function tablesHtml() {
    var h = '<div class="tt"><p><b>t Стьюдента</b> (двусторонний, f = n − 1)</p><table class="dt"><tr><th>f</th><th>P = 90 %</th><th>95 %</th><th>99 %</th></tr>';
    [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 15, 20, 30, 40, 60, 120, 'inf'].forEach(function (f) { h += '<tr><th>' + (f === 'inf' ? '∞' : f) + '</th>' + [90, 95, 99].map(function (P) { return '<td>' + fmt(val('stat.t.p' + P + '.df' + f), 3) + '</td>'; }).join('') + '</tr>'; });
    h += '</table><p><b>Q-критерий Дина–Дикси</b></p><table class="dt"><tr><th>n</th><th>P = 90 %</th><th>95 %</th><th>99 %</th></tr>';
    for (var n = 3; n <= 10; n++) h += '<tr><th>' + n + '</th>' + [90, 95, 99].map(function (P) { return '<td>' + fmt(val('stat.q.p' + P + '.n' + n), 3) + '</td>'; }).join('') + '</tr>';
    h += '</table><p><b>Критерий Граббса</b> (двусторонний)</p><table class="dt"><tr><th>n</th><th>P = 95 %</th><th>99 %</th></tr>';
    for (n = 3; n <= 15; n++) h += '<tr><th>' + n + '</th>' + [95, 99].map(function (P) { return '<td>' + fmt(val('stat.g.p' + P + '.n' + n), 3) + '</td>'; }).join('') + '</tr>';
    return h + '</table><p class="hint">Значения несверенные (verified: false в data/reference.json) — коллегам нужно сверить с таблицей.</p></div>';
  }

  // калькулятор
  function calcFns() {
    var A = function (a) { return a.length === 1 && Array.isArray(a[0]) ? a[0] : a; };
    return { pi: Math.PI, e: Math.E, ans: lastAns, sqrt: Math.sqrt, ln: Math.log, log: Math.log10, exp: Math.exp, abs: Math.abs,
      sum: function () { return sum([].slice.call(arguments)); }, mean: function () { return mean([].slice.call(arguments)); }, sd: function () { return sd([].slice.call(arguments)); },
      min: Math.min, max: Math.max, n: function () { return arguments.length; },
      t: function (P, f) { return tCrit(P, f).v; }, q: function (P, n) { return qCrit(P, n); }, g: function (P, n) { return gCrit(P, n); } };
  }
  function doCalc() {
    var src = $('cIn').value, o = $('cOut'); if (!src.trim()) return;
    try { var v = calcEval(src, calcFns()); if (!isFinite(v)) throw new Error('результат не число'); lastAns = v; o.className = 'cout'; o.textContent = '= ' + fmt(v); hist.unshift(src + ' = ' + fmt(v)); hist = hist.slice(0, 6); $('cHist').innerHTML = hist.map(function (h, i) { return '<li data-i="' + i + '">' + html(h) + '</li>'; }).join(''); }
    catch (e) { o.className = 'cout err'; o.textContent = 'Ошибка: ' + e.message; }
  }
  function ins(txt) { var el = $('cIn'), a = el.selectionStart == null ? el.value.length : el.selectionStart, b = el.selectionEnd == null ? a : el.selectionEnd; el.value = el.value.slice(0, a) + txt + el.value.slice(b); el.focus(); var p = a + txt.length; try { el.setSelectionRange(p, p); } catch (e) { /* ничего */ } }


  // ---------- теория: небольшой Markdown (заголовки, абзацы, списки, таблицы, **жирный**, код, $формулы$) ----------
  function mathHtml(t) {
    function grp(x, i) { var d = 0, j = i; for (; j < x.length; j++) { if (x[j] === '{') d++; else if (x[j] === '}') { d--; if (!d) break; } } return [x.slice(i + 1, j), j + 1]; }
    function arg(x, i) { if (x[i] === '{') return grp(x, i); return [x[i] || '', i + 1]; }
    function conv(x) {
      var o = '', i = 0;
      while (i < x.length) {
        var c = x[i];
        if (c === '\\') {
          var m = /^\\([a-zA-Z]+|[,;! %])/.exec(x.slice(i)); if (!m) { o += c; i++; continue; }
          var cmd = m[1]; i += m[0].length;
          if (cmd === 'frac') { var A = arg(x, i), B = arg(x, A[1]); o += '<span class="fr"><span>' + conv(A[0]) + '</span><span>' + conv(B[0]) + '</span></span>'; i = B[1]; }
          else if (cmd === 'sqrt') { var R = arg(x, i); o += '<span class="sq">√<span class="sqb">' + conv(R[0]) + '</span></span>'; i = R[1]; }
          else if (cmd === 'text' || cmd === 'mathrm') { var T = arg(x, i); o += html(T[0]); i = T[1]; }
          else if (cmd === 'bar') { var Bb = arg(x, i); o += '<span class="ov">' + conv(Bb[0]) + '</span>'; i = Bb[1]; }
          else { o += { cdot: '·', times: '×', pm: '±', sum: 'Σ', mu: 'μ', ldots: '…', quad: '&ensp;&ensp;', ',': ',', ';': ' ', ' ': ' ', '!': '' }[cmd] || html(cmd); }
          continue;
        }
        if (c === '^' || c === '_') { var g = arg(x, i + 1); o += (c === '^' ? '<sup>' : '<sub>') + conv(g[0]) + (c === '^' ? '</sup>' : '</sub>'); i = g[1]; continue; }
        if (c === '{' || c === '}') { i++; continue; }
        if (c === '-') { o += '−'; i++; continue; }
        o += html(c); i++;
      }
      return o;
    }
    return conv(t);
  }
  function inline(t) {
    var parts = String(t).replace(/\$\$/g, '$').split(/(\$[^$]*\$)/), o = '';
    parts.forEach(function (p) {
      if (p.length > 1 && p[0] === '$' && p[p.length - 1] === '$') { o += '<span class="mth">' + mathHtml(p.slice(1, -1)) + '</span>'; return; }
      o += html(p).replace(/\x60([^\x60]+)\x60/g, '<code>$1</code>').replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>');
    });
    return o;
  }
  function mdToHtml(src) {
    var L = String(src).replace(/\r/g, '').split('\n'), o = '', i = 0, para = [];
    function flush() { if (para.length) { o += '<p>' + inline(para.join(' ')) + '</p>'; para = []; } }
    var cells = function (l) { return l.replace(/^\||\|$/g, '').split('|').map(function (c) { return c.trim(); }); };
    while (i < L.length) {
      var l = L[i], m;
      if (!l.trim()) { flush(); i++; continue; }
      if ((m = /^(#{1,4})\s+(.*)$/.exec(l))) { flush(); var lv = m[1].length + 1; o += '<h' + lv + '>' + inline(m[2]) + '</h' + lv + '>'; i++; continue; }
      if (/^\s*\|/.test(l) && i + 1 < L.length && /^\s*\|?\s*:?-+/.test(L[i + 1])) {
        flush(); var hd = cells(l.trim()); i += 2; var rows = [];
        while (i < L.length && /^\s*\|/.test(L[i])) { rows.push(cells(L[i].trim())); i++; }
        o += '<div class="tw"><table class="dt"><tr>' + hd.map(function (c) { return '<th>' + inline(c) + '</th>'; }).join('') + '</tr>' + rows.map(function (r) { return '<tr>' + r.map(function (c, k) { return (k === 0 ? '<th>' : '<td>') + inline(c) + (k === 0 ? '</th>' : '</td>'); }).join('') + '</tr>'; }).join('') + '</table></div>'; continue;
      }
      if (/^\s*[-*]\s+/.test(l)) { flush(); o += '<ul>'; while (i < L.length && /^\s*[-*]\s+/.test(L[i])) { o += '<li>' + inline(L[i].replace(/^\s*[-*]\s+/, '')) + '</li>'; i++; } o += '</ul>'; continue; }
      if (/^\s*\d+\.\s+/.test(l)) { flush(); o += '<ol>'; while (i < L.length && /^\s*\d+\.\s+/.test(L[i])) { o += '<li>' + inline(L[i].replace(/^\s*\d+\.\s+/, '')) + '</li>'; i++; } o += '</ol>'; continue; }
      para.push(l.trim()); i++;
    }
    flush(); return o;
  }
  function init() {
    $('tablesBody').innerHTML = tablesHtml();
    fetch('content/stats-theory.md' + (SITE.ver ? '?v=' + SITE.ver : '')).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.text(); }).then(function (t) { $('theoryBody').innerHTML = mdToHtml(t); }).catch(function (e) { $('theoryBody').innerHTML = '<p class="hint">Не удалось загрузить теорию: ' + html(e.message) + '</p>'; });
    $('keys').innerHTML = ['(', ')', '+', '−', '×', '÷', '^', '√(', ';', 'ln(', 'mean(', 'sd(', 't(', 'q(', 'ans', 'π', 'e', 'exp('].map(function (k) { return '<button type="button" data-k="' + k + '">' + k + '</button>'; }).join('');
    $('keys').onclick = function (e) { var k = e.target.getAttribute && e.target.getAttribute('data-k'); if (k) ins(k === 'π' ? 'pi' : k); };
    $('cEq').onclick = doCalc; $('cClr').onclick = function () { $('cIn').value = ''; $('cOut').textContent = ''; $('cIn').focus(); };
    $('cIn').onkeydown = function (e) { if (e.key === 'Enter') { e.preventDefault(); doCalc(); } };
    $('cData').onclick = function () { var d = cur.type === 1 ? cur.data : cur.y; ins(d.map(function (v) { return String(v); }).join('; ')); };
    $('cHist').onclick = function (e) { var li = e.target.closest && e.target.closest('li'); if (li) { $('cIn').value = hist[+li.getAttribute('data-i')].split(' = ')[0]; } };
    $('btnCheck').onclick = check; $('btnSol').onclick = solution;
    $('btnNew').onclick = function () { newTask(Math.floor(Math.random() * 1e9) + 1); };
    $('tasks').onclick = function (e) { var b = e.target.closest && e.target.closest('button'); if (!b) return; taskType = +b.getAttribute('data-t'); [].forEach.call($('tasks').children, function (x) { x.classList.toggle('on', x === b); }); newTask(Math.floor(Math.random() * 1e9) + 1); };
    var q = new URLSearchParams(location.search); if (q.get('t') === '2') { taskType = 2; [].forEach.call($('tasks').children, function (x) { x.classList.toggle('on', x.getAttribute('data-t') === '2'); }); }
    newTask(seedFromUrl());
  }
  SITE.json('data/reference.json').then(function (r) { ref = r; init(); }).catch(function (e) { document.querySelector('main').insertAdjacentHTML('afterbegin', '<p class="warn">Ошибка загрузки справочника: ' + html(e.message) + '</p>'); console.error(e); });
  // T-24: перерисовка при смене темы
  if (typeof document !== 'undefined') document.addEventListener('themechange', function () { if (chart) drawChart(solved); });
})(typeof window !== 'undefined' ? window : this);
