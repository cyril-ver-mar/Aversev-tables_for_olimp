/* Буферные растворы. Ядро без DOM. Точный pH — зарядовый баланс из titration.js (OlTitr.pHmix). Ka, Kb — data/reference.json. */
(function (root) {
  'use strict';
  var ref = null, T = null;
  function setRef(r, titr) { ref = r; T = titr; T.setRef(r); }
  function V(k) { return ref.values[k].value; }
  // системы: пары. kind acid: HnA, пара j (кислотная форма потеряла j протонов); kind base: B/BH+
  var SYS = [
    { id: 'AcOH', name: 'CH₃COOH / CH₃COO⁻', kind: 'acid', ka: ['Ka.CH3COOH'], forms: ['CH₃COOH', 'CH₃COO⁻'] },
    { id: 'HCOOH', name: 'HCOOH / HCOO⁻', kind: 'acid', ka: ['Ka.HCOOH'], forms: ['HCOOH', 'HCOO⁻'] },
    { id: 'HF', name: 'HF / F⁻', kind: 'acid', ka: ['Ka.HF'], forms: ['HF', 'F⁻'] },
    { id: 'HNO2', name: 'HNO₂ / NO₂⁻', kind: 'acid', ka: ['Ka.HNO2'], forms: ['HNO₂', 'NO₂⁻'] },
    { id: 'HCN', name: 'HCN / CN⁻', kind: 'acid', ka: ['Ka.HCN'], forms: ['HCN', 'CN⁻'] },
    { id: 'H3PO4-1', name: 'H₃PO₄ / H₂PO₄⁻', kind: 'acid', ka: ['Ka.H3PO4', 'Ka.H2PO4-', 'Ka.HPO42-'], j: 0, forms: ['H₃PO₄', 'H₂PO₄⁻'] },
    { id: 'H3PO4-2', name: 'H₂PO₄⁻ / HPO₄²⁻', kind: 'acid', ka: ['Ka.H3PO4', 'Ka.H2PO4-', 'Ka.HPO42-'], j: 1, forms: ['H₂PO₄⁻', 'HPO₄²⁻'] },
    { id: 'H3PO4-3', name: 'HPO₄²⁻ / PO₄³⁻', kind: 'acid', ka: ['Ka.H3PO4', 'Ka.H2PO4-', 'Ka.HPO42-'], j: 2, forms: ['HPO₄²⁻', 'PO₄³⁻'] },
    { id: 'H2CO3-1', name: 'H₂CO₃ / HCO₃⁻', kind: 'acid', ka: ['Ka.H2CO3', 'Ka.HCO3-'], j: 0, forms: ['H₂CO₃', 'HCO₃⁻'] },
    { id: 'H2CO3-2', name: 'HCO₃⁻ / CO₃²⁻', kind: 'acid', ka: ['Ka.H2CO3', 'Ka.HCO3-'], j: 1, forms: ['HCO₃⁻', 'CO₃²⁻'] },
    { id: 'NH3', name: 'NH₄⁺ / NH₃', kind: 'base', kb: 'Kb.NH3', forms: ['NH₄⁺', 'NH₃'] }
  ];
  function systems() { return SYS.filter(function (s) { return (s.ka ? s.ka : [s.kb]).every(function (k) { return ref.values[k]; }); }).map(function (s) { return { id: s.id, name: s.name, forms: s.forms }; }); }
  function sys(id) { for (var i = 0; i < SYS.length; i++) if (SYS[i].id === id) return SYS[i]; return SYS[0]; }
  function pKa(id, own) {
    if (own != null) return own;
    var s = sys(id);
    if (s.kind === 'base') return 14 + Math.log10(V(s.kb));
    return -Math.log10(V(s.ka[s.j || 0]));
  }
  function Kas(s, own) {
    if (own == null) return s.ka.map(V);
    var K = s.ka.map(V), j = s.j || 0; K[j] = Math.pow(10, -own); return K;
  }
  // состав: Ca — кислотная форма пары, Cs — сопряжённое основание; add — добавлено сильной кислоты (+) или щёлочи (−), моль/л
  function comps(id, Ca, Cs, add, own) {
    var s = sys(id), out = [], C = Ca + Cs;
    if (s.kind === 'base') {
      var kb = own == null ? V(s.kb) : V('const.Kw') / Math.pow(10, -own);
      out.push({ type: 'wb', C: C, Kb: kb });
      if (Ca > 0) out.push({ type: 'sa', C: Ca }); // соль NH4Cl
    } else {
      var j = s.j || 0;
      out.push({ type: 'wa', C: C, Ka: Kas(s, own) });
      var sb = j * Ca + (j + 1) * Cs; // противоионы соли
      if (sb > 0) out.push({ type: 'sb', C: sb });
    }
    if (add > 0) out.push({ type: 'sa', C: add });
    if (add < 0) out.push({ type: 'sb', C: -add });
    return out;
  }
  function pH(id, Ca, Cs, add, own) { return T.pHmix(comps(id, Ca, Cs, add || 0, own)); }
  function hh(id, Ca, Cs, own) { return pKa(id, own) + Math.log10(Cs / Ca); }
  // буферная ёмкость β = dn/dpH: численно по точному pH при добавлении сильной щёлочи
  function beta(id, C, pHtarget, own) {
    // подбираем добавку сильной щёлочи x (к C кислоты), дающую нужный pH; затем d x / d pH
    var s = sys(id);
    var f = function (x) { return pH(id, C, 0, -x, own) - pHtarget; };
    // x от -C до (n+1)C
    var lo = -2 * C - 0.1, hi = 5 * C + 0.1;
    if (f(lo) > 0 || f(hi) < 0) return null;
    for (var i = 0; i < 100; i++) { var m = (lo + hi) / 2; if (f(m) < 0) lo = m; else hi = m; }
    var x = (lo + hi) / 2, d = 0.001;
    var p1 = pH(id, C, 0, -(x - d), own), p2 = pH(id, C, 0, -(x + d), own);
    var m = (p1 + p2) / 2, h = Math.pow(10, -m);
    return 2 * d / (p2 - p1) - Math.LN10 * (h + V('const.Kw') / h);
  }
  function betaCurve(id, C, own) {
    var pts = [];
    for (var p = 0; p <= 14.0001; p += 0.1) { var b = beta(id, C, p, own); if (b != null && isFinite(b)) pts.push({ x: +p.toFixed(2), y: b }); }
    var pk = pKa(id, own), mx = null;
    pts.forEach(function (q) { if (Math.abs(q.x - pk) <= 2 && (!mx || q.y > mx.y)) mx = q; });
    return { pts: pts, max: mx };
  }
  // приготовление: целевой pH, общая концентрация C → доли по Гендерсону–Хассельбаху и точная проверка
  function prepare(id, target, C, own) {
    var r = Math.pow(10, target - pKa(id, own));
    var Ca = C / (1 + r), Cs = C * r / (1 + r);
    return { ratio: r, Ca: Ca, Cs: Cs, pHH: hh(id, Ca, Cs, own), pExact: pH(id, Ca, Cs, 0, own) };
  }
  var api = { setRef: setRef, systems: systems, sys: sys, pKa: pKa, pH: pH, hh: hh, beta: beta, betaCurve: betaCurve, prepare: prepare, comps: comps };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.OlBuf = api;
})(typeof window !== 'undefined' ? window : this);

var root0 = (typeof module !== 'undefined' && module.exports) ? module.exports : window.OlBuf;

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
  if (typeof document === 'undefined') return;
  var B = root0, chart = null;
  function DARK() { return !!(window.SITE && SITE.isDark ? SITE.isDark() : window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches); }
  if (typeof Chart !== 'undefined' && DARK()) { Chart.defaults.color = '#c9d2e3'; Chart.defaults.borderColor = 'rgba(201,210,227,0.25)'; }
  function $(id) { return document.getElementById(id); }
  function num(id, dflt) { var x = parseFloat(String($(id).value).replace(',', '.')); return isFinite(x) ? x : dflt; }
  function f(x, d) { if (x == null || !isFinite(x)) return '—'; return x.toFixed(d == null ? 2 : d).replace('.', ',').replace('-', '−'); }
  function sg(x, d) { return (x >= 0 ? '+' : '−') + f(Math.abs(x), d); }
  function e(x) { return String(+x.toPrecision(3)).replace('.', ',').replace('-', '−'); }
  function esc(s) { return html(s); }
  function own() { var v = num('own', NaN); return isFinite(v) && v > -2 && v < 16 ? v : null; }
  function forms() { var id = $('sys').value; if (own() != null && $('sys').value === 'own') return ['HA', 'A⁻']; var s = B.sys(id); return s.forms; }
  function curId() { return $('sys').value === 'own' ? 'AcOH' : $('sys').value; }
  function ownK() { return $('sys').value === 'own' ? (own() == null ? 4.74 : own()) : null; }
  function nm() { var fr = forms(); return fr; }

  function calc() {
    var id = curId(), ok = ownK(), Ca = num('Ca', 0.1), Cs = num('Cs', 0.1);
    var fr = forms();
    $('la').textContent = 'Концентрация ' + fr[0] + ', моль/л';
    $('ls').textContent = 'Концентрация ' + fr[1] + ', моль/л';
    if (!(Ca > 0) || !(Cs > 0)) { $('res').innerHTML = '<p class="no">Введите положительные концентрации обеих форм.</p>'; return; }
    var pk = B.pKa(id, ok), px = B.pH(id, Ca, Cs, 0, ok), ph = B.hh(id, Ca, Cs, ok);
    var o = '<p><b>Точный pH = ' + f(px, 3) + '</b>; по Гендерсону–Хассельбаху pH = ' + f(ph, 3) + '; разница ' + sg(px - ph, 3) + '.</p>';
    o += '<div class="steps"><ol><li>pK<sub>a</sub> = ' + f(pk, 2) + (ok != null ? ' (своё значение)' : ' (из памятки)') + '.</li>' +
      '<li>Гендерсон–Хассельбах: pH = pK<sub>a</sub> + lg([' + esc(fr[1]) + ']/[' + esc(fr[0]) + ']) = ' + f(pk, 2) + ' + lg(' + e(Cs) + '/' + e(Ca) + ') = ' + f(ph, 3) + '.</li>' +
      '<li>Точный pH — из уравнения электронейтральности (зарядового баланса) с учётом диссоциации воды и всех ступеней; решается делением отрезка, как в «Кривых титрования».</li>' +
      '<li>Отличие заметно при малых концентрациях, сильных кислотах и pH вдали от pK<sub>a</sub>.</li></ol></div>';
    $('res').innerHTML = o;
    drawBeta(id, ok, Ca + Cs, px);
    addCalc(id, ok, Ca, Cs, px, fr);
  }
  function drawBeta(id, ok, C, px) {
    var bc = B.betaCurve(id, C, ok), pk = B.pKa(id, ok);
    var bnow = B.beta(id, C, px, ok);
    $('binfo').innerHTML = 'β — вклад самой буферной системы (без вклада H⁺ и OH⁻ воды), общая концентрация C = ' + e(C) + ' моль/л. Максимум при pH = ' + f(bc.max.x, 1) + ' (pK<sub>a</sub> = ' + f(pk, 2) + '), β<sub>max</sub> ≈ ' + f(bc.max.y, 4) + ' моль/(л·ед. pH) ≈ 0,576·C. При текущем pH β = ' + f(bnow, 4) + '.';
    if (typeof Chart === 'undefined') return;
    var col = DARK() ? '#8fb4ff' : '#1f4fa8';
    var ds = [
      { label: 'β(pH)', data: bc.pts, borderColor: col, backgroundColor: col, pointRadius: 0, borderWidth: 2, tension: 0.2, showLine: true },
      { label: 'pKₐ', data: [{ x: pk, y: 0 }, { x: pk, y: bc.max.y * 1.1 }], borderColor: DARK() ? '#ff8a7a' : '#a5281b', borderDash: [5, 4], pointRadius: 0, borderWidth: 1.5, showLine: true },
      { label: 'текущий pH', data: [{ x: px, y: 0 }, { x: px, y: bc.max.y * 1.1 }], borderColor: DARK() ? '#5fd68f' : '#146c36', borderDash: [2, 3], pointRadius: 0, borderWidth: 1.5, showLine: true }
    ];
    if (chart) chart.destroy();
    chart = new Chart($('chart'), { type: 'scatter', data: { datasets: ds }, options: { responsive: true, maintainAspectRatio: false, animation: false,
      scales: { x: { type: 'linear', min: 0, max: 14, title: { display: true, text: 'pH' } }, y: { min: 0, title: { display: true, text: 'β, моль/(л·ед. pH)' } } },
      plugins: { legend: { labels: { boxWidth: 14 } }, tooltip: { callbacks: { label: function (c) { return 'pH ' + f(c.parsed.x, 2) + ': β = ' + f(c.parsed.y, 4); } } } } } });
  }
  function addCalc(id, ok, Ca, Cs, px, fr) {
    var n = num('nadd', 10), V = num('vol', 100), what = $('what').value;
    if (!(n >= 0) || !(V > 0)) { $('ares').innerHTML = '<p class="no">Проверьте количество и объём.</p>'; return; }
    var c = n / V; // ммоль / мл = моль/л
    var add = what === 'acid' ? c : -c;
    var p2 = B.pH(id, Ca, Cs, add, ok), pw = B.pH(id, 0, 0, add, ok);
    // вода: pHmix без компонентов
    var w0 = 7, w1 = pw;
    var word = what === 'acid' ? 'сильной кислоты' : 'сильной щёлочи';
    // новые концентрации форм по стехиометрии (приближение для пояснения)
    var na = what === 'acid' ? Ca + c : Ca - c, ns = what === 'acid' ? Cs - c : Cs + c;
    var o = '<p>Добавлено ' + f(n, 2) + ' ммоль ' + word + ' к ' + f(V, 1) + ' мл буфера (' + e(c) + ' моль/л).</p>';
    o += '<p><b>Буфер: pH ' + f(px, 3) + ' → ' + f(p2, 3) + ', ΔpH = ' + sg(p2 - px, 3) + '.</b><br>Та же добавка к воде: pH 7,00 → ' + f(w1, 2) + ', ΔpH = ' + sg(w1 - w0, 2) + '.</p>';
    o += '<div class="steps"><ol>';
    if (na > 0 && ns > 0) o += '<li>Реакция: ' + (what === 'acid' ? esc(fr[1]) + ' + H⁺ → ' + esc(fr[0]) : esc(fr[0]) + ' + OH⁻ → ' + esc(fr[1]) + ' + H₂O') + '. После добавки [' + esc(fr[0]) + '] ≈ ' + e(na) + ', [' + esc(fr[1]) + '] ≈ ' + e(ns) + ' моль/л.</li><li>По Гендерсону–Хассельбаху pH ≈ ' + f(B.pKa(id, ok), 2) + ' + lg(' + e(ns) + '/' + e(na) + ') = ' + f(B.hh(id, na, ns, ok), 3) + '.</li>';
    else o += '<li>Добавка превышает запас одной из форм — буфер исчерпан.</li>';
    o += '<li>Точный pH после добавки из зарядового баланса: ' + f(p2, 3) + '.</li><li>В воде вся добавка остаётся свободной: ' + (what === 'acid' ? '[H⁺] = ' + e(c) : '[OH⁻] = ' + e(c)) + ' моль/л (плюс вклад воды), отсюда pH = ' + f(w1, 2) + '.</li></ol></div>';
    $('ares').innerHTML = o;
  }
  function prep() {
    var id = curId(), ok = ownK(), t = num('tpH', 5), C = num('tC', 0.2), fr = forms();
    if (!(C > 0) || !(t >= 0 && t <= 14)) { $('pres').innerHTML = '<p class="no">Проверьте pH и концентрацию.</p>'; return; }
    var p = B.prepare(id, t, C, ok), pk = B.pKa(id, ok);
    var o = '<p>Нужно [' + esc(fr[1]) + '] / [' + esc(fr[0]) + '] = 10<sup>' + f(t, 2) + ' − ' + f(pk, 2) + '</sup> = ' + e(p.ratio) + '.</p>' +
      '<p><b>' + esc(fr[0]) + ': ' + e(p.Ca) + ' моль/л; ' + esc(fr[1]) + ': ' + e(p.Cs) + ' моль/л</b> (сумма ' + e(C) + ').</p>' +
      '<p class="hint">Проверка точным расчётом: pH = ' + f(p.pExact, 3) + (Math.abs(t - pk) > 1.5 ? '. <span class="no">Целевой pH дальше чем на 1,5 от pKₐ — ёмкость буфера мала, лучше выбрать другую пару.</span>' : '.') + '</p>';
    $('pres').innerHTML = o;
  }
  function init(ref) {
    B.setRef(ref, window.OlTitr);
    $('sys').innerHTML = B.systems().map(function (s) { return '<option value="' + s.id + '"' + (s.id === 'AcOH' ? ' selected' : '') + '>' + esc(s.name) + '</option>'; }).join('') + '<option value="own">Своя кислота HA / A⁻</option>';
    function all() { $('ownWrap').hidden = $('sys').value !== 'own'; calc(); prep(); }
    ['sys', 'own', 'Ca', 'Cs', 'nadd', 'vol', 'what'].forEach(function (i) { $(i).addEventListener('input', all); });
    ['tpH', 'tC'].forEach(function (i) { $(i).addEventListener('input', prep); });
    all();
    fetch('content/buffer-theory.md' + (window.SITE && SITE.ver ? '?v=' + SITE.ver : '')).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.text(); }).then(function (t) { $('theoryBody').innerHTML = mdToHtml(t); }).catch(function () { $('theoryBody').innerHTML = '<p class="hint">Не удалось загрузить теорию.</p>'; });
    if (window.OlTrainer && window.OlTasks) OlTrainer.create({ before: document.getElementById('theory'), gen: function (r) { return OlTasks.buffer(B, r); } });
  }
  document.addEventListener('DOMContentLoaded', function () {
    SITE.json('data/reference.json').then(init).catch(function () { $('res').textContent = 'Не удалось загрузить данные.'; });
  });
  // T-24: перерисовка при смене темы
  if (typeof document !== 'undefined') document.addEventListener('themechange', function () { if (chart) calc(); });
})();
