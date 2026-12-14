/* Калькулятор равновесий: ΔH°, ΔS°, ΔG°(T), K(T), Q, направление, равновесный состав.
   Термоданные — ключи eq.* (H = ΔfH°, S = S°) в data/reference.json; R — const.R. */
(function (root) {
  'use strict';
  var ref = null;
  function R() { return ref.values['const.R'].value / 1000; } // кДж/(моль·К)
  function T0() { return ref.values['const.T_std'] ? ref.values['const.T_std'].value : 298.15; }
  function sp(id) { var e = ref.values['eq.' + id]; if (!e) throw new Error('нет данных eq.' + id); return e; }
  function speciesIds() { return Object.keys(ref.values).filter(function (k) { return k.indexOf('eq.') === 0; }).map(function (k) { return k.slice(3); }); }
  // side: [{id, nu, ph}]  ph: g | aq | l | s (l и s — чистые конденсированные, активность 1)
  // Реакции-пресеты. Газ: активности p/p° (p° = 1 бар); растворы: c/c° (1 моль/л).
  var PRESETS = [
    { id: 'haber', name: 'Синтез аммиака (Габер)', eq: 'N₂(г) + 3H₂(г) ⇌ 2NH₃(г)', L: [['N2(г)', 1], ['H2(г)', 3]], Rt: [['NH3(г)', 2]], type: 'gas' },
    { id: 'so3', name: 'Окисление SO₂', eq: '2SO₂(г) + O₂(г) ⇌ 2SO₃(г)', L: [['SO2(г)', 2], ['O2(г)', 1]], Rt: [['SO3(г)', 2]], type: 'gas' },
    { id: 'n2o4', name: 'Димеризация NO₂', eq: 'N₂O₄(г) ⇌ 2NO₂(г)', L: [['N2O4(г)', 1]], Rt: [['NO2(г)', 2]], type: 'gas' },
    { id: 'caco3', name: 'Разложение CaCO₃', eq: 'CaCO₃(тв) ⇌ CaO(тв) + CO₂(г)', L: [['CaCO3(тв)', 1]], Rt: [['CaO(тв)', 1], ['CO2(г)', 1]], type: 'gas' },
    { id: 'wgs', name: 'Конверсия водяного газа', eq: 'CO(г) + H₂O(г) ⇌ CO₂(г) + H₂(г)', L: [['CO(г)', 1], ['H2O(г)', 1]], Rt: [['CO2(г)', 1], ['H2(г)', 1]], type: 'gas' },
    { id: 'meoh', name: 'Синтез метанола', eq: 'CO(г) + 2H₂(г) ⇌ CH₃OH(г)', L: [['CO(г)', 1], ['H2(г)', 2]], Rt: [['CH3OH(г)', 1]], type: 'gas' },
    { id: 'hi', name: 'Синтез иодоводорода', eq: 'H₂(г) + I₂(г) ⇌ 2HI(г)', L: [['H2(г)', 1], ['I2(г)', 1]], Rt: [['HI(г)', 2]], type: 'gas' },
    { id: 'ester', name: 'Этерификация (раствор)', eq: 'CH₃COOH + C₂H₅OH ⇌ CH₃COOC₂H₅ + H₂O', L: [['CH3COOH(ж)', 1], ['C2H5OH(ж)', 1]], Rt: [['CH3COOC2H5(ж)', 1], ['H2O(ж)', 1]], type: 'sol' },
    { id: 'reforming', name: 'Паровая конверсия метана', eq: 'CH₄(г) + H₂O(г) ⇌ CO(г) + 3H₂(г)', L: [['CH4(г)', 1], ['H2O(г)', 1]], Rt: [['CO(г)', 1], ['H2(г)', 3]], type: 'gas' },
    { id: 'hydrogenation', name: 'Гидрирование этилена', eq: 'C₂H₄(г) + H₂(г) ⇌ C₂H₆(г)', L: [['C2H4(г)', 1], ['H2(г)', 1]], Rt: [['C2H6(г)', 1]], type: 'gas' },
    { id: 'no', name: 'Образование NO', eq: 'N₂(г) + O₂(г) ⇌ 2NO(г)', L: [['N2(г)', 1], ['O2(г)', 1]], Rt: [['NO(г)', 2]], type: 'gas' },
    { id: 'boudouard', name: 'Реакция Будуара', eq: 'C(графит) + CO₂(г) ⇌ 2CO(г)', L: [['C(графит)', 1], ['CO2(г)', 1]], Rt: [['CO(г)', 2]], type: 'gas' },
    { id: 'nocl', name: 'Разложение NOCl', eq: '2NOCl(г) ⇌ 2NO(г) + Cl₂(г)', L: [['NOCl(г)', 2]], Rt: [['NO(г)', 2], ['Cl2(г)', 1]], type: 'gas' },
    { id: 'pcl5', name: 'Разложение PCl₅', eq: 'PCl₅(г) ⇌ PCl₃(г) + Cl₂(г)', L: [['PCl5(г)', 1]], Rt: [['PCl3(г)', 1], ['Cl2(г)', 1]], type: 'gas' }
  ];
  function phaseOf(id) { var s = sp(id).state; return s === 'г' ? 'g' : s === 'ж' ? 'l' : 's'; }
  // реакция: список участников с коэффициентами со знаком (+ продукты)
  function reaction(L, Rt, type) {
    var parts = [];
    L.forEach(function (p) { parts.push({ id: p[0], nu: -p[1] }); });
    Rt.forEach(function (p) { parts.push({ id: p[0], nu: p[1] }); });
    parts.forEach(function (p) { p.ph = type === 'sol' ? 'aq' : phaseOf(p.id); });
    return { parts: parts, type: type };
  }
  function preset(id) { var p = PRESETS.filter(function (x) { return x.id === id; })[0]; return reaction(p.L, p.Rt, p.type); }
  function thermo(rx) {
    var dH = 0, dS = 0;
    rx.parts.forEach(function (p) { var s = sp(p.id); dH += p.nu * s.H; dS += p.nu * s.S; });
    return { dH: dH, dS: dS, dG298: dH - T0() * dS / 1000 };
  }
  function dG(rx, T) { var t = thermo(rx); return t.dH - T * t.dS / 1000; }
  function lnK(rx, T) { return -dG(rx, T) / (R() * T); }
  function K(rx, T) { return Math.exp(lnK(rx, T)); }
  function tZero(rx) { var t = thermo(rx); return Math.abs(t.dS) < 1e-12 ? null : t.dH * 1000 / t.dS; } // T, где ΔG° = 0
  function dnGas(rx) { var n = 0; rx.parts.forEach(function (p) { if (p.ph === 'g') n += p.nu; }); return n; }
  // Q: amounts — значения для каждого участника в порядке parts: парциальное давление (бар) для газа, концентрация (моль/л) для раствора; конденсированные игнорируются
  function Q(rx, vals) {
    var lq = 0;
    rx.parts.forEach(function (p, i) { if (p.ph === 'g' || p.ph === 'aq') { var a = vals[i]; lq += p.nu * Math.log(Math.max(a, 1e-300)); } });
    return Math.exp(lq);
  }
  function dGactual(rx, T, q) { return dG(rx, T) + R() * T * Math.log(q); }
  // равновесный состав: n0 — начальные количества (моль) по порядку parts; P — общее давление, бар; V — объём, л (раствор)
  // возвращает {xi, n:[..], ok, msg}
  function equilibrium(rx, n0, T, P, V) {
    var Kc = K(rx, T), parts = rx.parts, i;
    var lo = -Infinity, hi = Infinity;
    parts.forEach(function (p, i) {
      if (p.nu < 0) hi = Math.min(hi, n0[i] / -p.nu);
      if (p.nu > 0) lo = Math.max(lo, -n0[i] / p.nu);
    });
    if (!(hi > lo)) return { ok: false, msg: 'Нет реагентов для протекания реакции ни в одну сторону.' };
    var eps = (hi - lo) * 1e-12 + 1e-15;
    function nAt(x) { return parts.map(function (p, i) { return Math.max(0, n0[i] + p.nu * x); }); }
    function f(x) { // ln Q(x) − ln K
      var n = nAt(x), lq = 0, tot = 0;
      if (rx.type === 'gas') { parts.forEach(function (p, i) { if (p.ph === 'g') tot += n[i]; }); }
      for (var j = 0; j < parts.length; j++) {
        var p = parts[j];
        if (p.ph === 'g') lq += p.nu * Math.log(Math.max(n[j] / tot * P, 1e-300));
        else if (p.ph === 'aq') lq += p.nu * Math.log(Math.max(n[j] / V, 1e-300));
      }
      return lq - Math.log(Kc);
    }
    var a = lo + eps, b = hi - eps, fa = f(a), fb = f(b), x;
    if (fa > 0) x = a; else if (fb < 0) x = b; else { for (i = 0; i < 200; i++) { var m = (a + b) / 2; if (f(m) > 0) b = m; else a = m; } x = (a + b) / 2; }
    return { ok: true, xi: x, n: nAt(x), K: Kc };
  }
  var core = { PRESETS: PRESETS, preset: preset, reaction: reaction, thermo: thermo, dG: dG, K: K, lnK: lnK, tZero: tZero, dnGas: dnGas, Q: Q, dGactual: dGactual, equilibrium: equilibrium, speciesIds: speciesIds, sp: sp, phaseOf: phaseOf, R: R, T0: T0, setRef: function (x) { ref = x; } };
  if (typeof module !== 'undefined' && module.exports) { module.exports = core; return; }
  root.OlEq = core;
  if (typeof document === 'undefined') return;

  // ---------- интерфейс ----------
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
  var $ = function (id) { return document.getElementById(id); };
  function html(s) { return String(s).replace(/[&<>]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]; }); }
  function fnum(x, d) { if (!isFinite(x)) return '—'; return x.toFixed(d).replace('.', ',').replace('-', '−'); }
  function sci(x) {
    if (!isFinite(x)) return x > 0 ? '∞' : '—';
    if (x === 0) return '0';
    var ax = Math.abs(x);
    if (ax >= 0.001 && ax < 1e5) return fnum(x, ax >= 100 ? 1 : ax >= 1 ? 3 : 4);
    var m = x.toExponential(3).replace('+', '').split('e');
    return m[0].replace('.', ',').replace('-', '−') + '·10' + String(+m[1]).replace('-', '−').replace(/\d/g, function (d) { return '⁰¹²³⁴⁵⁶⁷⁸⁹'[+d]; });
  }
  function num(id, d) { var v = parseFloat(String($(id).value).replace(',', '.')); return isFinite(v) ? v : d; }
  var charts = {};
  var rx = null, rxName = '', T = 298.15, P = 1, mode = 'preset';
  function label(id) { return id.replace(/\(.*\)$/, '').replace(/(\d+)/g, function (m) { return m.replace(/\d/g, function (c) { return '₀₁₂₃₄₅₆₇₈₉'[+c]; }); }); }
  function stateTag(p) { return p.ph === 'g' ? '' : p.ph === 'aq' ? '' : ''; }
  function unitOf(p) { return p.ph === 'g' ? 'бар' : 'моль/л'; }
  function activeParts() { return rx.parts.map(function (p, i) { return i; }).filter(function (i) { return rx.parts[i].ph === 'g' || rx.parts[i].ph === 'aq'; }); }

  function buildCustom() {
    var ids = core.speciesIds().sort();
    var opts = ids.map(function (id) { return '<option value="' + html(id) + '">' + html(id) + '</option>'; }).join('');
    var h = '<div class="kgrid">';
    for (var i = 0; i < 3; i++) h += '<div class="kf"><label>Реагент ' + (i + 1) + '</label><select class="cL" data-i="' + i + '"><option value="">—</option>' + opts + '</select><input class="cLn" data-i="' + i + '" type="text" inputmode="decimal" value="1" aria-label="коэффициент"></div>';
    for (i = 0; i < 3; i++) h += '<div class="kf"><label>Продукт ' + (i + 1) + '</label><select class="cR" data-i="' + i + '"><option value="">—</option>' + opts + '</select><input class="cRn" data-i="' + i + '" type="text" inputmode="decimal" value="1" aria-label="коэффициент"></div>';
    h += '</div><div class="rowb"><label for="cType">Среда</label><select id="cType"><option value="gas">газ (парциальные давления)</option><option value="sol">раствор (концентрации)</option></select></div><p class="hint" id="cMsg"></p>';
    $('custom').innerHTML = h;
    $('custom').oninput = readCustom; $('custom').onchange = readCustom;
  }
  function readCustom() {
    var L = [], Rt = [], bad = '';
    function coef(sel) { var v = parseFloat(String(sel.value).replace(',', '.')); return isFinite(v) && v > 0 ? v : 1; }
    var Ls = document.querySelectorAll('.cL'), Ln = document.querySelectorAll('.cLn'), Rs = document.querySelectorAll('.cR'), Rn = document.querySelectorAll('.cRn');
    Ls.forEach(function (s, i) { if (s.value) L.push([s.value, coef(Ln[i])]); });
    Rs.forEach(function (s, i) { if (s.value) Rt.push([s.value, coef(Rn[i])]); });
    if (!L.length || !Rt.length) { $('cMsg').textContent = 'Выберите хотя бы один реагент и один продукт.'; return; }
    rx = core.reaction(L, Rt, $('cType').value); rxName = 'Своя реакция';
    $('cMsg').textContent = '';
    buildInputs(); update();
  }
  function setPreset(id) { rx = core.preset(id); rxName = PRESETS_NAME(id); buildInputs(); update(); }
  function PRESETS_NAME(id) { return core.PRESETS.filter(function (p) { return p.id === id; })[0].name; }
  function eqText() {
    function side(sign) { return rx.parts.filter(function (p) { return sign < 0 ? p.nu < 0 : p.nu > 0; }).map(function (p) { var n = Math.abs(p.nu); return (n === 1 ? '' : fnum(n, n % 1 ? 1 : 0) + ' ') + label(p.id) + '(' + ({ g: 'г', l: 'ж', s: 'тв', aq: 'р-р' })[p.ph] + ')'; }).join(' + '); }
    return side(-1) + ' ⇌ ' + side(1);
  }
  function buildInputs() {
    var ap = activeParts();
    $('eqLine').textContent = eqText();
    $('qInputs').innerHTML = ap.map(function (i) { var p = rx.parts[i]; return '<div class="kf"><label for="q_' + i + '">' + (p.nu < 0 ? '' : '') + html(label(p.id)) + ', ' + unitOf(p) + '</label><input id="q_' + i + '" type="text" inputmode="decimal" value="' + (p.nu < 0 ? '1' : '0,1') + '"></div>'; }).join('');
    $('nInputs').innerHTML = rx.parts.map(function (p, i) { return '<div class="kf"><label for="n_' + i + '">' + html(label(p.id)) + ', моль</label><input id="n_' + i + '" type="text" inputmode="decimal" value="' + (p.nu < 0 ? String(Math.abs(p.nu)).replace('.', ',') : '0') + '"></div>'; }).join('');
    $('pWrap').hidden = rx.type !== 'gas'; $('vWrap').hidden = rx.type === 'gas';
    $('qInputs').oninput = update; $('nInputs').oninput = update;
  }
  function verdict(dg, T) { var tol = 0.001 * R() * T * 10; if (Math.abs(dg) < 0.05) return 'система практически в равновесии'; return dg < 0 ? 'реакция идёт в прямом направлении (→ продукты)' : 'реакция идёт в обратном направлении (← реагенты)'; }
  function update() {
    if (!rx) return;
    T = Math.max(1, num('Tin', 298.15)); P = Math.max(1e-6, num('Pin', 1));
    var t = core.thermo(rx), dg = core.dG(rx, T), K = core.K(rx, T), tz = core.tZero(rx), dn = core.dnGas(rx);
    // текущее состояние
    var vals = rx.parts.map(function (p, i) { return (p.ph === 'g' || p.ph === 'aq') ? Math.max(0, num('q_' + i, 1)) : 1; });
    var q = core.Q(rx, vals), dga = core.dGactual(rx, T, q);
    var o = '<table class="dt"><tr><th>Величина</th><th>Значение</th></tr>' +
      '<tr><td>ΔH°</td><td>' + fnum(t.dH, 2) + ' кДж/моль</td></tr>' +
      '<tr><td>ΔS°</td><td>' + fnum(t.dS, 2) + ' Дж/(моль·К)</td></tr>' +
      '<tr><td>ΔG°(298 K)</td><td>' + fnum(t.dG298, 2) + ' кДж/моль</td></tr>' +
      '<tr><td>ΔG°(' + fnum(T, 1) + ' K)</td><td>' + fnum(dg, 2) + ' кДж/моль</td></tr>' +
      '<tr><td>K(' + fnum(T, 1) + ' K)</td><td>' + sci(K) + '</td></tr>' +
      '<tr><td>T(ΔG° = 0)</td><td>' + (tz && tz > 0 ? fnum(tz, 1) + ' K' : 'нет (знак ΔG° не меняется)') + '</td></tr></table>';
    $('res').innerHTML = o;
    $('qres').innerHTML = '<b>Q = ' + sci(q) + '</b>, K = ' + sci(K) + '<br>ΔG = ΔG° + RT·ln Q = ' + fnum(dga, 2) + ' кДж/моль<br><b>' + verdict(dga, T) + '</b>.';
    // равновесный состав
    var n0 = rx.parts.map(function (p, i) { return Math.max(0, num('n_' + i, 0)); });
    var V = Math.max(1e-9, num('Vin', 1));
    var e = core.equilibrium(rx, n0, T, P, V);
    if (!e.ok) $('eres').innerHTML = e.msg; else {
      var tot = 0; rx.parts.forEach(function (p, i) { if (p.ph === 'g') tot += e.n[i]; });
      var rows = rx.parts.map(function (p, i) { var extra = p.ph === 'g' && tot > 0 ? '<td>' + fnum(e.n[i] / tot * 100, 2) + ' %</td><td>' + fnum(e.n[i] / tot * P, 4) + '</td>' : (p.ph === 'aq' ? '<td>—</td><td>' + fnum(e.n[i] / V, 4) + '</td>' : '<td>—</td><td>—</td>'); return '<tr><td>' + html(label(p.id)) + '</td><td>' + fnum(n0[i], 3) + '</td><td>' + fnum(e.n[i], 4) + '</td>' + extra + '</tr>'; }).join('');
      var ext = '';
      var lim = rx.parts.filter(function (p) { return p.nu < 0; })[0];
      var note = '';
      if (Math.abs(e.xi) < 1e-4) {
        var het = rx.parts.some(function (p) { return p.ph === 's' || p.ph === 'l'; });
        var onlyReact = rx.parts.every(function (p, i) { return p.nu < 0 || n0[i] <= 0; });
        if (onlyReact && het && core.K(rx, T) < 1e-2) note = '<p class="hint">Реакция почти не идёт: K очень мала, поэтому равновесие целиком смещено к исходным веществам. Нагрейте систему (повысьте T) — для эндотермического разложения равновесие сместится вправо, и продукты появятся.</p>';
        else if (onlyReact) note = '<p class="hint">При этих условиях реакция почти не идёт в прямом направлении: равновесие смещено к исходным веществам.</p>';
        else note = '<p class="hint">Состав почти не изменился: система уже близка к равновесию или реакция почти не идёт.</p>';
      } else if (e.xi > 0) {
        var lim = Math.min.apply(null, rx.parts.map(function (p, i) { return p.nu < 0 ? n0[i] / -p.nu : Infinity; }));
        if (isFinite(lim) && e.xi > 0.999 * lim) note = '<p class="hint">Реакция идёт практически до конца: K очень велика, реагенты почти полностью превращаются в продукты.</p>';
      }
            $('eres').innerHTML = '<p>Степень превращения ξ = ' + fnum(e.xi, 4) + ' моль (на записанное уравнение).</p>' + note + '<div class="tw"><table class="dt"><tr><th>Вещество</th><th>n₀, моль</th><th>n равн., моль</th><th>' + (rx.type === 'gas' ? 'доля (газ)' : '—') + '</th><th>' + (rx.type === 'gas' ? 'p, бар' : 'c, моль/л') + '</th></tr>' + rows + '</table></div>';
    }
    // Ле Шателье
    var s = '<b>Принцип Ле Шателье для этой реакции.</b><br>';
    s += 'ΔH° ' + (t.dH < 0 ? '< 0 (экзотермическая)' : t.dH > 0 ? '> 0 (эндотермическая)' : '≈ 0') + ': нагревание смещает равновесие ' + (t.dH < 0 ? 'влево (к реагентам), охлаждение — вправо' : t.dH > 0 ? 'вправо (к продуктам), охлаждение — влево' : 'почти не влияет') + '.<br>';
    if (rx.type === 'gas') s += 'Δn(газ) = ' + fnum(dn, 0) + ': повышение давления ' + (dn < 0 ? 'смещает равновесие вправо (в сторону меньшего числа молей газа)' : dn > 0 ? 'смещает равновесие влево (в сторону меньшего числа молей газа)' : 'не влияет на положение равновесия') + '; понижение давления — наоборот.';
    else s += 'Реакция в растворе: давление почти не влияет.';
    $('lechat').innerHTML = s;
    steps(t, dg, K, tz, q, dga);
    drawCharts();
  }
  function steps(t, dg, K, tz, q, dga) {
    var h = '<ol class="steps">';
    function sum(prop) { var plus = [], minus = []; rx.parts.forEach(function (p) { var s = core.sp(p.id); var v = prop === 'H' ? s.H : s.S; var t = (Math.abs(p.nu) === 1 ? '' : fnum(Math.abs(p.nu), 0) + '·') + '(' + fnum(v, 2) + ')'; (p.nu > 0 ? plus : minus).push(t); }); return (plus.join(' + ') || '0') + (minus.length ? ' − ' + (minus.length > 1 ? '[' + minus.join(' + ') + ']' : minus[0]) : ''); }
    h += '<li>ΔH° = Σ ν·ΔfH°(продукты) − Σ ν·ΔfH°(реагенты) = ' + sum('H') + ' = <b>' + fnum(t.dH, 2) + ' кДж/моль</b>.</li>';
    h += '<li>ΔS° = Σ ν·S°(продукты) − Σ ν·S°(реагенты) = ' + sum('S') + ' = <b>' + fnum(t.dS, 2) + ' Дж/(моль·К)</b>.</li>';
    h += '<li>ΔG°(T) = ΔH° − T·ΔS° = ' + fnum(t.dH, 2) + ' − ' + fnum(T, 1) + '·(' + fnum(t.dS / 1000, 5) + ') = <b>' + fnum(dg, 2) + ' кДж/моль</b>.</li>';
    h += '<li>ln K = −ΔG°/(RT) = −(' + fnum(dg, 2) + ')/(' + fnum(core.R(), 5) + '·' + fnum(T, 1) + ') = ' + fnum(-dg / (core.R() * T), 3) + ', поэтому K = <b>' + sci(K) + '</b>.</li>';
    if (tz && tz > 0) h += '<li>ΔG° = 0 при T = ΔH°/ΔS° = <b>' + fnum(tz, 1) + ' K</b> (K = 1).</li>';
    h += '<li>Q по текущим ' + (rx.type === 'gas' ? 'парциальным давлениям (в бар)' : 'концентрациям (моль/л)') + ': Q = <b>' + sci(q) + '</b>; ΔG = ΔG° + RT·ln Q = <b>' + fnum(dga, 2) + ' кДж/моль</b>.</li>';
    h += '</ol>';
    $('steps').innerHTML = h;
  }
  function drawCharts() {
    if (typeof Chart === 'undefined') return;
    var t0 = 200, t1 = 1500, pts1 = [], pts2 = [], i, n = 130;
    if (rx.type === 'sol') { t0 = 250; t1 = 500; }
    for (i = 0; i <= n; i++) { var TT = t0 + (t1 - t0) * i / n; pts1.push({ x: TT, y: core.dG(rx, TT) }); var lk = core.lnK(rx, TT) / Math.LN10; pts2.push({ x: TT, y: Math.max(-60, Math.min(60, lk)) }); }
    function mk(id, pts, yl, col) {
      if (charts[id]) charts[id].destroy();
      charts[id] = new Chart($(id), { type: 'line', data: { datasets: [{ data: pts, borderColor: col, borderWidth: 2.2, pointRadius: 0 }, { data: [{ x: T, y: id === 'chartG' ? core.dG(rx, T) : core.lnK(rx, T) / Math.LN10 }], borderColor: '#c0392b', backgroundColor: '#c0392b', pointRadius: 5, showLine: false }] },
        options: { responsive: true, maintainAspectRatio: false, animation: false, parsing: false, scales: { x: { type: 'linear', title: { display: true, text: 'T, K' } }, y: { title: { display: true, text: yl } } }, plugins: { legend: { display: false }, tooltip: { enabled: false } } } });
    }
    mk('chartG', pts1, 'ΔG°, кДж/моль', '#2f6fde');
    mk('chartK', pts2, 'lg K', '#1a8a4a');
  }
  function init() {
    $('preset').innerHTML = core.PRESETS.map(function (p) { return '<option value="' + p.id + '">' + p.name + ': ' + p.eq + '</option>'; }).join('');
    buildCustom();
    $('preset').onchange = function () { setPreset(this.value); };
    $('mode').onchange = function () { mode = this.value; $('presetBox').hidden = mode !== 'preset'; $('custom').hidden = mode !== 'custom'; if (mode === 'preset') setPreset($('preset').value); else readCustom(); };
    ['Tin', 'Pin', 'Vin'].forEach(function (id) { $(id).oninput = update; });
    setPreset(core.PRESETS[0].id);
    fetch('content/equilibrium-theory.md' + (SITE.ver ? '?v=' + SITE.ver : '')).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.text(); }).then(function (t) { $('theoryBody').innerHTML = mdToHtml(t); }).catch(function (e) { $('theoryBody').innerHTML = '<p class="hint">Не удалось загрузить теорию: ' + html(e.message) + '</p>'; });
    if (window.OlTrainer && window.OlTasks) OlTrainer.create({ before: document.getElementById('theory'), gen: function (r) { return OlTasks.equilibrium(core, r); } });
  }
  SITE.json('data/reference.json').then(function (r) { ref = r; init(); }).catch(function (e) { document.querySelector('main').insertAdjacentHTML('afterbegin', '<p class="warn">Ошибка загрузки справочника: ' + html(e.message) + '</p>'); console.error(e); });
  // T-24: перерисовка при смене темы
  if (typeof document !== 'undefined') document.addEventListener('themechange', function () { if (Object.keys(charts).length) drawCharts(); });
})(typeof window !== 'undefined' ? window : globalThis);
