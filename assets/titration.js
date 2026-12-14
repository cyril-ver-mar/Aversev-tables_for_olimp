/* Кривые титрования: кислотно-основное, комплексонометрия (ЭДТА), осадительное, окислительно-восстановительное.
   Ядро без DOM — работает в браузере и в Node. Данные — data/reference.json. */
(function (root) {
  'use strict';
  var ref = null;
  function setRef(r) { ref = r; }
  function V(k) { var e = ref.values[k]; if (!e) throw new Error('нет значения ' + k); return e.value; }
  function Kw() { return V('const.Kw'); }
  function bisect(f, a, b, n) { var fa = f(a), m, fm, i; for (i = 0; i < (n || 200); i++) { m = (a + b) / 2; fm = f(m); if (fm === 0) return m; if ((fm > 0) === (fa > 0)) { a = m; fa = fm; } else b = m; } return (a + b) / 2; }

  // ---------- кислотно-основное ----------
  // Раствор: компоненты [{type:'sa'|'sb'|'wa'|'wb', C, Ka:[...]}] — аналитические концентрации в смеси.
  // Зарядовый баланс решается бисекцией по lg[H+].
  function acidCharge(comps, h) {
    var q = h - Kw() / h;
    comps.forEach(function (c) {
      if (!c.C) return;
      if (c.type === 'sa') q -= c.C;            // анион сильной кислоты
      else if (c.type === 'sb') q += c.C;       // катион сильного основания
      else if (c.type === 'wa') {              // HnA: средний заряд анионов
        var K = c.Ka, n = K.length, hpow = Math.pow(h, n), D = hpow, term = 1, num = 0, j;
        for (j = 1; j <= n; j++) { term *= K[j - 1]; var t = term * Math.pow(h, n - j); D += t; num += j * t; }
        q -= c.C * num / D;
      } else if (c.type === 'wb') {            // B + H+ ⇄ BH+: Ka сопряжённой кислоты = Kw/Kb
        var Ka = Kw() / c.Kb; q += c.C * h / (h + Ka);
      }
    });
    return q;
  }
  function pHmix(comps) { var x = bisect(function (lx) { return acidCharge(comps, Math.pow(10, lx)); }, -16, 2, 140); return -x; }

  // ---------- комплексонометрия ----------
  function edtaAlpha4(pH) { // доля Y⁴⁻
    var h = Math.pow(10, -pH), K = [1, 2, 3, 4].map(function (i) { return Math.pow(10, -V('tit.EDTA.pKa' + i)); });
    var s = 1, term = 1;
    for (var j = 1; j <= 4; j++) { term *= h / K[4 - j]; s += term; }
    return 1 / s;
  }
  function complexCurve(o, v) { // o: CM, VM, CY, lgK, pH
    var Vt = o.VM + v, cm = o.CM * o.VM / Vt, cy = o.CY * v / Vt;
    var Kc = Math.pow(10, o.lgK) * edtaAlpha4(o.pH);
    // Kc = [MY]/([M]·[Y']); [M] + [MY] = cm; [Y'] + [MY] = cy
    var a = Kc, b = Kc * (cy - cm) + 1, c = -cm;
    var m = (-b + Math.sqrt(b * b - 4 * a * c)) / (2 * a);
    if (!(m > 0)) m = cm - cy;
    return -Math.log10(Math.max(m, 1e-30));
  }

  // ---------- осадительное ----------
  function precipCurve(o, v) { // o: CAg, VAg, halides [{C, V, Ksp}] — Ag⁺ в колбе, галогениды в титранте; или наоборот (swap)
    var Vt = o.VAg + v, s;
    var TAg = o.CAg * o.VAg / Vt, TX = o.halides.map(function (x) { return x.C * v / Vt; });
    if (o.swap) { // галогениды в колбе, Ag⁺ — титрант
      TAg = o.CAg * v / Vt; TX = o.halides.map(function (x) { return x.C * o.VAg / Vt; });
    }
    var K = o.halides.map(function (x) { return x.Ksp; });
    var f = function (ls) { var sg = Math.pow(10, ls), p = 0; for (var i = 0; i < K.length; i++) p += Math.max(0, TX[i] - K[i] / sg); return sg + p - TAg; };
    s = Math.pow(10, bisect(f, -25, 2, 160));
    return -Math.log10(s);
  }

  // ---------- редокс ----------
  // Аналит — восстановитель Red (Fe²⁺), титрант — окислитель. До т.э. — пара аналита, после — пара титранта.
  function redoxCurve(o, v) { // o: CR, VR, CT, nT (число электронов титранта), E_R, E_T, pH (для MnO₄⁻), hdep
    var nR = 1, nT = o.nT, eq = o.CR * o.VR / (o.CT * nT); // v_eq: CT·v·nT = CR·VR
    var ET = o.ET + (o.hdep ? -(0.05916 * 8 / 5) * o.pH : 0);
    var f = v / eq;
    if (v <= 0) return o.ER - 0.4;
    if (Math.abs(v - eq) < 1e-9 * eq) return (nR * o.ER + nT * ET) / (nR + nT);
    if (v < eq) return o.ER + 0.05916 / nR * Math.log10(f / (1 - f));
    return ET + 0.05916 / nT * Math.log10(f - 1);
  }

  var api = { setRef: setRef, V: V, bisect: bisect, acidCharge: acidCharge, pHmix: pHmix, edtaAlpha4: edtaAlpha4, complexCurve: complexCurve, precipCurve: precipCurve, redoxCurve: redoxCurve };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.OlTitr = api;
})(typeof window !== 'undefined' ? window : this);
var root0 = (typeof module !== 'undefined' && module.exports) ? module.exports : window.OlTitr;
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

// ================= интерфейс =================
(function () {
  if (typeof document === 'undefined') return;
  var T = root0;
  function $(id) { return document.getElementById(id); }
  function num(id) { var x = parseFloat(String($(id).value).replace(',', '.')); return isFinite(x) ? x : NaN; }
  function f(x, d) { if (!isFinite(x)) return '—'; return x.toFixed(d == null ? 2 : d).replace('.', ',').replace('-', '−'); }
  function fmtC(x) { return String(+x.toPrecision(3)).replace('.', ','); }
  var ref = null, chart = null, mode = 'ab', curve = null;
  var SUP = { '-': '⁻', '+': '⁺', '2': '²', '3': '³', '4': '⁴' };

  // ---- описания систем ----
  var ACIDS = {
    HCl: { name: 'HCl (сильная)', type: 'sa', strong: true },
    AcOH: { name: 'CH₃COOH', type: 'wa', ka: ['Ka.CH3COOH'] },
    HCOOH: { name: 'HCOOH', type: 'wa', ka: ['Ka.HCOOH'] },
    HF: { name: 'HF', type: 'wa', ka: ['Ka.HF'] },
    H3PO4: { name: 'H₃PO₄', type: 'wa', ka: ['Ka.H3PO4', 'Ka.H2PO4-', 'Ka.HPO42-'] },
    H2CO3: { name: 'H₂CO₃', type: 'wa', ka: ['Ka.H2CO3', 'Ka.HCO3-'] },
    H2C2O4: { name: 'H₂C₂O₄', type: 'wa', ka: ['Ka.H2C2O4'] }
  };
  var BASES = {
    NaOH: { name: 'NaOH (сильное)', type: 'sb', strong: true },
    NH3: { name: 'NH₃·H₂O (слабое)', type: 'wb', kb: 'Kb.NH3' }
  };
  function comp(def, C) { var c = { type: def.type, C: C }; if (def.ka) c.Ka = def.ka.map(function (k) { return T.V(k); }); if (def.kb) c.Kb = T.V(def.kb); return c; }
  function opts(sel, obj, val) { sel.innerHTML = Object.keys(obj).map(function (k) { return '<option value="' + k + '"' + (k === val ? ' selected' : '') + '>' + obj[k].name + '</option>'; }).join(''); }

  var METALS = { CaY: 'Ca²⁺', MgY: 'Mg²⁺', ZnY: 'Zn²⁺', CuY: 'Cu²⁺' };
  var HAL = { Cl: { name: 'Cl⁻', k: 'Ksp.AgCl' }, Br: { name: 'Br⁻', k: 'Ksp.AgBr' }, I: { name: 'I⁻', k: 'Ksp.AgI' }, ClBr: { name: 'Cl⁻ + Br⁻', mix: ['Cl', 'Br'] }, ClI: { name: 'Cl⁻ + I⁻', mix: ['Cl', 'I'] }, BrI: { name: 'Br⁻ + I⁻', mix: ['Br', 'I'] }, all: { name: 'Cl⁻ + Br⁻ + I⁻', mix: ['Cl', 'Br', 'I'] } };
  var OX = { Ce: { name: 'Ce⁴⁺', n: 1, e: 'tit.E.Ce' }, Mn: { name: 'MnO₄⁻ (кислая среда)', n: 5, e: 'E.05', hdep: true } };

  // ---- расчёт кривой ----
  function compute() {
    var pts = [], eqs = [], ylab = '', v, i, Vmax;
    if (mode === 'ab') {
      var an = $('abAn').value, ti = $('abTi').value, dir = $('abDir').value;
      var A = dir === 'acid' ? ACIDS[an] : BASES[an], Tt = dir === 'acid' ? BASES[ti] : ACIDS[ti];
      var C0 = num('abC0'), V0 = num('abV0'), Ct = num('abCt');
      var nEq = A.ka ? A.ka.length : 1;
      if (dir === 'base') nEq = 1;
      var eq1 = C0 * V0 / Ct;
      for (i = 1; i <= nEq; i++) eqs.push(eq1 * i);
      Vmax = eq1 * (nEq + 0.6);
      for (i = 0; i <= 300; i++) {
        v = Vmax * i / 300; if (Math.abs(v - eq1) < 1e-12) continue;
        var Vt = V0 + v;
        pts.push({ x: v, y: T.pHmix([comp(A, C0 * V0 / Vt), comp(Tt, Ct * v / Vt)]) });
      }
      ylab = 'pH';
      curve = { pts: pts, eqs: eqs, ylab: ylab, eq1: eq1, A: A, Tt: Tt, C0: C0, V0: V0, Ct: Ct, dir: dir, an: an, ti: ti };
    } else if (mode === 'cx') {
      var m = $('cxM').value, CM = num('cxC0'), VM = num('cxV0'), CY = num('cxCt'), pH = num('cxpH');
      var lgK = T.V('tit.lgK.' + m), eq = CM * VM / CY;
      Vmax = eq * 1.6;
      var o = { CM: CM, VM: VM, CY: CY, lgK: lgK, pH: pH };
      for (i = 0; i <= 300; i++) { v = Vmax * i / 300; pts.push({ x: v, y: T.complexCurve(o, v) }); }
      curve = { pts: pts, eqs: [eq], ylab: 'pM', eq1: eq, lgK: lgK, pH: pH, m: m, o: o };
    } else if (mode === 'pr') {
      var h = HAL[$('prH').value], CAg = num('prC0'), VAg = num('prV0'), CX = num('prCt');
      var list = h.mix || [$('prH').value];
      var hals = list.map(function (k) { return { C: CX, V: VAg, Ksp: T.V(HAL[k].k), name: HAL[k].name }; });
      // галогениды в колбе, Ag⁺ — титрант: ступени по возрастанию растворимости? Осаждается сначала наименее растворимый (AgI)
      var order = hals.slice().sort(function (a, b) { return a.Ksp - b.Ksp; });
      var cum = 0; order.forEach(function (x) { cum += CX * VAg / CAg; eqs.push(cum); });
      Vmax = cum * 1.4;
      var op = { CAg: CAg, VAg: VAg, swap: true, halides: hals.map(function (x) { return { C: x.C, Ksp: x.Ksp }; }) };
      for (i = 1; i <= 300; i++) { v = Vmax * i / 300; pts.push({ x: v, y: T.precipCurve(op, v) }); }
      curve = { pts: pts, eqs: eqs, ylab: 'pAg', eq1: eqs[0], order: order, CAg: CAg };
    } else {
      var ox = OX[$('rxOx').value], CR = num('rxC0'), VR = num('rxV0'), CT = num('rxCt'), pHr = num('rxpH');
      var eqr = CR * VR / (CT * ox.n);
      Vmax = eqr * 1.6;
      var orr = { CR: CR, VR: VR, CT: CT, nT: ox.n, ER: T.V('E.18'), ET: T.V(ox.e), pH: pHr, hdep: ox.hdep };
      for (i = 1; i <= 300; i++) { v = Vmax * i / 300; pts.push({ x: v, y: T.redoxCurve(orr, v) }); }
      curve = { pts: pts, eqs: [eqr], ylab: 'E, В', eq1: eqr, ox: ox, orr: orr };
    }
    draw();
    info();
  }
  function yAt(v) { // линейная интерполяция
    var p = curve.pts; if (v <= p[0].x) return p[0].y; for (var i = 1; i < p.length; i++) if (p[i].x >= v) { var a = p[i - 1], b = p[i]; return a.y + (b.y - a.y) * (v - a.x) / (b.x - a.x); } return p[p.length - 1].y;
  }
  function indicators() {
    if (mode === 'ab') return [['mo', 'Метиловый оранжевый'], ['mr', 'Метиловый красный'], ['btb', 'Бромтимоловый синий'], ['pp', 'Фенолфталеин']].map(function (a) { return { id: a[0], name: a[1], r: T.V('tit.ind.' + a[0]) }; });
    if (mode === 'cx') return [{ id: 'ebt', name: 'Эриохром чёрный T', r: T.V('tit.ind.ebt') }];
    if (mode === 'rx') return [{ id: 'ferroin', name: 'Ферроин', r: T.V('tit.ind.ferroin') }];
    return [];
  }
  var bandPlugin = { id: 'bands', beforeDatasetsDraw: function (ch) {
    if (!$('showInd').checked) return;
    var ya = ch.scales.y, xa = ch.scales.x, g = ch.ctx;
    indicators().forEach(function (ind, k) {
      if ($('ind').value !== 'all' && $('ind').value !== ind.id) return;
      var y1 = ya.getPixelForValue(ind.r[1]), y0 = ya.getPixelForValue(ind.r[0]);
      g.save(); g.fillStyle = ['rgba(240,160,32,.22)', 'rgba(224,86,79,.20)', 'rgba(59,111,216,.18)', 'rgba(155,89,182,.18)'][k % 4];
      g.fillRect(xa.left, Math.min(y0, y1), xa.right - xa.left, Math.abs(y1 - y0));
      g.fillStyle = '#555'; g.font = '10px system-ui,sans-serif'; g.textAlign = 'right'; g.fillText(ind.name, xa.right - 3, Math.min(y0, y1) + 10); g.restore();
    });
  } };
  var eqPlugin = { id: 'eqs', afterDatasetsDraw: function (ch) {
    var ya = ch.scales.y, xa = ch.scales.x, g = ch.ctx;
    curve.eqs.forEach(function (e, i) {
      var x = xa.getPixelForValue(e); g.save(); g.strokeStyle = '#c0392b'; g.setLineDash([4, 3]); g.beginPath(); g.moveTo(x, ya.top); g.lineTo(x, ya.bottom); g.stroke();
      g.fillStyle = '#c0392b'; g.font = '11px system-ui,sans-serif'; g.textAlign = 'center'; g.fillText('т.э.' + (curve.eqs.length > 1 ? ' ' + (i + 1) : ''), x, ya.top + 10); g.restore();
    });
  } };
  function draw() {
    var ds = [{ label: curve.ylab, data: curve.pts, borderColor: '#1f4fa8', borderWidth: 2, pointRadius: 0, yAxisID: 'y' }];
    if ($('showDer').checked) {
      var d = []; for (var i = 1; i < curve.pts.length; i++) { var a = curve.pts[i - 1], b = curve.pts[i]; d.push({ x: (a.x + b.x) / 2, y: (b.y - a.y) / (b.x - a.x) }); }
      ds.push({ label: 'd(' + curve.ylab + ')/dV', data: d, borderColor: '#e07b1a', borderWidth: 1.4, pointRadius: 0, yAxisID: 'y2' });
    }
    var cfg = { type: 'line', data: { datasets: ds }, options: { responsive: true, maintainAspectRatio: false, animation: false, parsing: false,
      scales: { x: { type: 'linear', title: { display: true, text: 'V титранта, мл' } }, y: { title: { display: true, text: curve.ylab } }, y2: { position: 'right', display: $('showDer').checked, grid: { drawOnChartArea: false }, title: { display: true, text: 'производная' } } },
      plugins: { legend: { display: $('showDer').checked, labels: { boxWidth: 14 } } } } };
    if (chart) chart.destroy();
    chart = new Chart($('chart'), Object.assign(cfg, { plugins: [bandPlugin, eqPlugin] }));
  }
  function info() {
    var h = '', eqs = curve.eqs;
    h += '<p>Точки эквивалентности: ' + eqs.map(function (e, i) { return '<b>' + f(e, 2) + ' мл</b> (' + curve.ylab + ' = ' + f(yAt(e), 2) + ')'; }).join('; ') + '.</p>';
    var inds = indicators();
    if (inds.length) {
      h += '<ul class="inds">' + inds.map(function (ind) {
        var verdicts = eqs.map(function (e, i) {
          var lo = yAt(e * 0.99), hi = yAt(Math.min(e * 1.01, curve.pts[curve.pts.length - 1].x));
          var a = Math.min(lo, hi), b = Math.max(lo, hi), yeq = yAt(e);
          var inside = yeq >= ind.r[0] && yeq <= ind.r[1];
          var overlap = ind.r[1] >= a && ind.r[0] <= b;
          return (eqs.length > 1 ? 'т.э.' + (i + 1) + ': ' : '') + (inside ? '<b class="ok">подходит</b> (значение в т.э. внутри интервала)' : overlap ? '<b class="ok">подходит</b> (интервал попадает на скачок ±1 %)' : '<b class="no">не подходит</b> (скачок ' + f(a, 2) + '…' + f(b, 2) + ')');
        });
        return '<li><b>' + ind.name + '</b> ' + f(ind.r[0], 2) + '–' + f(ind.r[1], 2) + ': ' + verdicts.join('; ') + '</li>';
      }).join('') + '</ul>';
    }
    if (mode === 'cx') h += '<p>lg K = ' + f(curve.lgK, 1) + '; α(Y⁴⁻) при pH ' + f(curve.pH, 1) + ' = ' + T.edtaAlpha4(curve.pH).toExponential(2).replace('.', ',') + '; lg K′ = lg K + lg α = ' + f(curve.lgK + Math.log10(T.edtaAlpha4(curve.pH)), 2) + '.</p>';
    if (mode === 'pr' && curve.order.length > 1) h += '<p>Сначала осаждается наименее растворимый галогенид: ' + curve.order.map(function (x) { return x.name; }).join(', затем ') + '.</p>';
    if (mode === 'rx') h += '<p>E°(Fe³⁺/Fe²⁺) = ' + f(T.V('E.18'), 2) + ' В; титрант: E° = ' + f(T.V(curve.ox.e), 2) + ' В' + (curve.ox.hdep ? ' (зависит от pH: E = E° + (0,059/5)·lg[H⁺]⁸)' : '') + '.</p>';
    $('res').innerHTML = h;
  }
  function fillInd() {
    var inds = indicators();
    $('indWrap').hidden = !inds.length;
    $('ind').innerHTML = '<option value="all">все</option>' + inds.map(function (i) { return '<option value="' + i.id + '">' + i.name + '</option>'; }).join('');
  }
  function setMode(m) {
    mode = m; ['ab', 'cx', 'pr', 'rx'].forEach(function (k) { $('pan-' + k).hidden = k !== m; });
    [].forEach.call($('modes').children, function (b) { b.classList.toggle('on', b.dataset.m === m); });
    fillInd(); compute();
  }
  function abDir() {
    var d = $('abDir').value;
    if (d === 'acid') { opts($('abAn'), ACIDS, 'AcOH'); opts($('abTi'), BASES, 'NaOH'); $('abAnL').textContent = 'В колбе (кислота)'; $('abTiL').textContent = 'Титрант (основание)'; }
    else { opts($('abAn'), BASES, 'NH3'); opts($('abTi'), ACIDS, 'HCl'); $('abAnL').textContent = 'В колбе (основание)'; $('abTiL').textContent = 'Титрант (кислота)'; }
  }

  // ---- тренажёр ----
  var task = null;
  function rnd(a, b, step) { var n = Math.round((b - a) / step); return +(a + step * Math.floor(Math.random() * (n + 1))).toFixed(4); }
  function newTask() {
    var acids = ['HCl', 'AcOH', 'HCOOH', 'HF'], ak = acids[Math.floor(Math.random() * acids.length)];
    var C0 = rnd(0.05, 0.2, 0.05), V0 = [10, 20, 25][Math.floor(Math.random() * 3)], Ct = rnd(0.05, 0.2, 0.05);
    var veq = C0 * V0 / Ct, kind = Math.random() < 0.35 ? 'veq' : 'ph';
    var frac = [0, 0.25, 0.5, 0.75, 0.9, 1.1, 1.5][Math.floor(Math.random() * 7)], v = kind === 'veq' ? null : +(veq * frac).toFixed(2);
    task = { ak: ak, C0: C0, V0: V0, Ct: Ct, veq: veq, kind: kind, v: v };
    var A = ACIDS[ak];
    var q = kind === 'veq' ? 'Найдите объём NaOH в точке эквивалентности (мл).' : 'Найдите pH раствора после добавления ' + f(v, 2) + ' мл NaOH.';
    $('taskText').innerHTML = 'Титруют ' + f(V0, 0) + ',0 мл ' + fmtC(C0) + ' М раствора <b>' + A.name + '</b> раствором NaOH с концентрацией ' + fmtC(Ct) + ' М. ' + q;
    $('ans').value = ''; $('tres').textContent = ''; $('tsol').hidden = true;
  }
  function taskAnswer() {
    var A = ACIDS[task.ak];
    if (task.kind === 'veq') return task.veq;
    var Vt = task.V0 + task.v;
    return T.pHmix([comp(A, task.C0 * task.V0 / Vt), comp(BASES.NaOH, task.Ct * task.v / Vt)]);
  }
  function solution() {
    var A = ACIDS[task.ak], s = [], veq = task.veq;
    s.push('Точка эквивалентности: V(т.э.) = C₀·V₀ / C(NaOH) = ' + fmtC(task.C0) + '·' + f(task.V0, 0) + ' / ' + fmtC(task.Ct) + ' = <b>' + f(veq, 2) + ' мл</b>.');
    if (task.kind === 'ph') {
      var v = task.v, Vt = task.V0 + v, nA = task.C0 * task.V0, nB = task.Ct * v;
      s.push('Добавлено ' + f(v, 2) + ' мл; общий объём ' + f(Vt, 2) + ' мл. n(кислоты) = ' + fmtC(nA) + ' ммоль, n(NaOH) = ' + fmtC(nB) + ' ммоль.');
      if (v === 0) s.push(A.strong ? 'До начала титрования — сильная кислота: pH = −lg C₀.' : 'Слабая кислота: pH ≈ ½(pKa − lg C₀) — как ориентир; точное значение из уравнения.');
      else if (v < veq - 1e-9) s.push(A.strong ? 'Избыток сильной кислоты: [H⁺] = (n(кислоты) − n(NaOH)) / V.' : 'Буферная область: pH ≈ pKa + lg(n(соли)/n(кислоты)) — ориентир.');
      else if (Math.abs(v - veq) < 1e-9) s.push(A.strong ? 'В точке эквивалентности — раствор соли сильной кислоты и сильного основания: pH = 7.' : 'В точке эквивалентности — соль слабой кислоты (гидролиз): pH > 7.');
      else s.push('После точки эквивалентности pH определяется избытком NaOH: [OH⁻] = (n(NaOH) − n(кислоты)·экв) / V.');
      s.push('Точный расчёт — из уравнения зарядового баланса, решённого относительно [H⁺] (без приближений): <b>pH = ' + f(taskAnswer(), 2) + '</b>.');
    }
    return '<ol>' + s.map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ol>';
  }
  function check() {
    var a = parseFloat(String($('ans').value).replace(',', '.')), want = taskAnswer();
    if (!isFinite(a)) { $('tres').textContent = 'Введите число.'; return; }
    var tol = task.kind === 'veq' ? 0.01 * want + 0.011 : 0.06;
    var ok = Math.abs(a - want) <= tol;
    $('tres').innerHTML = ok ? '<b class="ok">Верно!</b> Ответ: ' + f(want, 2) + '.' : '<b class="no">Пока неверно.</b> Правильный ответ: ' + f(want, 2) + '.';
    $('tsol').innerHTML = solution(); $('tsol').hidden = false;
  }

  function init(r) {
    ref = r; T.setRef(r);
    abDir();
    $('modes').onclick = function (e) { var b = e.target.closest('button'); if (b) setMode(b.dataset.m); };
    $('abDir').onchange = function () { abDir(); compute(); };
    document.querySelectorAll('main input, main select').forEach(function (el) { if (el.id !== 'ans') { el.addEventListener('input', compute); el.addEventListener('change', compute); } });
    $('btnNew').onclick = newTask; $('btnCheck').onclick = check; $('btnSol').onclick = function () { $('tsol').innerHTML = solution(); $('tsol').hidden = false; };
    newTask(); setMode('ab');
    fetch('content/titration-theory.md' + (window.SITE && SITE.ver ? '?v=' + SITE.ver : '')).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.text(); }).then(function (t) { $('theoryBody').innerHTML = mdToHtml(t); }).catch(function (e) { $('theoryBody').innerHTML = '<p class="hint">Не удалось загрузить теорию.</p>'; });
  }
  SITE.json('data/reference.json').then(init).catch(function (e) { document.querySelector('main').insertAdjacentHTML('afterbegin', '<p class="warn">Ошибка загрузки данных: ' + e.message + '</p>'); });
})();
  if (typeof Chart !== 'undefined' && (window.SITE && SITE.isDark ? SITE.isDark() : typeof window !== 'undefined' && window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches)) { Chart.defaults.color = '#c9d2e3'; Chart.defaults.borderColor = 'rgba(201,210,227,0.25)'; }
