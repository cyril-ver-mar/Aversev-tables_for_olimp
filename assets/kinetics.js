/* Кинетика: кривые c(t), скорость, период полупревращения, линеаризация, метод начальных скоростей, Аррениус (Chart.js).
   R берётся из data/reference.json (const.R). Ядро без DOM экспортируется в Node (tools/test-kinetics.mjs). */
(function (root) {
  'use strict';
  var ref = null;
  function Rgas() { return ref.values['const.R'].value / 1000; } // кДж/(моль·К)

  // ---------- ядро ----------
  function rk4(f, y, h) {
    var n = y.length, k1 = f(y), y2 = [], k2, k3, k4, i, out = [];
    for (i = 0; i < n; i++) y2.push(y[i] + h / 2 * k1[i]); k2 = f(y2);
    for (i = 0; i < n; i++) y2[i] = y[i] + h / 2 * k2[i]; k3 = f(y2);
    for (i = 0; i < n; i++) y2[i] = y[i] + h * k3[i]; k4 = f(y2);
    for (i = 0; i < n; i++) out.push(y[i] + h / 6 * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]));
    return out;
  }
  // схемы: species — имена; deriv(p) — правые части; analytic(p,t) — если есть
  var SCHEMES = {
    zero: { name: 'Нулевой порядок: A → P', sp: ['A', 'P'], par: ['k'], c0: ['A'],
      deriv: function (p) { return function (y) { var v = y[0] > 0 ? p.k : 0; return [-v, v]; }; },
      analytic: function (p, t) { var a = Math.max(0, p.A - p.k * t); return [a, p.A - a]; }, order: 0 },
    first: { name: 'Первый порядок: A → P', sp: ['A', 'P'], par: ['k'], c0: ['A'],
      deriv: function (p) { return function (y) { return [-p.k * y[0], p.k * y[0]]; }; },
      analytic: function (p, t) { var a = p.A * Math.exp(-p.k * t); return [a, p.A - a]; }, order: 1 },
    second: { name: 'Второй порядок: 2A → P', sp: ['A', 'P'], par: ['k'], c0: ['A'],
      deriv: function (p) { return function (y) { return [-2 * p.k * y[0] * y[0], p.k * y[0] * y[0]]; }; },
      analytic: function (p, t) { var a = p.A / (1 + 2 * p.k * p.A * t); return [a, (p.A - a) / 2]; }, order: 2, note: 'v = −d[A]/dt = 2k[A]²; константа k определена по скорости реакции v = k[A]² для 2A → P.' },
    secondAB: { name: 'Второй порядок: A + B → P', sp: ['A', 'B', 'P'], par: ['k'], c0: ['A', 'B'],
      deriv: function (p) { return function (y) { var v = p.k * y[0] * y[1]; return [-v, -v, v]; }; },
      analytic: function (p, t) {
        var a0 = p.A, b0 = p.B, x;
        if (Math.abs(a0 - b0) < 1e-12) { var a = a0 / (1 + a0 * p.k * t); return [a, a, a0 - a]; }
        x = a0 * b0 * (Math.exp((b0 - a0) * p.k * t) - 1) / (b0 * Math.exp((b0 - a0) * p.k * t) - a0);
        return [a0 - x, b0 - x, x];
      }, order: 2 },
    rev: { name: 'Обратимая: A ⇌ B', sp: ['A', 'B'], par: ['k1', 'k2'], c0: ['A', 'B'],
      deriv: function (p) { return function (y) { var v = p.k1 * y[0] - p.k2 * y[1]; return [-v, v]; }; },
      analytic: function (p, t) { var s = p.A + p.B, ke = p.k1 + p.k2, ae = s * p.k2 / ke, a = ae + (p.A - ae) * Math.exp(-ke * t); return [a, s - a]; } },
    consec: { name: 'Последовательные: A → B → C', sp: ['A', 'B', 'C'], par: ['k1', 'k2'], c0: ['A'],
      deriv: function (p) { return function (y) { return [-p.k1 * y[0], p.k1 * y[0] - p.k2 * y[1], p.k2 * y[1]]; }; },
      analytic: function (p, t) {
        var a = p.A * Math.exp(-p.k1 * t), b;
        if (Math.abs(p.k1 - p.k2) < 1e-12) b = p.A * p.k1 * t * Math.exp(-p.k1 * t);
        else b = p.A * p.k1 / (p.k2 - p.k1) * (Math.exp(-p.k1 * t) - Math.exp(-p.k2 * t));
        return [a, b, p.A - a - b];
      } },
    parallel: { name: 'Параллельные: A → B, A → C', sp: ['A', 'B', 'C'], par: ['k1', 'k2'], c0: ['A'],
      deriv: function (p) { return function (y) { return [-(p.k1 + p.k2) * y[0], p.k1 * y[0], p.k2 * y[0]]; }; },
      analytic: function (p, t) { var k = p.k1 + p.k2, a = p.A * Math.exp(-k * t), d = p.A - a; return [a, d * p.k1 / k, d * p.k2 / k]; } },
    mm: { name: 'Михаэлис–Ментен: S + E ⇌ ES → P + E', sp: ['S', 'ES', 'P'], par: ['k1', 'km1', 'k2', 'E'], c0: ['S'],
      deriv: function (p) { return function (y) { var e = p.E - y[1], v1 = p.k1 * y[0] * e, v2 = p.km1 * y[1], v3 = p.k2 * y[1]; return [-v1 + v2, v1 - v2 - v3, v3]; }; } }
  };
  // траектория: N+1 точек, шаг h = tmax/N; возвращает {t:[], y:[[...]]}
  function simulate(id, p, tmax, N) {
    var s = SCHEMES[id], y = s.sp.map(function (nm, i) { return s.c0.indexOf(nm) >= 0 ? p[nm] : 0; }), h = tmax / N, ts = [0], ys = [y.slice()], i;
    if (id === 'mm') { y = [p.S, 0, 0]; ys = [y.slice()]; }
    var f = s.deriv(p);
    for (i = 1; i <= N; i++) { y = rk4(f, y, h); for (var j = 0; j < y.length; j++) if (y[j] < 0) y[j] = 0; ts.push(i * h); ys.push(y.slice()); }
    return { t: ts, y: ys, sp: s.sp };
  }
  function arrhenius(A, Ea, T) { return A * Math.exp(-Ea / (Rgas() * T)); } // Ea в кДж/моль
  // линейная регрессия y = a x + b
  function linfit(x, y) {
    var n = x.length, sx = 0, sy = 0, sxx = 0, sxy = 0, i;
    for (i = 0; i < n; i++) { sx += x[i]; sy += y[i]; sxx += x[i] * x[i]; sxy += x[i] * y[i]; }
    var a = (n * sxy - sx * sy) / (n * sxx - sx * sx), b = (sy - a * sx) / n;
    return { a: a, b: b };
  }
  var core = { SCHEMES: SCHEMES, rk4: rk4, simulate: simulate, arrhenius: arrhenius, linfit: linfit, setRef: function (x) { ref = x; }, Rgas: Rgas };
  if (typeof module !== 'undefined' && module.exports) { module.exports = core; return; }
  root.OlKin = core;
  if (typeof document === 'undefined') return;

  // ---------- интерфейс ----------
  var $ = function (id) { return document.getElementById(id); };
  var COL = { A: '#2f6fde', B: '#e0453a', C: '#1a8a4a', P: '#8e44ad', S: '#2f6fde', ES: '#e08a00' };
  var scheme = 'first', traj = null, tcur = 0, tmax = 10, linMode = 'ln', runs = [], charts = {};
  var N = 600;
  function fmt(x, d) { return (isFinite(x) ? x.toFixed(d) : '—').replace('.', ','); }
  function html(s) { return String(s).replace(/[&<>]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]; }); }
  function num(id, def) { var v = parseFloat(String($(id).value).replace(',', '.')); return isFinite(v) ? v : def; }
  function sci(x) { if (!isFinite(x)) return '—'; if (x === 0) return '0'; if (Math.abs(x) >= 0.001 && Math.abs(x) < 10000) return fmt(x, Math.abs(x) >= 100 ? 1 : Math.abs(x) >= 1 ? 3 : 4); var m = x.toExponential(2).replace('+', '').split('e'); return m[0].replace('.', ',') + '·10' + String(+m[1]).replace('-', '−').replace(/\d/g, function (c) { return '⁰¹²³⁴⁵⁶⁷⁸⁹'[+c]; }); }

  var FIELDS = {
    zero: [['A', '[A]₀, моль/л', 1], ['k', 'k, моль/(л·время)', 0.05]],
    first: [['A', '[A]₀, моль/л', 1], ['k', 'k, 1/время', 0.2]],
    second: [['A', '[A]₀, моль/л', 1], ['k', 'k, л/(моль·время)', 0.2]],
    secondAB: [['A', '[A]₀, моль/л', 1], ['B', '[B]₀, моль/л', 0.6], ['k', 'k, л/(моль·время)', 0.3]],
    rev: [['A', '[A]₀, моль/л', 1], ['B', '[B]₀, моль/л', 0], ['k1', 'k₁, 1/время', 0.3], ['k2', 'k₋₁, 1/время', 0.1]],
    consec: [['A', '[A]₀, моль/л', 1], ['k1', 'k₁, 1/время', 0.4], ['k2', 'k₂, 1/время', 0.15]],
    parallel: [['A', '[A]₀, моль/л', 1], ['k1', 'k₁ (A → B), 1/время', 0.3], ['k2', 'k₂ (A → C), 1/время', 0.1]],
    mm: [['S', '[S]₀, моль/л', 1], ['E', '[E]₀, моль/л', 0.02], ['k1', 'k₁, л/(моль·время)', 10], ['km1', 'k₋₁, 1/время', 1], ['k2', 'k₂ (кат.), 1/время', 2]]
  };
  function buildFields() {
    $('fields').innerHTML = FIELDS[scheme].map(function (f) { return '<div class="kf"><label for="p_' + f[0] + '">' + f[1] + '</label><input id="p_' + f[0] + '" type="text" inputmode="decimal" value="' + String(f[2]).replace('.', ',') + '"></div>'; }).join('') +
      '<div class="kf"><label for="p_tmax">Время наблюдения</label><input id="p_tmax" type="text" inputmode="decimal" value="' + String(tmax).replace('.', ',') + '"></div>';
    $('fields').oninput = function () { recompute(); };
  }
  function params() {
    var p = {}; FIELDS[scheme].forEach(function (f) { p[f[0]] = Math.max(0, num('p_' + f[0], f[2])); });
    return p;
  }
  // Аррениус: k(T) = A·exp(−Ea/RT); если включено — константы схемы масштабируются отношением k(T)/k(T₀)
  function applyArrhenius(p) {
    if (!$('arrOn').checked) return p;
    var Ea = num('arrEa', 50), T = num('arrT', 298), T0 = num('arrT0', 298);
    if (T <= 0 || T0 <= 0) return p;
    var ratio = Math.exp(-Ea / Rgas() * (1 / T - 1 / T0)), q = Object.assign({}, p);
    ['k', 'k1', 'k2', 'km1'].forEach(function (k) { if (q[k] != null) q[k] = q[k] * ratio; });
    $('arrOut').textContent = 'k(T)/k(T₀) = ' + sci(ratio) + ' (T = ' + fmt(T, 1) + ' K, T₀ = ' + fmt(T0, 1) + ' K, Ea = ' + fmt(Ea, 1) + ' кДж/моль). Множитель применяется ко всем константам скорости схемы.';
    return q;
  }

  function recompute() {
    var p = params(); tmax = Math.max(0.01, num('p_tmax', 10)); p = applyArrhenius(p);
    traj = simulate(scheme, p, tmax, N); traj.p = p;
    if (tcur > tmax) tcur = tmax;
    $('tRange').max = tmax; $('tRange').step = tmax / 400;
    drawMain(); drawLin(); updateCursor(); info();
  }
  function idx(t) { return Math.max(0, Math.min(N, Math.round(t / tmax * N))); }

  var cursorPlugin = { id: 'kinCursor', afterDraw: function (c) {
    if (!traj) return; var xs = c.scales.x, ys = c.scales.y, x = xs.getPixelForValue(tcur), g = c.ctx;
    g.save(); g.beginPath(); g.strokeStyle = (getComputedStyle(document.body).color || '#1d2433'); g.lineWidth = 1.5; g.setLineDash([5, 4]); g.moveTo(x, ys.top); g.lineTo(x, ys.bottom); g.stroke(); g.restore();
  } };
  function mkChart(id, cfg) { if (charts[id]) charts[id].destroy(); charts[id] = new Chart($(id), cfg); return charts[id]; }
  function baseOpts(xl, yl) { var grid = 'rgba(128,128,128,.25)'; return { responsive: true, maintainAspectRatio: false, animation: false, parsing: false, scales: { x: { type: 'linear', title: { display: true, text: xl }, grid: { color: grid } }, y: { title: { display: true, text: yl }, grid: { color: grid } } }, plugins: { legend: { labels: { boxWidth: 14 } }, tooltip: { enabled: false } } }; }

  function halfLife() { // время, когда [A] (или [S]) падает вдвое от начального
    var s = SCHEMES[scheme], i0 = s.sp.indexOf(scheme === 'mm' ? 'S' : 'A'); if (i0 < 0) return null;
    var c0 = traj.y[0][i0]; if (!(c0 > 0)) return null;
    for (var i = 1; i <= N; i++) { if (traj.y[i][i0] <= c0 / 2) { var a = traj.y[i - 1][i0], b = traj.y[i][i0]; var f = (a - c0 / 2) / (a - b || 1); return traj.t[i - 1] + f * (traj.t[i] - traj.t[i - 1]); } }
    return null;
  }
  function drawMain() {
    Chart.defaults.color = getComputedStyle(document.body).color; Chart.defaults.font.size = 12;
    var ds = traj.sp.map(function (nm, i) { return { label: nm, data: traj.t.map(function (t, j) { return { x: t, y: traj.y[j][i] }; }), borderColor: COL[nm] || '#555', borderWidth: 2.2, pointRadius: 0 }; });
    var th = halfLife();
    if (th != null) ds.push({ label: 't½', data: [{ x: th, y: 0 }, { x: th, y: Math.max.apply(null, traj.y[0]) }], borderColor: 'rgba(120,130,150,.9)', borderDash: [4, 4], borderWidth: 1.3, pointRadius: 0 });
    var o = baseOpts('время t', 'концентрация, моль/л'); o.scales.y.min = 0;
    mkChart('chart', { type: 'line', data: { datasets: ds }, plugins: [cursorPlugin], options: o });
    // скорость
    var v = [], s = SCHEMES[scheme], f = s.deriv(traj.p), i0 = traj.sp.indexOf(scheme === 'mm' ? 'S' : 'A');
    for (var i = 0; i <= N; i++) { var d = f(traj.y[i]); v.push({ x: traj.t[i], y: scheme === 'mm' ? d[2] : -d[i0] }); }
    var ov = baseOpts('время t', scheme === 'mm' ? 'v = d[P]/dt' : 'v = −d[' + traj.sp[i0] + ']/dt'); ov.scales.y.min = 0;
    mkChart('chartV', { type: 'line', data: { datasets: [{ label: 'v(t)', data: v, borderColor: '#c0392b', borderWidth: 2.2, pointRadius: 0 }] }, plugins: [cursorPlugin], options: ov });
  }
  function drawLin() {
    var i0 = traj.sp.indexOf(scheme === 'mm' ? 'S' : 'A'), pts = [], i;
    for (i = 0; i <= N; i += 3) { var c = traj.y[i][i0]; if (c <= 1e-9) continue; pts.push({ x: traj.t[i], y: linMode === 'ln' ? Math.log(c) : linMode === 'inv' ? 1 / c : c }); }
    var yl = linMode === 'ln' ? 'ln[A]' : linMode === 'inv' ? '1/[A]' : '[A]';
    var fit = linfit(pts.map(function (p) { return p.x; }), pts.map(function (p) { return p.y; }));
    var ds = [{ label: yl, data: pts, showLine: false, pointRadius: 2, pointBackgroundColor: '#2f6fde' }];
    if (pts.length > 2) ds.push({ label: 'прямая: наклон ' + fmt(fit.a, 4), data: [{ x: pts[0].x, y: fit.a * pts[0].x + fit.b }, { x: pts[pts.length - 1].x, y: fit.a * pts[pts.length - 1].x + fit.b }], borderColor: '#e0453a', borderWidth: 1.6, pointRadius: 0 });
    mkChart('chartLin', { type: 'line', data: { datasets: ds }, options: baseOpts('время t', yl) });
    $('linNote').textContent = 'Прямая получается для: [A] от t — нулевой порядок (наклон −k); ln[A] от t — первый порядок (наклон −k); 1/[A] от t — второй порядок (наклон k для 2A → P). Сейчас наклон ' + fmt(fit.a, 4) + '.';
  }
  function info() {
    var th = halfLife(), s = SCHEMES[scheme], t = '';
    t += th != null ? 'Период полупревращения t½ ≈ <b>' + fmt(th, 3) + '</b>' + (scheme === 'first' ? ' (для первого порядка t½ = ln2/k = ' + fmt(Math.LN2 / traj.p.k, 3) + ', не зависит от [A]₀)' : scheme === 'zero' ? ' (нулевой порядок: t½ = [A]₀/(2k))' : scheme === 'second' ? ' (второй порядок: t½ = 1/(2k[A]₀))' : '') + '. ' : 'За выбранное время концентрация не успевает упасть вдвое — увеличьте время наблюдения. ';
    if (s.note) t += s.note;
    if (scheme === 'consec') { var p = traj.p, tm = Math.abs(p.k1 - p.k2) < 1e-12 ? 1 / p.k1 : Math.log(p.k2 / p.k1) / (p.k2 - p.k1); t += 'Максимум [B] при t = ' + fmt(tm, 3) + '.'; }
    if (scheme === 'rev') { var q = traj.p, K = q.k1 / q.k2; t += 'Константа равновесия K = k₁/k₋₁ = ' + fmt(K, 3) + '; равновесие: [B]/[A] = K.'; }
    if (scheme === 'mm') { var m = traj.p, Km = (m.km1 + m.k2) / m.k1; t += 'Kₘ = (k₋₁ + k₂)/k₁ = ' + fmt(Km, 4) + ' моль/л; Vmax = k₂[E]₀ = ' + fmt(m.k2 * m.E, 4) + '.'; }
    if (scheme === 'parallel') { var r = traj.p; t += 'Отношение продуктов [B]/[C] = k₁/k₂ = ' + fmt(r.k1 / r.k2, 3) + ' (постоянно во времени).'; }
    $('info').innerHTML = t;
  }
  function updateCursor() {
    var i = idx(tcur); tcur = traj.t[i]; $('tRange').value = tcur; $('tOut').textContent = fmt(tcur, 2);
    var s = SCHEMES[scheme], f = s.deriv(traj.p), d = f(traj.y[i]), i0 = traj.sp.indexOf(scheme === 'mm' ? 'S' : 'A');
    $('vals').innerHTML = traj.sp.map(function (nm, j) { return '<div class="frow"><span class="sw" style="background:' + (COL[nm] || '#555') + '"></span><span class="fn">' + nm + '</span><span class="fv">' + fmt(traj.y[i][j], 4) + ' моль/л</span></div>'; }).join('') +
      '<div class="frow"><span class="sw" style="background:#c0392b"></span><span class="fn">v</span><span class="fv">' + sci(scheme === 'mm' ? d[2] : -d[i0]) + '</span></div>';
    Object.keys(charts).forEach(function (k) { if (k !== 'chartLin' && k !== 'chartRuns') charts[k].draw(); });
  }

  // ---------- метод начальных скоростей ----------
  function runV0(c0) { // начальная скорость по A: численно, малый шаг
    var p = params(); p = applyArrhenius(p); var key = SCHEMES[scheme].c0[0]; p[key] = c0;
    if (scheme === 'secondAB') { /* B фиксирован */ }
    var s = SCHEMES[scheme], y = s.sp.map(function (nm) { return s.c0.indexOf(nm) >= 0 ? p[nm] : 0; }); if (scheme === 'mm') y = [p.S, 0, 0];
    if (scheme === 'mm') { // начальная скорость после установления ES: v₀ = k₂[E]₀[S]₀/(Kₘ + [S]₀)
      var Km = (p.km1 + p.k2) / p.k1; return p.k2 * p.E * c0 / (Km + c0);
    }
    var d = s.deriv(p)(y), i0 = s.sp.indexOf('A');
    return -d[i0];
  }
  function renderRuns() {
    var tb = $('runsBody');
    tb.innerHTML = runs.map(function (r, i) { return '<tr><td>' + (i + 1) + '</td><td>' + fmt(r.c, 3) + '</td><td>' + sci(r.v) + '</td><td><button type="button" data-del="' + i + '" aria-label="удалить">✕</button></td></tr>'; }).join('');
    var ok = runs.filter(function (r) { return r.c > 0 && r.v > 0; });
    if (ok.length >= 2) {
      var fit = linfit(ok.map(function (r) { return Math.log(r.c); }), ok.map(function (r) { return Math.log(r.v); }));
      $('runsOut').innerHTML = 'По графику lg v₀ от lg C₀: порядок n ≈ <b>' + fmt(fit.a, 2) + '</b>, lg k ≈ ' + fmt(fit.b / Math.LN10, 3) + ' (наклон прямой).';
      var pts = ok.map(function (r) { return { x: Math.log10(r.c), y: Math.log10(r.v) }; });
      var ds = [{ label: 'опыты', data: pts, showLine: false, pointRadius: 5, pointBackgroundColor: '#2f6fde' }];
      var xs = pts.map(function (p) { return p.x; }), x0 = Math.min.apply(null, xs), x1 = Math.max.apply(null, xs);
      ds.push({ label: 'прямая', data: [{ x: x0, y: fit.a * x0 + fit.b / Math.LN10 }, { x: x1, y: fit.a * x1 + fit.b / Math.LN10 }], borderColor: '#e0453a', borderWidth: 1.6, pointRadius: 0 });
      mkChart('chartRuns', { type: 'line', data: { datasets: ds }, options: baseOpts('lg C₀', 'lg v₀') });
    } else $('runsOut').textContent = 'Добавьте хотя бы два опыта с разными C₀.';
  }

  // ---------- Markdown (как на других страницах) ----------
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
          else if (cmd === 'sqrt') { var Rt = arg(x, i); o += '<span class="sq">√<span class="sqb">' + conv(Rt[0]) + '</span></span>'; i = Rt[1]; }
          else if (cmd === 'text' || cmd === 'mathrm') { var T = arg(x, i); o += html(T[0]); i = T[1]; }
          else if (cmd === 'bar') { var Bb = arg(x, i); o += '<span class="ov">' + conv(Bb[0]) + '</span>'; i = Bb[1]; }
          else { o += { cdot: '·', times: '×', pm: '±', sum: 'Σ', mu: 'μ', alpha: 'α', beta: 'β', tau: 'τ', Delta: 'Δ', delta: 'δ', rightarrow: '→', leftrightarrow: '⇌', Rightarrow: '⇒', approx: '≈', ln: 'ln', lg: 'lg', exp: 'exp', ldots: '…', dots: '…', quad: '\u2002\u2002', qquad: '\u2002\u2002\u2002\u2002', left: '', right: '', ',': ',', ';': ' ', ' ': ' ', '!': '', '%': '%' }[cmd] || html(cmd); }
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

  function setScheme(id) {
    scheme = id; $('scheme').value = id; buildFields(); tcur = 0;
    recompute();
    // начальные опыты для метода начальных скоростей
    runs = [0.25, 0.5, 1, 2].map(function (x) { return { c: x, v: 0 }; }); runs.forEach(function (r) { r.v = runV0(r.c); }); renderRuns();
  }
  function init() {
    $('scheme').innerHTML = Object.keys(SCHEMES).map(function (k) { return '<option value="' + k + '">' + SCHEMES[k].name + '</option>'; }).join('');
    $('scheme').onchange = function () { setScheme(this.value); };
    $('arrOn').onchange = function () { $('arrBox').hidden = !this.checked; recompute(); runs.forEach(function (r) { r.v = runV0(r.c); }); renderRuns(); };
    ['arrEa', 'arrT', 'arrT0'].forEach(function (id) { $(id).oninput = function () { recompute(); runs.forEach(function (r) { r.v = runV0(r.c); }); renderRuns(); }; });
    $('tRange').oninput = function () { tcur = +this.value; updateCursor(); };
    var cv = $('chart'), drag = false;
    function fromEvent(e) { var rc = cv.getBoundingClientRect(), ch = charts.chart; if (!ch) return; tcur = Math.max(0, Math.min(tmax, ch.scales.x.getValueForPixel(e.clientX - rc.left))); updateCursor(); }
    cv.addEventListener('pointerdown', function (e) { drag = true; cv.setPointerCapture(e.pointerId); fromEvent(e); });
    cv.addEventListener('pointermove', function (e) { if (drag) fromEvent(e); });
    cv.addEventListener('pointerup', function () { drag = false; }); cv.addEventListener('pointercancel', function () { drag = false; });
    $('linMode').onchange = function () { linMode = this.value; drawLin(); };
    $('btnRun').onclick = function () { var c = num('runC', 1); if (c > 0) { runs.push({ c: c, v: runV0(c) }); runs.sort(function (a, b) { return a.c - b.c; }); renderRuns(); } };
    $('runsBody').onclick = function (e) { var b = e.target.closest('button'); if (b) { runs.splice(+b.getAttribute('data-del'), 1); renderRuns(); } };
    $('fields').addEventListener('change', function () { runs.forEach(function (r) { r.v = runV0(r.c); }); renderRuns(); });
    var q = new URLSearchParams(location.search);
    setScheme(SCHEMES[q.get('s')] ? q.get('s') : 'first');
    fetch('content/kinetics-theory.md' + (SITE.ver ? '?v=' + SITE.ver : '')).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.text(); }).then(function (t) { $('theoryBody').innerHTML = mdToHtml(t); }).catch(function (e) { $('theoryBody').innerHTML = '<p class="hint">Не удалось загрузить теорию: ' + html(e.message) + '</p>'; });
  }
  SITE.json('data/reference.json').then(function (r) { ref = r; init(); }).catch(function (e) { document.querySelector('main').insertAdjacentHTML('afterbegin', '<p class="warn">Ошибка загрузки справочника: ' + html(e.message) + '</p>'); console.error(e); });
  // T-24: перерисовка при смене темы
  if (typeof document !== 'undefined') document.addEventListener('themechange', function () { if (charts && Object.keys(charts).length) { drawMain(); drawLin(); } });
})(typeof window !== 'undefined' ? window : this);
