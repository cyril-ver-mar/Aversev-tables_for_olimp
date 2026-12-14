/* α-доли форм кислот и оснований от pH (Chart.js). Константы Kдисс берутся из data/reference.json (ключи Ka.*, Kb.*, const.Kw).
   Ядро (без DOM) экспортируется в Node для tools/test-alpha.mjs. */
(function (root) {
  'use strict';
  var ref = null;
  function val(id) { var v = ref && ref.values[id]; if (!v) throw new Error('нет в справочнике: ' + id); return v.value; }

  // ---------- ядро ----------
  // доли форм α0…αn (αi — форма, потерявшая i протонов) при [H+] = h; K — массив Ka1…Kan
  function alphas(K, h) {
    var n = K.length, terms = [], t = Math.pow(h, n), i;
    terms.push(t);
    for (i = 0; i < n; i++) { t = t / h * K[i]; terms.push(t); }
    var mx = Math.max.apply(null, terms), s = 0; terms = terms.map(function (x) { return x / mx; });
    terms.forEach(function (x) { s += x; });
    return terms.map(function (x) { return x / s; });
  }
  function pKa(K) { return K.map(function (k) { return -Math.log10(k); }); }

  // список веществ: склеиваем ступени по стрелке «A → B» в названиях; основания переводим в сопряжённую кислоту
  function substances(r) {
    var steps = [], byLeft = {}, out = [], used = {}, kw = r.values['const.Kw'].value;
    Object.keys(r.values).forEach(function (id) {
      if (id.indexOf('Ka.') !== 0) return;
      var m = /^Kдисс\s+(.+?)\s*→\s*(.+)$/.exec(r.values[id].name); if (!m) return;
      var st = { id: id, left: m[1].trim(), right: m[2].replace(/\s*\([^)]*\)\s*$/, '').trim(), K: r.values[id].value }; steps.push(st); byLeft[st.left] = st;
    });
    var rights = {}; steps.forEach(function (s) { rights[s.right] = 1; });
    steps.forEach(function (s) {
      if (rights[s.left]) return; // не начало цепочки
      var chain = [s], forms = [s.left], cur = s;
      while (byLeft[cur.right] && chain.length < 6) { cur = byLeft[cur.right]; chain.push(cur); forms.push(cur.left); }
      forms.push(cur.right);
      out.push({ id: s.id, name: s.left, forms: forms, K: chain.map(function (c) { return c.K; }), ids: chain.map(function (c) { return c.id; }), kind: 'acid' });
    });
    Object.keys(r.values).forEach(function (id) {
      if (id.indexOf('Kb.') !== 0) return;
      var nm = r.values[id].name.replace(/^Kосн\s+/, '').trim(), conj = { 'NH₃': 'NH₄⁺', 'N₂H₄': 'N₂H₅⁺', 'NH₂OH': 'NH₃OH⁺' }[nm] || (nm + 'H⁺');
      out.push({ id: id, name: nm, forms: [conj, nm], K: [kw / r.values[id].value], ids: [id], kind: 'base', Kb: r.values[id].value });
    });
    return out;
  }

  var core = { alphas: alphas, pKa: pKa, substances: substances, setRef: function (x) { ref = x; } };
  if (typeof module !== 'undefined' && module.exports) { module.exports = core; return; }
  root.OlAlpha = core;
  if (typeof document === 'undefined') return;

  // ---------- интерфейс ----------
  var $ = function (id) { return document.getElementById(id); };
  var COL = ['#2f6fde', '#e0453a', '#1a8a4a', '#e08a00', '#8e44ad', '#00838f', '#c2185b'];
  var subs = [], cur = null, chart = null, ph = 7, logMode = false, custom = false;
  function fmt(x, d) { return x.toFixed(d).replace('.', ','); }
  function html(s) { return String(s).replace(/[&<>]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]; }); }
  function chem(s) { // H2PO4⁻ → H<sub>2</sub>PO<sub>4</sub>⁻
    return html(s).replace(/([A-Za-zα-ωΑ-Ω)\]])(\d+)/g, '$1<sub>$2</sub>');
  }
  function pct(a) { return a >= 0.001 ? fmt(a * 100, a >= 0.1 ? 1 : 2) + ' %' : (a > 0 ? fmt(a * 100, 3) + ' %' : '0 %'); }

  function setUrl() { var q = new URLSearchParams(); if (custom) { q.set('custom', cur.pka.join(',')); } else q.set('s', cur.id); q.set('ph', fmt(ph, 2).replace(',', '.')); history.replaceState(null, '', location.pathname + '?' + q.toString()); }

  function fillSelect() {
    var acids = subs.filter(function (s) { return s.kind === 'acid'; }), bases = subs.filter(function (s) { return s.kind === 'base'; });
    var o = function (s) { return '<option value="' + html(s.id) + '">' + html(s.name) + (s.K.length > 1 ? ' (' + s.K.length + ' ступ.)' : '') + (s.kind === 'base' ? ' (основание)' : '') + '</option>'; };
    $('subs').innerHTML = '<optgroup label="Кислоты">' + acids.map(o).join('') + '</optgroup><optgroup label="Основания">' + bases.map(o).join('') + '</optgroup><option value="__custom">Свои pKa…</option>';
  }
  function choose(id) {
    custom = id === '__custom';
    $('customBox').hidden = !custom;
    if (custom) { if (!cur || !cur.custom) cur = makeCustom($('customPka').value); }
    else cur = subs.filter(function (s) { return s.id === id; })[0] || subs[0];
    $('subs').value = custom ? '__custom' : cur.id;
    render();
  }
  function splitPka(txt) { // ступени разделяются «;» (или пробелом); запятая — десятичный знак. Если «;» нет, а запятых несколько и точек нет — запятая считается разделителем
    var t = String(txt).trim(), parts;
    if (/;/.test(t)) parts = t.split(/[;\s]+/);
    else if (/\s/.test(t)) parts = t.split(/\s+/);
    else if ((t.match(/,/g) || []).length > 1 && !/\./.test(t)) parts = t.split(',');
    else parts = [t];
    return parts.map(function (x) { return x.replace(',', '.'); });
  }
  function makeCustom(txt) {
    var p = splitPka(txt).map(function (x) { return parseFloat(x.replace(',', '.')); }).filter(function (x) { return isFinite(x); }).slice(0, 6);
    if (!p.length) p = [4.76];
    p.sort(function (a, b) { return a - b; });
    var n = p.length, forms = [];
    for (var i = 0; i <= n; i++) { var h = n - i; forms.push((h > 0 ? 'H' + (h > 1 ? h : '') : '') + 'A' + (i > 0 ? (i > 1 ? i + '−' : '−') : '')); }
    return { id: '__custom', name: 'свои pKa', forms: forms, K: p.map(function (x) { return Math.pow(10, -x); }), pka: p, ids: [], kind: 'acid', custom: true };
  }

  function render() {
    var K = cur.K, pk = pKa(K), n = K.length;
    $('info').innerHTML = '<b>' + chem(cur.name) + '</b>' + (cur.kind === 'base' ? ' — основание: показана доля сопряжённой кислоты и основания; pKa сопряжённой кислоты = pKw − pKb = ' + fmt(pk[0], 2) : '') +
      '. pKa: ' + pk.map(function (x, i) { return 'pKa' + (n > 1 ? '<sub>' + (i + 1) + '</sub>' : '') + ' = ' + fmt(x, 2); }).join('; ') + '.';
    drawChart(); updateCursor(); setUrl();
  }

  var cursorPlugin = {
    id: 'phCursor',
    afterDraw: function (c) {
      var xs = c.scales.x, ys = c.scales.y, x = xs.getPixelForValue(ph), g = c.ctx;
      g.save(); g.beginPath(); g.strokeStyle = (getComputedStyle(document.body).color || '#1d2433'); g.lineWidth = 1.5; g.setLineDash([5, 4]); g.moveTo(x, ys.top); g.lineTo(x, ys.bottom); g.stroke();
      g.setLineDash([]); g.fillStyle = (getComputedStyle(document.body).color || '#1d2433'); g.beginPath(); g.moveTo(x - 7, ys.top - 1); g.lineTo(x + 7, ys.top - 1); g.lineTo(x, ys.top + 8); g.fill(); g.restore();
    }
  };
  function drawChart() {
    if (!window.Chart) { $('chNote').textContent = 'Chart.js не загрузился'; return; }
    if (chart) chart.destroy();
    var K = cur.K, n = K.length, pk = pKa(K), pts = [], i, p;
    for (i = 0; i <= n; i++) pts.push([]);
    for (p = 0; p <= 14.0001; p += 0.05) { var a = alphas(K, Math.pow(10, -p)); for (i = 0; i <= n; i++) pts[i].push({ x: +p.toFixed(2), y: logMode ? Math.max(a[i], 1e-6) : a[i] }); }
    var ink = getComputedStyle(document.body).color, grid = 'rgba(128,128,128,.25)';
    Chart.defaults.color = ink; Chart.defaults.font.size = 12;
    var ds = pts.map(function (d, i) { return { label: cur.forms[i], data: d, borderColor: COL[i % COL.length], backgroundColor: COL[i % COL.length], borderWidth: 2.2, pointRadius: 0, tension: 0 }; });
    pk.forEach(function (x, i) { if (x >= 0 && x <= 14) ds.push({ label: 'pKa' + (n > 1 ? (i + 1) : ''), data: [{ x: x, y: logMode ? 1e-6 : 0 }, { x: x, y: logMode ? 1 : 1 }], borderColor: 'rgba(120,130,150,.8)', borderDash: [3, 3], borderWidth: 1.2, pointRadius: 0 }); });
    // точки пересечения соседних форм (α = 0,5)
    pk.forEach(function (x, i) { if (x >= 0 && x <= 14 && !logMode) ds.push({ label: '', data: [{ x: x, y: 0.5 }], showLine: false, pointRadius: 4, pointBackgroundColor: (getComputedStyle(document.body).color || '#1d2433') }); });
    chart = new Chart($('chart'), { type: 'line', data: { datasets: ds }, plugins: [cursorPlugin], options: { responsive: true, maintainAspectRatio: false, animation: false, parsing: false,
      scales: { x: { type: 'linear', min: 0, max: 14, ticks: { stepSize: 2 }, title: { display: true, text: 'pH' }, grid: { color: grid } },
        y: logMode ? { type: 'logarithmic', min: 1e-4, max: 1, title: { display: true, text: 'α (логарифм)' }, grid: { color: grid } } : { min: 0, max: 1, title: { display: true, text: 'α (доля формы)' }, grid: { color: grid } } },
      plugins: { legend: { labels: { filter: function (it) { return !!it.text; }, boxWidth: 14, generateLabels: function (c) { var ls = Chart.defaults.plugins.legend.labels.generateLabels(c); ls.forEach(function (l) { l.text = l.text; }); return ls; } } }, tooltip: { enabled: false } } } });
    legendHtml();
  }
  function legendHtml() { /* легенда Chart.js рисует формулы как есть */ }

  function updateCursor() {
    var a = alphas(cur.K, Math.pow(10, -ph)), best = 0;
    a.forEach(function (x, i) { if (x > a[best]) best = i; });
    $('phOut').textContent = fmt(ph, 2); $('phRange').value = ph;
    $('forms').innerHTML = a.map(function (x, i) { return '<div class="frow' + (i === best ? ' dom' : '') + '"><span class="sw" style="background:' + COL[i % COL.length] + '"></span><span class="fn">' + chem(cur.forms[i]) + '</span><span class="fv">α' + '<sub>' + i + '</sub> = ' + (x < 0.0001 && x > 0 ? x.toExponential(1).replace('.', ',') : fmt(x, 4)) + '</span><span class="fp">' + pct(x) + '</span></div>'; }).join('');
    $('dom').innerHTML = 'При pH = ' + fmt(ph, 2) + ' преобладает форма <b>' + chem(cur.forms[best]) + '</b> (' + pct(a[best]) + ').';
    setUrl();
    if (chart) chart.draw();
  }
  function setPh(v) { ph = Math.max(0, Math.min(14, Math.round(v * 100) / 100)); updateCursor(); }

  // перетаскивание курсора по графику
  function bindDrag() {
    var cv = $('chart'), drag = false;
    function fromEvent(e) { if (!chart) return; var r = cv.getBoundingClientRect(), x = e.clientX - r.left, xs = chart.scales.x; setPh(xs.getValueForPixel(x)); }
    cv.addEventListener('pointerdown', function (e) { drag = true; cv.setPointerCapture(e.pointerId); fromEvent(e); });
    cv.addEventListener('pointermove', function (e) { if (drag) fromEvent(e); });
    cv.addEventListener('pointerup', function () { drag = false; }); cv.addEventListener('pointercancel', function () { drag = false; });
  }

  // ---------- Markdown (как на странице статистики) ----------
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
          else { o += { cdot: '·', times: '×', pm: '±', sum: 'Σ', mu: 'μ', alpha: 'α', ldots: '…', dots: '…', left: '', right: '', quad: '  ', qquad: '    ', ',': ',', ';': ' ', ' ': ' ', '!': '', '%': '%' }[cmd] || html(cmd); }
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
    subs = substances(ref); fillSelect();
    var q = new URLSearchParams(location.search), p0 = parseFloat(q.get('ph'));
    if (isFinite(p0)) ph = Math.max(0, Math.min(14, p0));
    $('subs').onchange = function () { choose(this.value); };
    $('customPka').onchange = function () { cur = makeCustom(this.value); render(); };
    $('phRange').oninput = function () { setPh(+this.value); };
    $('logMode').onchange = function () { logMode = this.checked; drawChart(); };
    bindDrag();
    if (q.get('custom')) { $('customPka').value = q.get('custom'); cur = makeCustom(q.get('custom')); choose('__custom'); }
    else choose(q.get('s') || 'Ka.H3PO4');
    fetch('content/alpha-theory.md' + (SITE.ver ? '?v=' + SITE.ver : '')).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.text(); }).then(function (t) { $('theoryBody').innerHTML = mdToHtml(t); }).catch(function (e) { $('theoryBody').innerHTML = '<p class="hint">Не удалось загрузить теорию: ' + html(e.message) + '</p>'; });
  }
  SITE.json('data/reference.json').then(function (r) { ref = r; init(); }).catch(function (e) { document.querySelector('main').insertAdjacentHTML('afterbegin', '<p class="warn">Ошибка загрузки справочника: ' + html(e.message) + '</p>'); console.error(e); });
  // T-24: перерисовка при смене темы
  if (typeof document !== 'undefined') document.addEventListener('themechange', function () { if (chart) drawChart(); });
})(typeof window !== 'undefined' ? window : this);
