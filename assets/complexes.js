/* Распределение комплексных форм MLn (Chart.js). Данные: data/reference.json — Kstab.* (ступенчатые константы устойчивости, S-pub-stab)
   и Kinst.* (памятки: общая константа нестойкости комплекса MLn, т.е. βn = 1/Kнест). Ядро без DOM экспортируется в Node (tools/test-complexes.mjs). */
(function (root) {
  'use strict';
  var ref = null;

  // ---------- ядро ----------
  // доли форм α0…αn (αi = [MLi]/C_M) при свободном лиганде [L] = l; beta — массив β1…βn (β0 = 1)
  function alphas(beta, l) {
    var t = [1], s = 1, i;
    for (i = 0; i < beta.length; i++) { t.push(beta[i] * Math.pow(l, i + 1)); }
    var mx = Math.max.apply(null, t); t = t.map(function (x) { return x / mx; });
    t.forEach(function (x) { s += x; }); s -= 1;
    return t.map(function (x) { return x / s; });
  }
  function nbar(beta, l) { var a = alphas(beta, l), s = 0; a.forEach(function (x, i) { s += i * x; }); return s; }
  // баланс масс: C_L = [L] + n̄·C_M. Решаем относительно [L] делением отрезка по логарифму (функция монотонна)
  function solveFreeL(beta, CM, CL) {
    if (CL <= 0) return 0;
    var f = function (l) { return l + nbar(beta, l) * CM - CL; };
    var lo = 1e-30, hi = CL + 1e-30, i;
    if (f(hi) < 0) hi = CL * 10 + 1;
    for (i = 0; i < 300; i++) { var mid = Math.sqrt(lo * hi); if (f(mid) > 0) hi = mid; else lo = mid; if (hi / lo < 1 + 1e-13) break; }
    return Math.sqrt(lo * hi);
  }

  var SUB = { '₀': '0', '₁': '1', '₂': '2', '₃': '3', '₄': '4', '₅': '5', '₆': '6', '₇': '7', '₈': '8', '₉': '9' };
  var SUPC = { '⁺': '+', '⁻': '-', '⁰': '0', '¹': '1', '²': '2', '³': '3', '⁴': '4', '⁵': '5', '⁶': '6', '⁷': '7', '⁸': '8', '⁹': '9' };
  var SUBC = '₀₁₂₃₄₅₆₇₈₉', SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
  function asc(s) { return String(s).replace(/[₀-₉]/g, function (c) { return SUB[c]; }).replace(/[⁺⁻⁰¹²³⁴⁵⁶⁷⁸⁹]/g, function (c) { return SUPC[c]; }); }
  function sub(n) { return n > 1 ? String(n).replace(/\d/g, function (c) { return SUBC[+c]; }) : ''; }
  function chargeStr(q) { if (!q) return ''; var a = Math.abs(q); return (a > 1 ? String(a).replace(/\d/g, function (c) { return SUP[+c]; }) : '') + (q > 0 ? '⁺' : '⁻'); }
  // формула вида Ag(NH3)2+ или HgCl42- → {M, lig, n, q}
  function parseFormula(f) {
    var m = /^([A-Z][a-z]?)(\([^)]+\)|[A-Z][A-Za-z]*)(\d*)([+-])$/.exec(f); if (!m) return null;
    // цифры перед знаком: последняя — величина заряда, если их две (HgCl42- → n = 4, заряд 2−); одна цифра — число лигандов (Ag(NH3)2+ → n = 2, заряд 1+)
    var dg = m[3], n = 1, qn = 1;
    if (dg.length === 1) n = +dg; else if (dg.length >= 2) { n = +dg.slice(0, -1); qn = +dg.slice(-1); }
    var q = (m[4] === '+' ? 1 : -1) * qn;
    return { M: m[1], lig: m[2].replace(/[()]/g, ''), n: n, q: q };
  }
  var LCHARGE = { 'NH3': 0, 'CN': -1, 'SCN': -1, 'Cl': -1, 'Br': -1, 'I': -1, 'F': -1, 'OH': -1, 'S2O3': -2, 'SO4': -2, 'SO3': -2, 'CH3COO': -1, 'C2O4': -2 };
  var LTEXT = { 'NH3': 'NH₃', 'CN': 'CN⁻', 'SCN': 'SCN⁻', 'Cl': 'Cl⁻', 'Br': 'Br⁻', 'I': 'I⁻', 'F': 'F⁻', 'OH': 'OH⁻', 'S2O3': 'S₂O₃²⁻', 'SO4': 'SO₄²⁻', 'SO3': 'SO₃²⁻', 'CH3COO': 'CH₃COO⁻', 'C2O4': 'C₂O₄²⁻' };
  function ligText(l) { return LTEXT[l] || l.replace(/(\d)/g, function (c) { return SUBC[+c]; }); }
  function ligIn(l) { var t = ligText(l).replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]*[⁻⁺]+$/, ''); return /\d/.test(l) || t.length > 3 ? '(' + t + ')' : t; }

  // системы: [{id, M, L, label, beta:[β1..βn], known:[номера известных ступеней], partial, source}]
  function systems(r) {
    var out = [], bySys = {};
    // 1) ступенчатые Kstab.<M-L>.<i>
    Object.keys(r.values).forEach(function (id) {
      var m = /^Kstab\.([A-Za-z]+)-([A-Za-z0-9]+)\.(\d+)$/.exec(id); if (!m) return;
      var key = 'k:' + m[1] + '-' + m[2], s = bySys[key] || (bySys[key] = { id: key, M: m[1], L: m[2], K: {}, src: 'ступенчатые K (опубликованные таблицы)' });
      s.K[+m[3]] = r.values[id].value;
    });
    // 2) Kinst из памяток: общая константа нестойкости MLn → βn = 1/Kнест
    Object.keys(r.values).forEach(function (id) {
      if (id.indexOf('Kinst.') !== 0) return;
      var p = parseFormula(asc(id.slice(6))); if (!p) return;
      var mq = p.q - p.n * (LCHARGE[p.lig] || 0);
      var key = 'm:' + p.M + mq + '-' + p.lig, s = bySys[key] || (bySys[key] = { id: key, M: p.M, Mq: mq, L: p.lig, B: {}, src: 'памятки: общие Kнест' });
      s.B[p.n] = 1 / r.values[id].value;
    });
    Object.keys(bySys).forEach(function (key) {
      var s = bySys[key], beta = [], known = [], i, n;
      if (s.K) {
        n = Math.max.apply(null, Object.keys(s.K).map(Number)); var b = 1;
        for (i = 1; i <= n; i++) { if (s.K[i] == null) break; b *= s.K[i]; beta.push(b); known.push(i); }
        var mm = { Ag: 1, Cu: 2, Zn: 2, Ni: 2, Cd: 2 }[s.M] || 2;
        out.push({ id: key, M: s.M, Mq: mm, L: s.L, beta: beta, known: known, partial: false, src: s.src });
      } else {
        n = Math.max.apply(null, Object.keys(s.B).map(Number));
        for (i = 1; i <= n; i++) { if (s.B[i] != null) { beta.push(s.B[i]); known.push(i); } else { beta.push(null); } }
        var partial = known.length < n;
        out.push({ id: key, M: s.M, Mq: s.Mq, L: s.L, beta: beta, known: known, partial: partial, src: s.src });
      }
    });
    out.forEach(function (s) {
      s.label = s.M + chargeStr(s.Mq) + ' – ' + ligText(s.L) + (s.id[0] === 'k' ? ' (ступенчатые)' : '') + (s.partial ? ' (не все ступени)' : '');
      s.forms = [s.M + chargeStr(s.Mq)];
      for (var i = 1; i <= s.beta.length; i++) s.forms.push(s.M + ligIn(s.L) + sub(i) + chargeStr(s.Mq + i * (LCHARGE[s.L] || 0)));
    });
    out.sort(function (a, b) { return (a.id[0] === 'k' ? 0 : 1) - (b.id[0] === 'k' ? 0 : 1) || a.label.localeCompare(b.label, 'ru'); });
    return out;
  }

  var core = { alphas: alphas, nbar: nbar, solveFreeL: solveFreeL, systems: systems, parseFormula: parseFormula, setRef: function (x) { ref = x; } };
  if (typeof module !== 'undefined' && module.exports) { module.exports = core; return; }
  root.OlComplex = core;
  if (typeof document === 'undefined') return;

  // ---------- интерфейс ----------
  var $ = function (id) { return document.getElementById(id); };
  var COL = ['#2f6fde', '#e0453a', '#1a8a4a', '#e08a00', '#8e44ad', '#00838f', '#c2185b'];
  var sysList = [], cur = null, chart = null, mode = 'a', xAxis = 'pL', logY = false, cursor = 3, CM = 0.01, CL = 0.04, custom = false;
  function fmt(x, d) { return x.toFixed(d).replace('.', ','); }
  function html(s) { return String(s).replace(/[&<>]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]; }); }
  function chem(s) { return html(s).replace(/([A-Za-zα-ωΑ-Ω)\]])(\d+)/g, '$1'); }
  function sci(x) { if (x === 0) return '0'; if (x >= 0.001 && x < 10000) return fmt(x, x >= 100 ? 1 : x >= 1 ? 3 : 4); var m = x.toExponential(2).replace('+', '').split('e'); return m[0].replace('.', ',') + '·10' + String(+m[1]).replace('-', '−').replace(/\d/g, function (c) { return '⁰¹²³⁴⁵⁶⁷⁸⁹'[+c]; }); }
  function pct(a) { return a >= 0.001 ? fmt(a * 100, a >= 0.1 ? 1 : 2) + ' %' : fmt(a * 100, 3) + ' %'; }

  // эффективные β: для систем с пропущенными ступенями неизвестные формы не учитываются (β = 0)
  function betaOf(s) { return s.beta.map(function (b) { return b == null ? 0 : b; }); }
  function xrange() { // диапазон по lg[L] / pL
    var b = betaOf(cur), lg = b.filter(function (x) { return x > 0; }).map(function (x) { return Math.log10(x); });
    var lo = lg.length ? -Math.max.apply(null, lg) - 3 : -8, hi = lg.length ? -Math.min.apply(null, lg) + 3 : 2;
    lo = Math.max(lo, -25); hi = Math.min(hi, 5); if (hi - lo < 6) { hi = lo + 6; }
    return [Math.floor(lo), Math.ceil(hi)];
  }

  function fillSelect() {
    var o = function (s) { return '<option value="' + html(s.id) + '">' + html(s.label) + '</option>'; };
    var a = sysList.filter(function (s) { return s.id[0] === 'k'; }), b = sysList.filter(function (s) { return s.id[0] === 'm'; });
    $('sys').innerHTML = '<optgroup label="Ступенчатые константы (полные ряды)">' + a.map(o).join('') + '</optgroup><optgroup label="Из памяток (общие Kнест)">' + b.map(o).join('') + '</optgroup><option value="__custom">Свои константы…</option>';
  }
  function makeCustom(txt, kind) {
    var p = String(txt).split(/[;\s]+/).filter(Boolean).map(function (x) { return parseFloat(x.replace(',', '.')); }).filter(isFinite).slice(0, 6);
    if (!p.length) p = [3, 3];
    var beta = [], b = 1;
    p.forEach(function (v) { var k = kind === 'kd' ? 1 / v : Math.pow(10, v); b *= k; beta.push(b); });
    var forms = ['M']; for (var i = 1; i <= beta.length; i++) forms.push('ML' + sub(i));
    return { id: '__custom', M: 'M', Mq: 0, L: 'L', label: 'свои константы', beta: beta, known: beta.map(function (x, i) { return i + 1; }), partial: false, forms: forms, src: 'введено вручную', custom: true, inp: p, kind: kind };
  }
  function choose(id) {
    custom = id === '__custom'; $('customBox').hidden = !custom;
    if (custom) cur = makeCustom($('customK').value, $('customKind').value);
    else cur = sysList.filter(function (s) { return s.id === id; })[0] || sysList[0];
    $('sys').value = custom ? '__custom' : cur.id;
    var xr = xrange(); cursor = Math.max(-xr[1], Math.min(-xr[0], cursor)); // cursor хранит pL
    render();
  }
  function render() {
    var b = betaOf(cur), lg = [];
    b.forEach(function (x, i) { if (cur.beta[i] != null) lg.push('lg β' + '<sub>' + (i + 1) + '</sub> = ' + fmt(Math.log10(x), 2)); });
    $('info').innerHTML = '<b>' + html(cur.label) + '</b>. ' + lg.join('; ') + '. Источник: ' + html(cur.src) + '.' +
      (cur.partial ? ' <span class="warn">В справочнике есть только общие Kнест для форм ' + cur.known.map(function (i) { return cur.forms[i]; }).join(', ') + '; промежуточные формы с неизвестными константами не показаны, поэтому кривые приблизительные.</span>' : '');
    drawChart(); updateCursor();
  }

  var cursorPlugin = { id: 'cxCursor', afterDraw: function (c) {
    if (mode !== 'a' && mode !== 'b') return;
    var xs = c.scales.x, ys = c.scales.y, xv = mode === 'a' ? (xAxis === 'pL' ? cursor : -cursor) : cursorScan, x = xs.getPixelForValue(xv), g = c.ctx;
    if (xv < xs.min || xv > xs.max) return;
    g.save(); g.beginPath(); g.strokeStyle = (getComputedStyle(document.body).color || '#1d2433'); g.lineWidth = 1.5; g.setLineDash([5, 4]); g.moveTo(x, ys.top); g.lineTo(x, ys.bottom); g.stroke();
    g.setLineDash([]); g.fillStyle = (getComputedStyle(document.body).color || '#1d2433'); g.beginPath(); g.moveTo(x - 7, ys.top - 1); g.lineTo(x + 7, ys.top - 1); g.lineTo(x, ys.top + 8); g.fill(); g.restore();
  } };
  var cursorScan = 0;

  function drawChart() {
    if (!window.Chart) { $('chNote').textContent = 'Chart.js не загрузился'; return; }
    if (chart) chart.destroy();
    var b = betaOf(cur), n = b.length, ds = [], i, ink = getComputedStyle(document.body).color, grid = 'rgba(128,128,128,.25)', xr, xlabel;
    Chart.defaults.color = ink; Chart.defaults.font.size = 12;
    var series = []; for (i = 0; i <= n; i++) series.push([]);
    if (mode === 'a') {
      xr = xrange();
      for (var t = xr[0]; t <= xr[1] + 1e-9; t += (xr[1] - xr[0]) / 280) { var lgL = t, a = alphas(b, Math.pow(10, lgL)); for (i = 0; i <= n; i++) series[i].push({ x: xAxis === 'pL' ? -lgL : lgL, y: logY ? Math.max(a[i], 1e-6) : a[i] }); }
      xlabel = xAxis === 'pL' ? 'pL = −lg[L] (свободный лиганд)' : 'lg[L] (свободный лиганд)';
    } else {
      var maxCL = Math.max(CM * (n + 2), 1e-6) * 1.0; cursorScan = CL;
      for (var c = 0; c <= maxCL + 1e-12; c += maxCL / 200) { var lf = solveFreeL(b, CM, c), a2 = alphas(b, lf); for (i = 0; i <= n; i++) series[i].push({ x: c, y: logY ? Math.max(a2[i], 1e-6) : a2[i] }); }
      xlabel = 'C(L), моль/л  (C(M) = ' + sci(CM) + ')';
    }
    series.forEach(function (d, i) { if (cur.beta[i - 1] === null) return; ds.push({ label: cur.forms[i], data: d, borderColor: COL[i % COL.length], backgroundColor: COL[i % COL.length], borderWidth: 2.2, pointRadius: 0 }); });
    var xa = mode === 'a' && xAxis === 'pL';
    chart = new Chart($('chart'), { type: 'line', data: { datasets: ds }, plugins: [cursorPlugin], options: { responsive: true, maintainAspectRatio: false, animation: false, parsing: false,
      scales: { x: Object.assign({ type: 'linear', title: { display: true, text: xlabel }, grid: { color: grid } }, mode === 'a' ? (xa ? { min: -xr[1], max: -xr[0] } : { min: xr[0], max: xr[1] }) : { min: 0 }),
        y: logY ? { type: 'logarithmic', min: 1e-4, max: 1, title: { display: true, text: 'α (логарифм)' }, grid: { color: grid } } : { min: 0, max: 1, title: { display: true, text: 'α (доля формы)' }, grid: { color: grid } } },
      plugins: { legend: { labels: { boxWidth: 14 } }, tooltip: { enabled: false } } } });
  }

  function updateCursor() {
    var b = betaOf(cur), n = b.length, a, l, extra = '';
    if (mode === 'a') {
      l = Math.pow(10, -cursor); a = alphas(b, l);
      $('curLabel').textContent = 'pL'; $('curOut').textContent = fmt(cursor, 2);
      extra = 'Свободный лиганд [L] = ' + sci(l) + ' моль/л (lg[L] = ' + fmt(-cursor, 2) + ').';
    } else {
      l = solveFreeL(b, CM, CL); a = alphas(b, l); cursorScan = CL;
      $('curLabel').textContent = 'C(L)'; $('curOut').textContent = sci(CL);
      extra = 'C(M) = ' + sci(CM) + ' моль/л, C(L) = ' + sci(CL) + ' моль/л → свободный [L] = ' + sci(l) + ' моль/л, n̄ = ' + fmt(nbar(b, l), 3) + '. Концентрации: ';
      extra += a.map(function (x, i) { return cur.beta[i - 1] === null ? '' : chem(cur.forms[i]) + ' ' + sci(x * CM); }).filter(Boolean).join('; ') + ' моль/л.';
    }
    var best = -1; a.forEach(function (x, i) { if (cur.beta[i - 1] !== null && (best < 0 || x > a[best])) best = i; });
    $('forms').innerHTML = a.map(function (x, i) { if (cur.beta[i - 1] === null) return ''; return '<div class="frow' + (i === best ? ' dom' : '') + '"><span class="sw" style="background:' + COL[i % COL.length] + '"></span><span class="fn">' + chem(cur.forms[i]) + '</span><span class="fv">α<sub>' + i + '</sub> = ' + (x < 0.0001 && x > 0 ? x.toExponential(1).replace('.', ',') : fmt(x, 4)) + '</span><span class="fp">' + pct(x) + '</span></div>'; }).join('');
    $('dom').innerHTML = html(extra).replace(/&lt;sub&gt;/g, '') + ' Преобладает <b>' + chem(cur.forms[best]) + '</b> (' + pct(a[best]) + ').';
    if (chart) chart.draw();
  }
  function setCursor(v) { var xr = xrange(); cursor = Math.max((xAxis === 'pL' ? -xr[1] : xr[0]), Math.min(xAxis === 'pL' ? -xr[0] : xr[1], Math.round(v * 100) / 100)); syncRange(); updateCursor(); }
  function syncRange() {
    var r = $('curRange');
    if (mode === 'a') { var xr = xrange(); if (xAxis === 'pL') { r.min = -xr[1]; r.max = -xr[0]; } else { r.min = xr[0]; r.max = xr[1]; } r.step = 0.01; r.value = xAxis === 'pL' ? cursor : -cursor; }
    else { var mx = Math.max(CM * (cur.beta.length + 2), 1e-6); r.min = 0; r.max = mx; r.step = mx / 400; r.value = CL; }
  }

  function bindDrag() {
    var cv = $('chart'), drag = false;
    function fromEvent(e) { if (!chart) return; var rc = cv.getBoundingClientRect(), xv = chart.scales.x.getValueForPixel(e.clientX - rc.left);
      if (mode === 'a') setCursor(xAxis === 'pL' ? xv : -xv); else { CL = Math.max(0, xv); $('clIn').value = +CL.toPrecision(3); syncRange(); updateCursor(); } }
    cv.addEventListener('pointerdown', function (e) { drag = true; cv.setPointerCapture(e.pointerId); fromEvent(e); });
    cv.addEventListener('pointermove', function (e) { if (drag) fromEvent(e); });
    cv.addEventListener('pointerup', function () { drag = false; }); cv.addEventListener('pointercancel', function () { drag = false; });
  }
  function setMode(m) {
    mode = m; [].forEach.call($('modes').children, function (b) { b.classList.toggle('on', b.getAttribute('data-m') === m); });
    $('modeA').hidden = m !== 'a'; $('modeB').hidden = m !== 'b';
    $('curRange').setAttribute('aria-label', m === 'a' ? 'курсор' : 'C(L)');
    drawChart(); syncRange(); updateCursor();
  }

  // ---------- Markdown (как на страницах статистики и α-долей) ----------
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
          else { o += { cdot: '·', times: '×', pm: '±', sum: 'Σ', mu: 'μ', alpha: 'α', beta: 'β', ldots: '…', dots: '…', quad: '\u2002\u2002', qquad: '\u2002\u2002\u2002\u2002', left: '', right: '', ',': ',', ';': ' ', ' ': ' ', '!': '', '%': '%' }[cmd] || html(cmd); }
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
    sysList = systems(ref); fillSelect();
    $('sys').onchange = function () { choose(this.value); };
    $('customK').onchange = $('customKind').onchange = function () { cur = makeCustom($('customK').value, $('customKind').value); render(); syncRange(); };
    $('modes').onclick = function (e) { var b = e.target.closest('button'); if (b) setMode(b.getAttribute('data-m')); };
    $('xAxis').onchange = function () { xAxis = this.value; drawChart(); syncRange(); updateCursor(); };
    $('logY').onchange = function () { logY = this.checked; drawChart(); };
    $('curRange').oninput = function () { if (mode === 'a') setCursor(+this.value); else { CL = +this.value; $('clIn').value = +CL.toPrecision(3); updateCursor(); } };
    function readB() { var m = parseFloat($('cmIn').value.replace(',', '.')), l = parseFloat($('clIn').value.replace(',', '.')); if (m > 0) CM = m; if (l >= 0) CL = l; drawChart(); syncRange(); updateCursor(); }
    $('cmIn').onchange = readB; $('clIn').onchange = readB;
    bindDrag();
    var q = new URLSearchParams(location.search);
    choose(q.get('s') || 'k:Cu-NH3'); setMode('a');
    fetch('content/complexes-theory.md' + (SITE.ver ? '?v=' + SITE.ver : '')).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.text(); }).then(function (t) { $('theoryBody').innerHTML = mdToHtml(t); }).catch(function (e) { $('theoryBody').innerHTML = '<p class="hint">Не удалось загрузить теорию: ' + html(e.message) + '</p>'; });
  }
  SITE.json('data/reference.json').then(function (r) { ref = r; init(); }).catch(function (e) { document.querySelector('main').insertAdjacentHTML('afterbegin', '<p class="warn">Ошибка загрузки справочника: ' + html(e.message) + '</p>'); console.error(e); });
  // T-24: перерисовка при смене темы
  if (typeof document !== 'undefined') document.addEventListener('themechange', function () { if (chart) drawChart(); });
})(typeof window !== 'undefined' ? window : this);
