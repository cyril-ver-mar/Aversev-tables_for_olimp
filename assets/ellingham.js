/* Диаграммы Эллингема: ΔG°(T) образования оксидов на 1 моль O₂. Ядро без DOM.
   ΔG° = ΔH° − T·ΔS°, ΔH° и ΔS° постоянны между фазовыми переходами. Данные — data/reference.json (eq.*, ell.*).
   Изломы: плавление/кипение металла (если есть ell.Tm/ell.Tb). Переходы оксидов и другие металлы — без изломов (прямые). */
(function (root) {
  'use strict';
  var ref = null;
  function setRef(r) { ref = r; }
  function has(k) { return !!(ref && ref.values[k]); }
  function V(k) { var e = ref.values[k]; if (!e) throw new Error('нет значения ' + k); return e.value; }
  function HS(id) { // id вида: сначала eq.*, затем ell.*
    if (has('eq.' + id)) return { H: ref.values['eq.' + id].H, S: ref.values['eq.' + id].S, src: 'eq.' + id };
    if (has('ell.H.' + id) && has('ell.S.' + id)) return { H: V('ell.H.' + id), S: V('ell.S.' + id), src: 'ell.' + id };
    return null;
  }
  function metal(sym) { if (has('eq.' + sym + '(тв)')) return { H: ref.values['eq.' + sym + '(тв)'].H, S: ref.values['eq.' + sym + '(тв)'].S }; if (has('ell.S.' + sym)) return { H: 0, S: V('ell.S.' + sym) }; return null; }
  // линия: id, подпись, реакция; products/reactants: [[вид, коэф, тип]] тип: ox | m (металл) | g
  var LINES = [
    { id: 'C/CO', label: '2C + O₂ → 2CO', p: [['CO(г)', 2, 'g']], r: [['C(графит)', 2, 's']], grp: 'c' },
    { id: 'C/CO2', label: 'C + O₂ → CO₂', p: [['CO2(г)', 1, 'g']], r: [['C(графит)', 1, 's']], grp: 'c' },
    { id: 'CO/CO2', label: '2CO + O₂ → 2CO₂', p: [['CO2(г)', 2, 'g']], r: [['CO(г)', 2, 'g']], grp: 'c' },
    { id: 'H2/H2O', label: '2H₂ + O₂ → 2H₂O(г)', p: [['H2O(г)', 2, 'g']], r: [['H2(г)', 2, 'g']], grp: 'c' },
    { id: 'Ag', label: '4Ag + O₂ → 2Ag₂O', p: [['Ag2O(тв)', 2, 'ox']], r: [['Ag', 4, 'm']], grp: 'm' },
    { id: 'Cu', label: '2Cu + O₂ → 2CuO', p: [['CuO(тв)', 2, 'ox']], r: [['Cu', 2, 'm']], grp: 'm' },
    { id: 'Fe/FeO', label: '2Fe + O₂ → 2FeO', p: [['FeO', 2, 'ox']], r: [['Fe', 2, 'm']], grp: 'm' },
    { id: 'Fe/Fe3O4', label: '³⁄₂Fe + O₂ → ½Fe₃O₄', p: [['Fe3O4', 0.5, 'ox']], r: [['Fe', 1.5, 'm']], grp: 'm' },
    { id: 'Ni', label: '2Ni + O₂ → 2NiO', p: [['NiO', 2, 'ox']], r: [['Ni', 2, 'm']], grp: 'm' },
    { id: 'Zn', label: '2Zn + O₂ → 2ZnO', p: [['ZnO(тв)', 2, 'ox']], r: [['Zn', 2, 'm']], grp: 'm' },
    { id: 'Cr', label: '⁴⁄₃Cr + O₂ → ⅔Cr₂O₃', p: [['Cr2O3', 2 / 3, 'ox']], r: [['Cr', 4 / 3, 'm']], grp: 'm' },
    { id: 'Mn', label: '2Mn + O₂ → 2MnO', p: [['MnO', 2, 'ox']], r: [['Mn', 2, 'm']], grp: 'm' },
    { id: 'Si', label: 'Si + O₂ → SiO₂', p: [['SiO2(тв)', 1, 'ox']], r: [['Si', 1, 'm']], grp: 'm' },
    { id: 'Ti', label: 'Ti + O₂ → TiO₂', p: [['TiO2', 1, 'ox']], r: [['Ti', 1, 'm']], grp: 'm' },
    { id: 'Al', label: '⁴⁄₃Al + O₂ → ⅔Al₂O₃', p: [['Al2O3(тв)', 2 / 3, 'ox']], r: [['Al', 4 / 3, 'm']], grp: 'm' },
    { id: 'Mg', label: '2Mg + O₂ → 2MgO', p: [['MgO(тв)', 2, 'ox']], r: [['Mg', 2, 'm']], grp: 'm' },
    { id: 'Ca', label: '2Ca + O₂ → 2CaO', p: [['CaO(тв)', 2, 'ox']], r: [['Ca', 2, 'm']], grp: 'm' },
    { id: 'Na', label: '4Na + O₂ → 2Na₂O', p: [['Na2O', 2, 'ox']], r: [['Na', 4, 'm']], grp: 'm' },
    { id: 'Pb', label: '2Pb + O₂ → 2PbO', p: [['PbO', 2, 'ox']], r: [['Pb', 2, 'm']], grp: 'm' },
    { id: 'Hg', label: '2Hg + O₂ → 2HgO', p: [['HgO', 2, 'ox']], r: [['Hg', 2, 'm']], grp: 'm' }
  ];
  function spHS(id, type) { if (type === 'm') return metal(id); return HS(id); }
  function line(id) { for (var i = 0; i < LINES.length; i++) if (LINES[i].id === id) return LINES[i]; return null; }
  function available(L) { return L.p.concat(L.r).every(function (x) { return !!spHS(x[0], x[2]); }); }
  function lines() { return LINES.filter(available).map(function (L) { return { id: L.id, label: L.label, grp: L.grp }; }); }
  // базовые ΔH (кДж), ΔS (Дж/К) при 298 K
  function base(L) {
    var H = 0, S = 0;
    L.p.forEach(function (x) { var d = spHS(x[0], x[2]); H += x[1] * d.H; S += x[1] * d.S; });
    L.r.forEach(function (x) { var d = spHS(x[0], x[2]); H -= x[1] * d.H; S -= x[1] * d.S; });
    var o2 = HS('O2(г)'); H -= o2.H; S -= o2.S; // 1 моль O₂ в левой части
    return { H: H, S: S / 1000 };
  }
  // переходы металла: [{T, dH, kind, coef}]
  function transitions(L) {
    var out = [];
    L.r.forEach(function (x) {
      if (x[2] !== 'm') return;
      [['Tm', 'Hm', 'плавление'], ['Tb', 'Hb', 'кипение']].forEach(function (k) {
        if (has('ell.' + k[0] + '.' + x[0]) && has('ell.' + k[1] + '.' + x[0])) out.push({ T: V('ell.' + k[0] + '.' + x[0]), dH: V('ell.' + k[1] + '.' + x[0]), kind: k[2], sym: x[0], coef: x[1] });
      });
    });
    // T-21: переходы оксидов (плавление/кипение), ключи ell.Tm.<оксид>, ell.Hm.<оксид>; оксид — продукт, знак вклада обратный
    L.p.forEach(function (x) {
      if (x[2] !== 'ox') return;
      [['Tm', 'Hm', 'плавление оксида'], ['Tb', 'Hb', 'кипение оксида']].forEach(function (k) {
        if (has('ell.' + k[0] + '.' + x[0]) && has('ell.' + k[1] + '.' + x[0])) out.push({ T: V('ell.' + k[0] + '.' + x[0]), dH: V('ell.' + k[1] + '.' + x[0]), kind: k[2], sym: x[0], coef: x[1], ox: true });
      });
    });
    return out.sort(function (a, b) { return a.T - b.T; });
  }
  function dG(id, T) {
    var L = line(id), b = base(L), H = b.H, S = b.S;
    transitions(L).forEach(function (t) {
      if (T > t.T) { // металл перешёл в жидкость/газ: его H вырос на ν·ΔH, S на ν·ΔH/T → ΔH реакции уменьшился, ΔS уменьшился
        H -= (t.ox ? -1 : 1) * t.coef * t.dH; S -= (t.ox ? -1 : 1) * t.coef * t.dH / t.T;
      }
    });
    return H - T * S;
  }
  var TMIN = 300, TMAX = 2200;
  function curve(id) {
    var L = line(id), ts = [TMIN], tr = transitions(L);
    tr.forEach(function (t) { if (t.T > TMIN && t.T < TMAX) { ts.push(t.T); } });
    for (var T = TMIN + 20; T < TMAX; T += 20) ts.push(T);
    ts.push(TMAX);
    ts.sort(function (a, b) { return a - b; });
    return { pts: ts.map(function (T) { return { x: T, y: dG(id, T) }; }), trans: tr.filter(function (t) { return t.T > TMIN && t.T < TMAX; }) };
  }
  // пересечения двух линий
  function crossings(a, b) {
    var out = [], step = 2, prevT = TMIN, prev = dG(a, TMIN) - dG(b, TMIN);
    for (var T = TMIN + step; T <= TMAX; T += step) {
      var d = dG(a, T) - dG(b, T);
      if ((d > 0) !== (prev > 0) && d !== prev) {
        var lo = prevT, hi = T;
        for (var k = 0; k < 60; k++) { var m = (lo + hi) / 2, dm = dG(a, m) - dG(b, m); if ((dm > 0) === (prev > 0)) lo = m; else hi = m; }
        out.push((lo + hi) / 2);
      }
      prevT = T; prev = d;
    }
    return out;
  }
  // температура, где ΔG = 0 (разложение оксида при p(O₂) = 1 бар)
  function zeroT(id) {
    var c = crossings0(id); return c;
  }
  function crossings0(id) {
    var prevT = TMIN, prev = dG(id, TMIN);
    for (var T = TMIN + 2; T <= 4000; T += 2) {
      var d = dG(id, T);
      if ((d > 0) !== (prev > 0)) { var lo = prevT, hi = T; for (var k = 0; k < 60; k++) { var m = (lo + hi) / 2; if ((dG(id, m) > 0) === (prev > 0)) lo = m; else hi = m; } return (lo + hi) / 2; }
      prevT = T; prev = d;
    }
    return null;
  }
  // равновесное давление O₂: ΔG° = RT ln(p/p°), p° = 1 бар (для реакций с газовыми продуктами — при стандартных p газов)
  function pO2(id, T) { return Math.exp(dG(id, T) * 1000 / (V('const.R') * T)); }
  var api = { setRef: setRef, V: V, lines: lines, line: line, dG: dG, curve: curve, crossings: crossings, zeroT: zeroT, pO2: pO2, TMIN: TMIN, TMAX: TMAX, transitions: function (id) { return transitions(line(id)); } };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.OlEll = api;
})(typeof window !== 'undefined' ? window : this);
var root0 = (typeof module !== 'undefined' && module.exports) ? module.exports : window.OlEll;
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
function html(s) { return String(s).replace(/[&<>]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]; }); }

(function () {
  'use strict';
  var E = root0, chart = null, tapT = null;
  function DARK() { return !!(window.SITE && SITE.isDark ? SITE.isDark() : typeof window !== 'undefined' && window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches); }
  function COL() { return DARK() ? ['#8fb4ff', '#ff8a7a', '#5fd68f', '#d7a6f0', '#ffb070', '#5fd3c4', '#d5dbe8', '#f48fb1', '#c5cddb', '#d7b899', '#4dd0e1', '#aed581', '#ce93d8', '#ffcc80', '#9fa8da', '#f48fb1', '#bcaaa4', '#80cbc4', '#e6ee9c', '#b0bec5'] : ['#1f4fa8', '#a5281b', '#146c36', '#6a1b9a', '#a84300', '#0f6e60', '#2c3e50', '#ad1457', '#4f5b66', '#5d4037', '#006064', '#33691e', '#4a148c', '#b34700', '#1a237e', '#880e4f', '#4e342e', '#004d40', '#5f6400', '#37474f']; }
  var DEF = ['C/CO', 'C/CO2', 'H2/H2O', 'Fe/FeO', 'Al', 'Zn', 'Cu'];
  function $(id) { return document.getElementById(id); }
  function f(x, d) { if (x == null || !isFinite(x)) return '—'; return x.toFixed(d).replace('.', ',').replace('-', '−'); }
  function sci(x) { if (!isFinite(x)) return '—'; var e = Math.floor(Math.log10(x)), m = x / Math.pow(10, e); if (e >= -2 && e <= 3) return f(x, 3); return f(m, 2) + '·10' + String(e).replace('-', '−').replace(/\d/g, function (d) { return '⁰¹²³⁴⁵⁶⁷⁸⁹'[+d]; }); }
  function sel() { return [].filter.call(document.querySelectorAll('.lchk'), function (c) { return c.checked; }).map(function (c) { return c.value; }); }
  function lab(id) { var l = E.lines().filter(function (x) { return x.id === id; })[0]; return l ? l.label : id; }
  function shortName(id) { return id; }
  var colorOf = {};

  function draw() {
    var ids = sel(), ds = [];
    ids.forEach(function (id) {
      var c = E.curve(id);
      ds.push({ label: id, data: c.pts, borderColor: colorOf[id], backgroundColor: colorOf[id], borderWidth: 2, pointRadius: 0, tension: 0 });
    });
    if (chart) chart.destroy();
    chart = new Chart($('chart'), { type: 'line', data: { datasets: ds }, options: { responsive: true, maintainAspectRatio: false, animation: false, parsing: false,
      onClick: function (ev, els, ch) { var T = ch.scales.x.getValueForPixel(ev.x); if (T >= E.TMIN && T <= E.TMAX) { tapT = T; info(); ch.update('none'); } },
      scales: { x: { type: 'linear', min: E.TMIN, max: E.TMAX, title: { display: true, text: 'T, K' } }, y: { title: { display: true, text: 'ΔG°, кДж на 1 моль O₂' } } },
      plugins: { legend: { display: true, position: 'bottom', labels: { boxWidth: 14, font: { size: 11 } } } } }, plugins: [tapPlugin] });
  }
  var tapPlugin = { id: 'tapE', afterDatasetsDraw: function (ch) {
    var g = ch.ctx;
    // подписи линий у правого края
    g.save(); g.font = '10px system-ui,sans-serif';
    sel().forEach(function (id) { var y = ch.scales.y.getPixelForValue(E.dG(id, E.TMAX - 5)); g.fillStyle = colorOf[id]; g.textAlign = 'right'; g.fillText(id, ch.scales.x.right - 2, Math.max(ch.scales.y.top + 9, y - 3)); });
    if (tapT != null) { var x = ch.scales.x.getPixelForValue(tapT); g.strokeStyle = '#333'; g.setLineDash([4, 3]); g.beginPath(); g.moveTo(x, ch.scales.y.top); g.lineTo(x, ch.scales.y.bottom); g.stroke(); }
    g.restore();
  } };

  function info() {
    var ids = sel(), h = '';
    var a = $('cmpA').value, b = $('cmpB').value;
    if (a && b && a !== b) {
      var xs = E.crossings(a, b);
      h += '<p><b>' + esc(lab(a)) + '</b> и <b>' + esc(lab(b)) + '</b>: ';
      if (!xs.length) {
        var d = E.dG(a, 1000) - E.dG(b, 1000);
        h += 'линии не пересекаются в диапазоне 300–2200 K. Ниже лежит <b>' + esc(d < 0 ? a : b) + '</b>, поэтому ' + verdict(d < 0 ? a : b, d < 0 ? b : a) + ' при всех этих температурах.</p>';
      } else {
        h += 'пересечение при T = <b>' + xs.map(function (t) { return f(t, 0) + ' K'; }).join(', ') + '</b>.</p><ul>';
        var bounds = [E.TMIN].concat(xs, [E.TMAX]);
        for (var i = 0; i < bounds.length - 1; i++) {
          var tm = (bounds[i] + bounds[i + 1]) / 2, lower = E.dG(a, tm) < E.dG(b, tm) ? a : b, upper = lower === a ? b : a;
          h += '<li>' + (i === 0 ? 'ниже ' : 'выше ') + (i === 0 ? f(bounds[1], 0) : f(bounds[i], 0)) + ' K' + (i > 0 && i < bounds.length - 2 ? ' и ниже ' + f(bounds[i + 1], 0) + ' K' : '') + ': ' + verdict(lower, upper) + '.</li>';
        }
        h += '</ul>';
      }
    }
    if (tapT != null) {
      h += '<div class="tap"><b>T = ' + f(tapT, 0) + ' K</b><div class="tw"><table class="dt"><tr><th>Линия</th><th>ΔG°, кДж</th><th>p(O₂) равн., бар</th></tr>';
      ids.forEach(function (id) { h += '<tr><td>' + esc(lab(id)) + '</td><td>' + f(E.dG(id, tapT), 1) + '</td><td>' + sci(E.pO2(id, tapT)) + '</td></tr>'; });
      h += '</table></div><div class="steps">ΔG° = ΔH° − T·ΔS° (с изломами при плавлении и кипении металла). p(O₂) = exp(ΔG° / RT) — равновесное давление кислорода над оксидом; для линий с CO, CO₂, H₂, H₂O это отношение давлений газов при стандартных парциальных давлениях остальных газов.</div></div>';
    } else h += '<p class="hint">Коснитесь графика — покажем ΔG° и равновесное p(O₂) при этой температуре.</p>';
    var zeros = ids.map(function (id) { return { id: id, t: E.zeroT(id) }; }).filter(function (z) { return z.t && z.t < 4000; });
    if (zeros.length) h += '<p class="hint">ΔG° = 0 (оксид разлагается при p(O₂) = 1 бар): ' + zeros.map(function (z) { return esc(z.id) + ' ≈ ' + f(z.t, 0) + ' K'; }).join('; ') + '.</p>';
    $('res').innerHTML = h;
  }
  // lower line can reduce the oxide of the upper line
  function verdict(lower, upper) {
    var L = E.line(lower);
    var red = lower === 'C/CO' ? 'углерод (до CO)' : lower === 'C/CO2' ? 'углерод (до CO₂)' : lower === 'CO/CO2' ? 'CO (до CO₂)' : lower === 'H2/H2O' ? 'водород' : 'металл ' + lower.split('/')[0];
    var ox = upper === 'C/CO' ? 'CO' : upper === 'C/CO2' ? 'CO₂' : upper === 'CO/CO2' ? 'CO₂' : upper === 'H2/H2O' ? 'H₂O' : 'оксид (' + upper + ')';
    return '<b>' + esc(red) + '</b> восстанавливает ' + esc(ox);
  }
  function esc(s) { return html(s); }
  function fillCmp() {
    var ids = sel(), a = $('cmpA').value, b = $('cmpB').value;
    var opts = function (cur) { return ids.map(function (id) { return '<option value="' + id + '"' + (id === cur ? ' selected' : '') + '>' + esc(lab(id)) + '</option>'; }).join(''); };
    if (ids.indexOf(a) < 0) a = ids.indexOf('C/CO') >= 0 ? 'C/CO' : ids[0];
    if (ids.indexOf(b) < 0 || b === a) b = ids.filter(function (x) { return x !== a; })[0] || '';
    if (!a && ids.length) a = ids[0];
    $('cmpA').innerHTML = opts(a); $('cmpB').innerHTML = opts(b);
  }
  function update() { fillCmp(); draw(); info(); }
  function init(ref) {
    E.setRef(ref);
    var ls = E.lines();
    ls.forEach(function (l, i) { colorOf[l.id] = COL()[i % COL().length]; });
    $('lines').innerHTML = ls.map(function (l) { return '<label><input type="checkbox" class="lchk" value="' + l.id + '"' + (DEF.indexOf(l.id) >= 0 ? ' checked' : '') + '> <i style="background:' + colorOf[l.id] + '"></i>' + esc(l.label) + '</label>'; }).join('');
    $('lines').onchange = update; $('cmpA').onchange = info; $('cmpB').onchange = info;
    $('all').onclick = function () { [].forEach.call(document.querySelectorAll('.lchk'), function (c) { c.checked = true; }); update(); };
    $('none').onclick = function () { [].forEach.call(document.querySelectorAll('.lchk'), function (c) { c.checked = DEF.indexOf(c.value) >= 0; }); update(); };
    update();
    fetch('content/ellingham-theory.md' + (window.SITE && SITE.ver ? '?v=' + SITE.ver : '')).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.text(); }).then(function (t) { $('theoryBody').innerHTML = mdToHtml(t); }).catch(function () { $('theoryBody').innerHTML = '<p class="hint">Не удалось загрузить теорию.</p>'; });
    if (window.OlTrainer && window.OlTasks) OlTrainer.create({ before: document.getElementById('theory'), gen: function (r) { return OlTasks.ellingham(E, r); } });
  }
  if (typeof document !== 'undefined') {
    document.addEventListener('DOMContentLoaded', function () {
      SITE.json('data/reference.json').then(init).catch(function (e) { $('res').textContent = 'Не удалось загрузить данные.'; });
    });
  }
  // T-24: перерисовка при смене темы
  if (typeof document !== 'undefined') document.addEventListener('themechange', function () { if (!Object.keys(colorOf).length) return; E.lines().forEach(function (l, i) { colorOf[l.id] = COL()[i % COL().length]; }); [].forEach.call(document.querySelectorAll('#lines .lchk'), function (c) { var sw = c.parentNode.querySelector('i'); if (sw) sw.style.background = colorOf[c.value]; }); update(); });
})();
  if (typeof Chart !== 'undefined' && SITE.isDark()) { Chart.defaults.color = '#c9d2e3'; Chart.defaults.borderColor = 'rgba(201,210,227,0.25)'; }
