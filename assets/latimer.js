/* Диаграммы Латимера и Фроста. Ядро без DOM. Данные — data/reference.json (pb.G.*, thermo.G.H2O(ж)).
   Для вида (m атомов элемента, o атомов O, h атомов H, заряд z) на 1 атом элемента:
   g(pH) = [ΔfG° − o·ΔfG°(H2O) − (2o − h)·RT·ln10·pH] / m; все активности = 1.
   E пары (высшая → низшая) = [g(высш.) − g(низш.)] / [(n(высш.) − n(низш.))·F], n = (z + 2o − h)/m. */
(function (root) {
  'use strict';
  var ref = null;
  function setRef(r) { ref = r; }
  function V(k) { var e = ref.values[k]; if (!e) throw new Error('нет значения ' + k); return e.value; }
  function has(k) { return !!(ref.values[k]); }
  var T = 298.15;
  function k10() { return V('const.R') / 1000 * T * Math.LN10; }
  function F() { return V('const.F') / 1000; }
  // вид: [id, подпись, степень окисления, m, o, h, z]
  var S = {
    Mn: ['Mn', 'Mn', 0, 1, 0, 0, 0], Mn2: ['Mn2+', 'Mn²⁺', 2, 1, 0, 0, 2], MnOH2: ['Mn(OH)2', 'Mn(OH)₂', 2, 1, 2, 2, 0],
    MnO2: ['MnO2', 'MnO₂', 4, 1, 2, 0, 0], MnO42: ['MnO4 2-', 'MnO₄²⁻', 6, 1, 4, 0, -2], MnO4: ['MnO4-', 'MnO₄⁻', 7, 1, 4, 0, -1],
    Cr: ['Cr', 'Cr', 0, 1, 0, 0, 0], Cr2: ['Cr2+', 'Cr²⁺', 2, 1, 0, 0, 2], Cr3: ['Cr3+', 'Cr³⁺', 3, 1, 0, 0, 3], CrOH3: ['Cr(OH)3', 'Cr(OH)₃', 3, 1, 3, 3, 0],
    Cr2O7: ['Cr2O7 2-', 'Cr₂O₇²⁻', 6, 2, 7, 0, -2], HCrO4: ['HCrO4-', 'HCrO₄⁻', 6, 1, 4, 1, -1], CrO4: ['CrO4 2-', 'CrO₄²⁻', 6, 1, 4, 0, -2],
    Fe: ['Fe', 'Fe', 0, 1, 0, 0, 0], Fe2: ['Fe2+', 'Fe²⁺', 2, 1, 0, 0, 2], Fe3: ['Fe3+', 'Fe³⁺', 3, 1, 0, 0, 3], FeOH2: ['Fe(OH)2', 'Fe(OH)₂', 2, 1, 2, 2, 0], FeOH3: ['Fe(OH)3', 'Fe(OH)₃', 3, 1, 3, 3, 0],
    Cu: ['Cu', 'Cu', 0, 1, 0, 0, 0], Cu1: ['Cu+', 'Cu⁺', 1, 1, 0, 0, 1], Cu2: ['Cu2+', 'Cu²⁺', 2, 1, 0, 0, 2], Cu2O: ['Cu2O', 'Cu₂O', 1, 2, 1, 0, 0], CuOH2: ['Cu(OH)2', 'Cu(OH)₂', 2, 1, 2, 2, 0],
    Cl2: ['Cl2(г)', 'Cl₂', 0, 2, 0, 0, 0], Clm: ['Cl-', 'Cl⁻', -1, 1, 0, 0, -1], HClO: ['HClO', 'HClO', 1, 1, 1, 1, 0], ClO: ['ClO-', 'ClO⁻', 1, 1, 1, 0, -1], ClO3: ['ClO3-', 'ClO₃⁻', 5, 1, 3, 0, -1], ClO4: ['ClO4-', 'ClO₄⁻', 7, 1, 4, 0, -1],
    N2: ['N2(г)', 'N₂', 0, 2, 0, 0, 0], NH4: ['NH4+', 'NH₄⁺', -3, 1, 0, 4, 1], NH3: ['NH3', 'NH₃', -3, 1, 0, 3, 0], HNO2: ['HNO2', 'HNO₂', 3, 1, 2, 1, 0], NO2: ['NO2-', 'NO₂⁻', 3, 1, 2, 0, -1], NO3: ['NO3-', 'NO₃⁻', 5, 1, 3, 0, -1],
    S: ['S', 'S', 0, 1, 0, 0, 0], H2S: ['H2S', 'H₂S', -2, 1, 0, 2, 0], HS: ['HS-', 'HS⁻', -2, 1, 0, 1, -1], H2SO3: ['H2SO3', 'H₂SO₃', 4, 1, 3, 2, 0], SO3: ['SO3 2-', 'SO₃²⁻', 4, 1, 3, 0, -2], HSO4: ['HSO4-', 'HSO₄⁻', 6, 1, 4, 1, -1], SO4: ['SO4 2-', 'SO₄²⁻', 6, 1, 4, 0, -2],
    Br2: ['Br2', 'Br₂', 0, 2, 0, 0, 0], Brm: ['Br-', 'Br⁻', -1, 1, 0, 0, -1], HBrO: ['HBrO', 'HBrO', 1, 1, 1, 1, 0], BrO: ['BrO-', 'BrO⁻', 1, 1, 1, 0, -1], BrO3: ['BrO3-', 'BrO₃⁻', 5, 1, 3, 0, -1], BrO4: ['BrO4-', 'BrO₄⁻', 7, 1, 4, 0, -1],
    I2: ['I2', 'I₂', 0, 2, 0, 0, 0], Im: ['I-', 'I⁻', -1, 1, 0, 0, -1], HIO: ['HIO', 'HIO', 1, 1, 1, 1, 0], IO: ['IO-', 'IO⁻', 1, 1, 1, 0, -1], IO3: ['IO3-', 'IO₃⁻', 5, 1, 3, 0, -1], IO4: ['IO4-', 'IO₄⁻', 7, 1, 4, 0, -1],
    P: ['P', 'P', 0, 1, 0, 0, 0], PH3: ['PH3', 'PH₃', -3, 1, 0, 3, 0], H3PO2: ['H3PO2', 'H₃PO₂', 1, 1, 2, 3, 0], H2PO2: ['H2PO2-', 'H₂PO₂⁻', 1, 1, 2, 2, -1], H3PO3: ['H3PO3', 'H₃PO₃', 3, 1, 3, 3, 0], HPO3: ['HPO3 2-', 'HPO₃²⁻', 3, 1, 3, 1, -2], H3PO4: ['H3PO4', 'H₃PO₄', 5, 1, 4, 3, 0], PO4: ['PO4 3-', 'PO₄³⁻', 5, 1, 4, 0, -3],
    V: ['V', 'V', 0, 1, 0, 0, 0], V2: ['V2+', 'V²⁺', 2, 1, 0, 0, 2], V3: ['V3+', 'V³⁺', 3, 1, 0, 0, 3], VOa: ['VO.2+', 'VO²⁺', 4, 1, 1, 0, 2], VO2: ['VO2+', 'VO₂⁺', 5, 1, 2, 0, 1], VO4: ['VO4 3-', 'VO₄³⁻', 5, 1, 4, 0, -3],
    O2: ['O2', 'O₂', 0, 2, 2, 0, 0], H2O2: ['H2O2', 'H₂O₂', -1, 2, 2, 2, 0], H2O: ['H2O', 'H₂O', -2, 1, 1, 2, 0]
  };
  // G особых видов, которых нет в pb.G: O2 и H2O (0 и ΔfG воды), H2O2 из E° памятки
  function G(sp) {
    var id = sp[0];
    if (id === 'O2' || id === 'Br2' || id === 'I2' || id === 'P' || id === 'V') return 0;
    if (id === 'H2O') return V('thermo.G.H2O(ж)');
    if (id === 'H2O2') {
      // H2O2 + 2H+ + 2e ⇄ 2H2O: ΔG = −2FE; ключ E.04 кислая среда, иначе E.16 щёлочь: H2O2 + 2e ⇄ 2OH⁻
      if (has('E.04')) return 2 * V('thermo.G.H2O(ж)') + 2 * F() * V('E.04');
      return null;
    }
    return has('pb.G.' + id) ? V('pb.G.' + id) : null;
  }
  function nOf(sp) { return (sp[6] + 2 * sp[4] - sp[5]) / sp[3]; }
  function g(sp, pH) { var gg = G(sp); return (gg - sp[4] * V('thermo.G.H2O(ж)') - (2 * sp[4] - sp[5]) * k10() * pH) / sp[3]; }
  function couple(hi, lo, pH) { return (g(hi, pH) - g(lo, pH)) / ((hi[2] - lo[2]) * F()); }

  // цепочки: от высшей степени окисления к низшей
  var ELEMENTS = [
    { id: 'Mn', name: 'Марганец Mn', acid: ['MnO4', 'MnO42', 'MnO2', 'Mn2', 'Mn'], base: ['MnO4', 'MnO42', 'MnO2', 'MnOH2', 'Mn'] },
    { id: 'Cr', name: 'Хром Cr', acid: ['Cr2O7', 'Cr3', 'Cr2', 'Cr'], base: ['CrO4', 'CrOH3', 'Cr'] },
    { id: 'Fe', name: 'Железо Fe', acid: ['Fe3', 'Fe2', 'Fe'], base: ['FeOH3', 'FeOH2', 'Fe'] },
    { id: 'Cu', name: 'Медь Cu', acid: ['Cu2', 'Cu1', 'Cu'], base: ['CuOH2', 'Cu2O', 'Cu'] },
    { id: 'Cl', name: 'Хлор Cl', acid: ['ClO4', 'ClO3', 'HClO', 'Cl2', 'Clm'], base: ['ClO4', 'ClO3', 'ClO', 'Cl2', 'Clm'] },
    { id: 'N', name: 'Азот N', acid: ['NO3', 'HNO2', 'N2', 'NH4'], base: ['NO3', 'NO2', 'N2', 'NH3'] },
    { id: 'S', name: 'Сера S', acid: ['HSO4', 'H2SO3', 'S', 'H2S'], base: ['SO4', 'SO3', 'S', 'HS'] },
    { id: 'O', name: 'Кислород O', acid: ['O2', 'H2O2', 'H2O'], base: ['O2', 'H2O2', 'H2O'] },
    { id: 'Br', name: 'Бром Br', acid: ['BrO4', 'BrO3', 'HBrO', 'Br2', 'Brm'], base: ['BrO4', 'BrO3', 'BrO', 'Br2', 'Brm'] },
    { id: 'I', name: 'Иод I', acid: ['IO4', 'IO3', 'HIO', 'I2', 'Im'], base: ['IO3', 'IO', 'I2', 'Im'] },
    { id: 'P', name: 'Фосфор P', acid: ['H3PO4', 'H3PO3', 'H3PO2', 'P', 'PH3'], base: ['PO4', 'HPO3', 'H2PO2', 'P', 'PH3'] },
    { id: 'V', name: 'Ванадий V', acid: ['VO2', 'VOa', 'V3', 'V2', 'V'], base: ['VO4', 'V'] }
  ];
  function elements() { return ELEMENTS.filter(function (e) { return chain(e.id, 'acid').length >= 2; }).map(function (e) { return { id: e.id, name: e.name }; }); }
  function elem(id) { for (var i = 0; i < ELEMENTS.length; i++) if (ELEMENTS[i].id === id) return ELEMENTS[i]; return null; }
  // medium: 'acid' (формы кислой среды) | 'base'
  function chain(id, medium, pH) {
    var e = elem(id); if (!e) return [];
    if (pH == null) pH = medium === 'base' ? 14 : 0;
    var list = e[medium === 'base' ? 'base' : 'acid'].map(function (k) { return S[k]; }).filter(function (sp) { return G(sp) != null; });
    // хром(VI) в кислоте: при pH > ~6 преобладает CrO4²⁻, между — HCrO4⁻; выбираем форму с наименьшим g
    if (id === 'Cr' && medium !== 'base') {
      var forms = ['Cr2O7', 'HCrO4', 'CrO4'].map(function (k) { return S[k]; }), best = forms[0];
      forms.forEach(function (f) { if (g(f, pH) < g(best, pH)) best = f; });
      list[0] = best;
    }
    return list.map(function (sp) { return { id: sp[0], label: sp[1], ox: sp[2], sp: sp }; });
  }
  function diagram(id, medium, pH) {
    if (pH == null) pH = medium === 'base' ? 14 : 0;
    var ch = chain(id, medium, pH), steps = [], i;
    for (i = 0; i < ch.length - 1; i++) steps.push({ from: i, to: i + 1, n: ch[i].ox - ch[i + 1].ox, E: couple(ch[i].sp, ch[i + 1].sp, pH) });
    // Фрост: nE° относительно степени окисления 0 (если её нет — относительно низшей в цепочке, со сдвигом)
    var zero = null; ch.forEach(function (c) { if (c.ox === 0) zero = c; });
    var frost = ch.map(function (c) {
      if (c.ox === 0) return { ox: 0, y: 0, label: c.label };
      if (zero) return { ox: c.ox, y: c.ox * couple(c.ox > 0 ? c.sp : zero.sp, c.ox > 0 ? zero.sp : c.sp, pH), label: c.label };
      return null;
    });
    if (!zero) { var ref0 = ch[ch.length - 1]; frost = ch.map(function (c) { return { ox: c.ox, y: c === ref0 ? 0 : (c.ox - ref0.ox) * couple(c.sp, ref0.sp, pH), label: c.label }; }); }
    var nodes = ch.map(function (c, k) {
      var r = { i: k, label: c.label, ox: c.ox, disp: false, comp: false };
      if (k > 0 && k < ch.length - 1) {
        var a = frost[k - 1], b = frost[k], d = frost[k + 1];
        var line = a.y + (d.y - a.y) * (b.ox - a.ox) / (d.ox - a.ox);
        if (b.y > line + 1e-6) r.disp = true; else if (b.y < line - 1e-6) r.comp = true;
        r.dev = b.y - line;
        r.El = steps[k - 1].E; r.Er = steps[k].E;
      }
      return r;
    });
    var stable = 0; frost.forEach(function (f, k) { if (f.y < frost[stable].y) stable = k; });
    return { id: id, medium: medium, pH: pH, chain: ch, steps: steps, frost: frost, nodes: nodes, stable: stable, zeroRef: !!zero };
  }
  // E между двумя видами цепочки i < j
  function between(dg, i, j) {
    var sum = 0, n = 0, parts = [];
    for (var k = i; k < j; k++) { var s = dg.steps[k]; sum += s.n * s.E; n += s.n; parts.push({ from: dg.chain[k].label, to: dg.chain[k + 1].label, n: s.n, E: s.E }); }
    return { E: sum / n, n: n, sum: sum, parts: parts, from: dg.chain[i].label, to: dg.chain[j].label };
  }
  var api = { setRef: setRef, V: V, elements: elements, chain: chain, diagram: diagram, between: between, couple: couple };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.OlLat = api;
})(typeof window !== 'undefined' ? window : this);
var root0 = (typeof module !== 'undefined' && module.exports) ? module.exports : window.OlLat;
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

(function () {
  'use strict';
  var L = root0, ref = null, chart = null, dg = null, sel = [];
  function $(id) { return document.getElementById(id); }
  function f(x, d) { return x.toFixed(d).replace('.', ',').replace('-', '−'); }
  function sgn(x) { return x >= 0 ? '+' : '−'; }
  function medium() { return $('medium').value === 'base' ? 'base' : 'acid'; }
  function pH() {
    var m = $('medium').value;
    if (m === 'acid') return 0;
    if (m === 'base') return 14;
    var v = parseFloat(String($('pHv').value).replace(',', '.'));
    return isFinite(v) ? Math.min(14, Math.max(0, v)) : 0;
  }
  function forms() { return $('medium').value === 'custom' ? $('forms').value : medium(); }

  function latimerHtml() {
    var h = '<div class="lat"><div class="latrow">', i;
    for (i = 0; i < dg.chain.length; i++) {
      var n = dg.nodes[i], cls = 'sp' + (sel.indexOf(i) >= 0 ? ' sel' : '') + (i === dg.stable ? ' stable' : '');
      h += '<button type="button" class="' + cls + '" data-i="' + i + '">' + n.label + '<small>' + (n.ox > 0 ? '+' : n.ox < 0 ? '−' : '') + Math.abs(n.ox) + '</small>';
      if (n.disp) h += '<em class="bd disp">диспроп.</em>';
      h += '</button>';
      if (i < dg.steps.length) h += '<span class="arr"><span class="ev">' + f(dg.steps[i].E, 3) + '</span><span class="ln">→</span><span class="nn">' + dg.steps[i].n + 'e⁻</span></span>';
    }
    return h + '</div></div>';
  }
  function infoHtml() {
    var h = '', i;
    var ds = dg.nodes.filter(function (n) { return n.disp; });
    h += '<p>Самая устойчивая степень окисления (минимум на диаграмме Фроста): <b>' + dg.chain[dg.stable].label + '</b>.</p>';
    h += ds.length ? '<p>Склонны к диспропорционированию: <b>' + ds.map(function (n) { return n.label; }).join(', ') + '</b>.</p>' : '<p>Склонных к диспропорционированию видов нет.</p>';
    if (sel.length === 2) {
      var a = Math.min(sel[0], sel[1]), b = Math.max(sel[0], sel[1]), r = L.between(dg, a, b);
      h += '<div class="tap"><b>E(' + r.from + ' / ' + r.to + ') = ' + f(r.E, 3) + ' В</b> (' + r.n + 'e⁻)<div class="steps">E = Σ nᵢEᵢ / Σ nᵢ = (';
      h += r.parts.map(function (p) { return p.n + '·' + f(p.E, 3); }).join(' + ') + ') / ' + r.n + ' = ' + f(r.sum, 3) + ' / ' + r.n + ' = ' + f(r.E, 3) + ' В.<br>';
      h += r.parts.map(function (p) { return p.from + ' → ' + p.to + ': ' + p.n + 'e⁻, E = ' + f(p.E, 3) + ' В'; }).join('<br>') + '</div></div>';
    } else if (sel.length === 1) {
      var n = dg.nodes[sel[0]], fr = dg.frost[sel[0]];
      h += '<div class="tap"><b>' + n.label + '</b> (степень окисления ' + n.ox + '), nE° = ' + f(fr.y, 2) + ' В.';
      if (sel[0] > 0 && sel[0] < dg.chain.length - 1) {
        h += '<div class="steps">Слева E = ' + f(n.El, 3) + ' В, справа E = ' + f(n.Er, 3) + ' В. ';
        if (n.disp) h += 'E справа больше, чем слева, и точка лежит выше прямой между соседями (на ' + f(n.dev, 2) + ' В): вид склонен к <b>диспропорционированию</b>.';
        else h += 'Точка лежит ниже прямой между соседями (на ' + f(-n.dev, 2) + ' В): выгодно <b>сопропорционирование</b> соседей с образованием этого вида; сам он устойчив к диспропорционированию.';
        h += '</div>';
      } else h += '<div class="steps">Крайний вид цепочки: диспропорционирование не рассматривается.</div>';
      h += '<div class="hint">Коснитесь второго вида — посчитаем E между ними.</div></div>';
    } else h += '<p class="hint">Коснитесь вида — объяснение; двух видов — E° между ними с расчётом.</p>';
    return h;
  }
  var frostPlugin = { id: 'fp', afterDatasetsDraw: function (ch) {
    if (!dg) return; var g = ch.ctx, xs = ch.scales.x, ys = ch.scales.y;
    g.save(); g.font = '11px system-ui,sans-serif'; g.textAlign = 'center';
    dg.frost.forEach(function (p, i) {
      var x = xs.getPixelForValue(p.ox), y = ys.getPixelForValue(p.y), n = dg.nodes[i];
      g.beginPath(); g.arc(x, y, sel.indexOf(i) >= 0 ? 7 : 5, 0, 7);
      g.fillStyle = n.disp ? '#c0392b' : (i === dg.stable ? '#1a8a4a' : '#1f4fa8'); g.fill();
      g.fillStyle = (window.SITE && SITE.isDark ? SITE.isDark() : window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches) ? '#e6eaf2' : '#1f2a44'; g.fillText(p.label, Math.min(Math.max(x, xs.left + 24), xs.right - 24), y - 10);
    });
    g.restore();
  } };
  function draw() {
    if (chart) chart.destroy();
    var pts = dg.frost.map(function (p) { return { x: p.ox, y: p.y }; });
    chart = new Chart($('chart'), { type: 'line', data: { datasets: [{ data: pts, borderColor: '#9aa7bd', borderWidth: 1.5, pointRadius: 0 }] },
      options: { responsive: true, maintainAspectRatio: false, animation: false, parsing: false,
        onClick: function (ev, els, ch) {
          var x = ch.scales.x.getValueForPixel(ev.x), best = 0;
          dg.frost.forEach(function (p, i) { if (Math.abs(p.ox - x) < Math.abs(dg.frost[best].ox - x)) best = i; });
          pick(best);
        },
        scales: { x: { type: 'linear', reverse: true, title: { display: true, text: 'степень окисления' }, ticks: { stepSize: 1 } }, y: { title: { display: true, text: 'nE°, В' } } },
        plugins: { legend: { display: false } } }, plugins: [frostPlugin] });
  }
  function pick(i) {
    var k = sel.indexOf(i);
    if (k >= 0) sel.splice(k, 1); else { sel.push(i); if (sel.length > 2) sel.shift(); }
    render(false);
  }
  function render(redraw) {
    dg = L.diagram($('elem').value, forms(), pH());
    $('lat').innerHTML = latimerHtml();
    [].forEach.call($('lat').querySelectorAll('.sp'), function (b) { b.onclick = function () { pick(+b.dataset.i); }; });
    $('res').innerHTML = infoHtml();
    $('cond').textContent = 'pH = ' + f(dg.pH, dg.pH % 1 ? 1 : 0) + ', формы ' + (dg.medium === 'base' ? 'щелочной' : 'кислой') + ' среды. Потенциалы в вольтах.';
    if (redraw !== false) draw(); else chart.update('none');
  }
  function init(r) {
    ref = r; L.setRef(ref);
    $('elem').innerHTML = L.elements().map(function (e) { return '<option value="' + e.id + '"' + (e.id === 'Mn' ? ' selected' : '') + '>' + e.name + '</option>'; }).join('');
    function upd() { $('customBox').hidden = $('medium').value !== 'custom'; sel = []; render(); }
    $('elem').onchange = upd; $('medium').onchange = upd; $('forms').onchange = function () { sel = []; render(); };
    $('pHv').oninput = function () { sel = []; render(); };
    render();
    fetch('content/latimer-theory.md' + (window.SITE && SITE.ver ? '?v=' + SITE.ver : '')).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.text(); }).then(function (t) { $('theoryBody').innerHTML = mdToHtml(t); }).catch(function () { $('theoryBody').innerHTML = '<p class="hint">Не удалось загрузить теорию.</p>'; });
  }
  if (typeof document !== 'undefined') {
    document.addEventListener('DOMContentLoaded', function () {
      SITE.json('data/reference.json').then(init).catch(function () { $('res').textContent = 'Не удалось загрузить данные.'; });
    });
  }
  // T-24: перерисовка при смене темы
  if (typeof document !== 'undefined') document.addEventListener('themechange', function () { if (chart) draw(); });
})();
function html(s) { return String(s).replace(/[&<>]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]; }); }
  if (typeof Chart !== 'undefined' && (window.SITE && SITE.isDark ? SITE.isDark() : typeof window !== 'undefined' && window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches)) { Chart.defaults.color = '#c9d2e3'; Chart.defaults.borderColor = 'rgba(201,210,227,0.25)'; }
