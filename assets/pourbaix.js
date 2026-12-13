/* Диаграммы Пурбе (E–pH): области устойчивости строятся по ΔfG° из data/reference.json.
   Для вида i (m атомов элемента, o атомов O, h атомов H, заряд z) на 1 атом элемента:
   g = [ΔfG° + RT·ln a − o·ΔfG°(H2O) − (2o−h)·RT·ln10·pH − n·F·E] / m,  n = z + 2o − h.
   В каждой точке (pH, E) устойчив вид с наименьшим g. */
(function (root) {
  'use strict';
  var ref = null;
  function val(k) { var e = ref.values[k]; if (!e) throw new Error('нет значения ' + k); return e.value; }
  function consts(T) {
    var R = val('const.R') / 1000, F = val('const.F') / 1000, RT = R * T;
    return { R: R, F: F, RT: RT, k10: RT * Math.LN10, slope: RT * Math.LN10 / F, GW: val('thermo.G.H2O(ж)') };
  }
  // вид: [id, подпись, m, o, h, z, фаза(s/aq/g), когда(h — гидроксиды, o — кристаллические фазы, n2)]
  var ELEMENTS = {
    Fe: { name: 'Железо Fe', metal: true, e: [-1.2, 2.0], tg: ['cryst'], sp: [
      ['Fe', 'Fe', 1, 0, 0, 0, 's'], ['Fe2+', 'Fe²⁺', 1, 0, 0, 2, 'aq'], ['Fe3+', 'Fe³⁺', 1, 0, 0, 3, 'aq'],
      ['Fe(OH)2', 'Fe(OH)₂', 1, 2, 2, 0, 's', 'h'], ['Fe(OH)3', 'Fe(OH)₃', 1, 3, 3, 0, 's', 'h'],
      ['Fe3O4', 'Fe₃O₄', 3, 4, 0, 0, 's', 'o'], ['Fe2O3', 'Fe₂O₃', 2, 3, 0, 0, 's', 'o'], ['HFeO2-', 'HFeO₂⁻', 1, 2, 1, -1, 'aq'], ['FeO4 2-', 'FeO₄²⁻', 1, 4, 0, -2, 'aq']] },
    Mn: { name: 'Марганец Mn', metal: true, e: [-1.8, 2.2], tg: ['cryst'], sp: [
      ['Mn', 'Mn', 1, 0, 0, 0, 's'], ['Mn2+', 'Mn²⁺', 1, 0, 0, 2, 'aq'], ['MnO2', 'MnO₂', 1, 2, 0, 0, 's'],
      ['MnO4-', 'MnO₄⁻', 1, 4, 0, -1, 'aq'], ['MnO4 2-', 'MnO₄²⁻', 1, 4, 0, -2, 'aq'],
      ['Mn(OH)2', 'Mn(OH)₂', 1, 2, 2, 0, 's', 'h'], ['Mn3O4', 'Mn₃O₄', 3, 4, 0, 0, 's', 'o'], ['Mn2O3', 'Mn₂O₃', 2, 3, 0, 0, 's', 'o'], ['Mn3+', 'Mn³⁺', 1, 0, 0, 3, 'aq']] },
    Cr: { name: 'Хром Cr', metal: true, e: [-1.5, 2.2], tg: ['cryst'], sp: [
      ['Cr', 'Cr', 1, 0, 0, 0, 's'], ['Cr2+', 'Cr²⁺', 1, 0, 0, 2, 'aq'], ['Cr3+', 'Cr³⁺', 1, 0, 0, 3, 'aq'],
      ['Cr(OH)3', 'Cr(OH)₃', 1, 3, 3, 0, 's', 'h'], ['Cr2O3', 'Cr₂O₃', 2, 3, 0, 0, 's', 'o'],
      ['HCrO4-', 'HCrO₄⁻', 1, 4, 1, -1, 'aq'], ['CrO4 2-', 'CrO₄²⁻', 1, 4, 0, -2, 'aq'], ['Cr2O7 2-', 'Cr₂O₇²⁻', 2, 7, 0, -2, 'aq'], ['Cr(OH)4-', 'Cr(OH)₄⁻', 1, 4, 4, -1, 'aq']] },
    Cu: { name: 'Медь Cu', metal: true, e: [-0.6, 1.8], tg: ['cryst'], sp: [
      ['Cu', 'Cu', 1, 0, 0, 0, 's'], ['Cu+', 'Cu⁺', 1, 0, 0, 1, 'aq'], ['Cu2+', 'Cu²⁺', 1, 0, 0, 2, 'aq'], ['Cu2O', 'Cu₂O', 2, 1, 0, 0, 's'],
      ['Cu(OH)2', 'Cu(OH)₂', 1, 2, 2, 0, 's', 'h'], ['CuO', 'CuO', 1, 1, 0, 0, 's', 'o']] },
    Zn: { name: 'Цинк Zn', metal: true, e: [-1.6, 1.8], tg: ['cryst'], sp: [
      ['Zn', 'Zn', 1, 0, 0, 0, 's'], ['Zn2+', 'Zn²⁺', 1, 0, 0, 2, 'aq'], ['Zn(OH)2', 'Zn(OH)₂', 1, 2, 2, 0, 's', 'h'],
      ['ZnO', 'ZnO', 1, 1, 0, 0, 's', 'o'], ['ZnO2 2-', 'ZnO₂²⁻', 1, 2, 0, -2, 'aq']] },
    Al: { name: 'Алюминий Al', metal: true, e: [-2.2, 1.8], tg: ['cryst'], sp: [
      ['Al', 'Al', 1, 0, 0, 0, 's'], ['Al3+', 'Al³⁺', 1, 0, 0, 3, 'aq'], ['Al(OH)3', 'Al(OH)₃', 1, 3, 3, 0, 's', 'h'],
      ['Al(OH)3.gibbsite', 'Al(OH)₃ (гиббсит)', 1, 3, 3, 0, 's', 'o'], ['Al(OH)4-', 'Al(OH)₄⁻', 1, 4, 4, -1, 'aq']] },
    Cl: { name: 'Хлор Cl', e: [-0.5, 2.2], tg: ['nclo'], sp: [
      ['Cl2(г)', 'Cl₂', 2, 0, 0, 0, 'g'], ['Cl-', 'Cl⁻', 1, 0, 0, -1, 'aq'], ['HClO', 'HClO', 1, 1, 1, 0, 'aq'], ['ClO-', 'ClO⁻', 1, 1, 0, -1, 'aq'],
      ['ClO3-', 'ClO₃⁻', 1, 3, 0, -1, 'aq', 'c'], ['ClO4-', 'ClO₄⁻', 1, 4, 0, -1, 'aq', 'c']] },
    N: { name: 'Азот N', e: [-1.2, 2.0], tg: ['n2'], sp: [
      ['NH4+', 'NH₄⁺', 1, 0, 4, 1, 'aq'], ['NH3', 'NH₃', 1, 0, 3, 0, 'aq'], ['N2(г)', 'N₂', 2, 0, 0, 0, 'g', 'n2'],
      ['HNO2', 'HNO₂', 1, 2, 1, 0, 'aq'], ['NO2-', 'NO₂⁻', 1, 2, 0, -1, 'aq'], ['NO3-', 'NO₃⁻', 1, 3, 0, -1, 'aq'],
      ['NO(г)', 'NO', 1, 1, 0, 0, 'g'], ['N2O(г)', 'N₂O', 2, 1, 0, 0, 'g']] },
    S: { name: 'Сера S', e: [-1.2, 2.0], tg: [], sp: [
      ['S', 'S', 1, 0, 0, 0, 's'], ['H2S', 'H₂S', 1, 0, 2, 0, 'aq'], ['HS-', 'HS⁻', 1, 0, 1, -1, 'aq'],
      ['H2SO3', 'H₂SO₃', 1, 3, 2, 0, 'aq'], ['HSO3-', 'HSO₃⁻', 1, 3, 1, -1, 'aq'], ['SO3 2-', 'SO₃²⁻', 1, 3, 0, -2, 'aq'],
      ['HSO4-', 'HSO₄⁻', 1, 4, 1, -1, 'aq'], ['SO4 2-', 'SO₄²⁻', 1, 4, 0, -2, 'aq'], ['S2-', 'S²⁻', 1, 0, 0, -2, 'aq']] }
  };
  var TOGGLE_LABEL = { cryst: 'Кристаллические фазы (оксиды, гиббсит) вместо гидроксидов по ПР памятки', nclo: 'Не учитывать ClO₃⁻ и ClO₄⁻ (термодинамически выгодны, но образуются медленно)', n2: 'Учитывать N₂ (газ, 1 атм; на практике кинетически затруднён)' };
  function active(elId, tg) {
    return ELEMENTS[elId].sp.filter(function (s) { var w = s[7]; return !w || (w === 'h' && !tg.cryst) || (w === 'o' && tg.cryst) || (w === 'n2' && tg.n2) || (w === 'c' && !tg.nclo); })
      .map(function (s) { return { id: s[0], label: s[1], m: s[2], o: s[3], h: s[4], z: s[5], ph: s[6], G: val('pb.G.' + s[0]) }; });
  }
  // линейная форма g = A + B·pH + C·E (на 1 атом элемента); a — активность растворённых (всего элемента), p газов = 1 атм
  function lin(s, T, loga) {
    var c = consts(T), A = s.G - s.o * c.GW;
    if (s.ph === 'aq') A += c.RT * (Math.LN10 * loga - Math.log(s.m));
    return { A: A / s.m, B: -(2 * s.o - s.h) * c.k10 / s.m, C: -(s.z + 2 * s.o - s.h) * c.F / s.m };
  }
  function best(L, pH, E) { var b = 0, bg = Infinity, i, g; for (i = 0; i < L.length; i++) { g = L[i].A + L[i].B * pH + L[i].C * E; if (g < bg) { bg = g; b = i; } } return b; }
  function waterLines(T) { var c = consts(T); return { o2: -c.GW / (2 * c.F), slope: c.slope }; } // E(O2/H2O) = o2 − slope·pH; E(H+/H2) = −slope·pH
  function gcd(a, b) { return b ? gcd(b, a % b) : Math.abs(a); }
  function fnum(x, d) { return x.toFixed(d).replace('.', ',').replace('-', '−'); }
  function term(c, s) { return (c === 1 ? '' : c) + s; }
  // граница между видами si и sj: реакция, тип линии, уравнение
  function describe(si, sj, li, lj, T) {
    var c = consts(T), a = si, b = sj, la = li, lb = lj;
    function coef(x, y) { var L = x.m * y.m / gcd(x.m, y.m), cx = L / x.m, cy = L / y.m, w = cy * y.o - cx * x.o, hp = cx * x.h + 2 * w - cy * y.h; return { cx: cx, cy: cy, w: w, hp: hp, n: cy * y.z + hp - cx * x.z }; }
    var k = coef(a, b);
    if (k.n < 0 || (k.n === 0 && k.hp < 0)) { a = sj; b = si; la = lj; lb = li; k = coef(a, b); }
    var left = [term(k.cx, a.label)], right = [term(k.cy, b.label)];
    if (k.w > 0) left.push(term(k.w, 'H₂O')); else if (k.w < 0) right.push(term(-k.w, 'H₂O'));
    if (k.hp < 0) left.push(term(-k.hp, 'H⁺')); else if (k.hp > 0) right.push(term(k.hp, 'H⁺'));
    if (k.n > 0) right.push(term(k.n, 'e⁻'));
    var dA = la.A - lb.A, dB = la.B - lb.B, dC = la.C - lb.C, type, eq, sl = null;
    if (Math.abs(dC) < 1e-9) { type = 'вертикальная (не зависит от E)'; eq = 'pH = ' + fnum(-dA / dB, 2); }
    else {
      var a0 = -dA / dC, b0 = -dB / dC; sl = b0;
      type = Math.abs(b0) < 1e-9 ? 'горизонтальная (не зависит от pH)' : 'наклонная';
      eq = 'E = ' + fnum(a0, 3) + (Math.abs(b0) < 1e-9 ? '' : (b0 < 0 ? ' − ' : ' + ') + fnum(Math.abs(b0), 3) + '·pH') + ' В';
    }
    return { from: a, to: b, text: left.join(' + ') + ' → ' + right.join(' + '), type: type, eq: eq, hp: k.hp, n: k.n, slope: sl, nernst: k.n > 0 && k.hp !== 0 ? '−' + fnum(c.slope, 4) + '·' + Math.abs(k.hp) + '/' + k.n + ' = ' + fnum(-c.slope * k.hp / k.n, 3) + ' В на ед. pH' : '' };
  }
  var core = { ELEMENTS: ELEMENTS, active: active, lin: lin, best: best, waterLines: waterLines, describe: describe, consts: consts, setRef: function (x) { ref = x; } };
  if (typeof module !== 'undefined' && module.exports) { module.exports = core; return; }
  root.OlPb = core;
  if (typeof document === 'undefined') return;

  // ---------- интерфейс ----------
  var $ = function (id) { return document.getElementById(id); };
  function html(s) { return String(s).replace(/[&<>]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]; }); }
  function num(id, d) { var v = parseFloat(String($(id).value).replace(',', '.')); return isFinite(v) ? v : d; }
  var PL = 44, PR = 8, PT = 8, PB = 34;
  var el = 'Fe', tg = { cryst: false, n2: false, nclo: true }, loga = -6, T = 298.15, sp = [], L = [], idx = null, PW = 0, PH = 0, W = 0, Hh = 0, dpr = 1, mark = null, cnt = [], cols = [];
  var cv, base, off;
  function color(i) { var h = (i * 47 + 20) % 360, s = 0.55, l = 0.8, a = s * Math.min(l, 1 - l); function f(n) { var k = (n + h / 30) % 12; return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))); } return [f(0), f(8), f(4)]; }
  function px2ph(x) { return (x - PL) / PW * 14; }
  function py2e(y, e) { return e[1] - (y - PT) / PH * (e[1] - e[0]); }
  function compute() {
    var e = ELEMENTS[el].e, w = waterLines(T), x, y, k, i;
    sp = active(el, tg); L = sp.map(function (s) { return lin(s, T, loga); });
    PW = Math.max(100, W - PL - PR); PH = Math.max(100, Hh - PT - PB);
    idx = new Uint8Array(PW * PH); cnt = sp.map(function () { return 0; });
    var sx = sp.map(function () { return 0; }), sy = sx.slice();
    for (y = 0; y < PH; y++) {
      var E = e[1] - (y + 0.5) / PH * (e[1] - e[0]);
      for (x = 0; x < PW; x++) { k = best(L, (x + 0.5) / PW * 14, E); idx[y * PW + x] = k; cnt[k]++; sx[k] += x; sy[k] += y; }
    }
    // метка области — ячейка вида, ближайшая к центру тяжести
    var best2 = sp.map(function () { return [1e18, -1, -1]; });
    for (y = 0; y < PH; y += 2) for (x = 0; x < PW; x += 2) { k = idx[y * PW + x]; var dx = x - sx[k] / cnt[k], dy = y - sy[k] / cnt[k], d = dx * dx + dy * dy; if (d < best2[k][0]) best2[k] = [d, x, y]; }
    cols = sp.map(function (s, i) { return color(i); });
    off = document.createElement('canvas'); off.width = PW; off.height = PH;
    var cx = off.getContext('2d'), img = cx.createImageData(PW, PH), D = img.data;
    for (y = 0; y < PH; y++) {
      var E2 = e[1] - (y + 0.5) / PH * (e[1] - e[0]);
      for (x = 0; x < PW; x++) {
        var p = y * PW + x, c = cols[idx[p]], o = p * 4, ph = (x + 0.5) / PW * 14;
        var edge = (x + 1 < PW && idx[p + 1] !== idx[p]) || (y + 1 < PH && idx[p + PW] !== idx[p]);
        var out = E2 > w.o2 - w.slope * ph || E2 < -w.slope * ph; // вода неустойчива: бледнее
        if (edge) { D[o] = 50; D[o + 1] = 60; D[o + 2] = 80; }
        else if (out) { D[o] = 255 - (255 - c[0]) * 0.45; D[o + 1] = 255 - (255 - c[1]) * 0.45; D[o + 2] = 255 - (255 - c[2]) * 0.45; }
        else { D[o] = c[0]; D[o + 1] = c[1]; D[o + 2] = c[2]; }
        D[o + 3] = 255;
      }
    }
    cx.putImageData(img, 0, 0);
    compute.labels = best2;
  }
  function drawBase() {
    var e = ELEMENTS[el].e, w = waterLines(T);
    base = document.createElement('canvas'); base.width = W * dpr; base.height = Hh * dpr;
    var c = base.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.fillStyle = '#fff'; c.fillRect(0, 0, W, Hh);
    c.imageSmoothingEnabled = false; c.drawImage(off, PL, PT, PW, PH);
    c.strokeStyle = 'rgba(0,0,0,.55)'; c.lineWidth = 1; c.strokeRect(PL + 0.5, PT + 0.5, PW - 1, PH - 1);
    c.font = '11px system-ui,sans-serif'; c.fillStyle = '#444'; c.textAlign = 'center'; c.textBaseline = 'top';
    for (var p = 0; p <= 14; p += 2) { var x = PL + p / 14 * PW; c.fillRect(x, PT + PH, 1, 4); c.fillText(p, x, PT + PH + 5); }
    c.fillText('pH', PL + PW / 2, PT + PH + 19);
    c.textAlign = 'right'; c.textBaseline = 'middle';
    var step = (e[1] - e[0]) > 3 ? 0.5 : 0.25, v0 = Math.ceil(e[0] / step) * step;
    for (var v = v0; v <= e[1] + 1e-9; v += step) { var y = PT + (e[1] - v) / (e[1] - e[0]) * PH; c.fillRect(PL - 4, y, 4, 1); c.fillText(v.toFixed(2).replace('.', ',').replace('-', '−').replace(/0$/, ''), PL - 6, y); }
    c.save(); c.translate(11, PT + PH / 2); c.rotate(-Math.PI / 2); c.textAlign = 'center'; c.textBaseline = 'top'; c.fillText('E, В (СВЭ)', 0, 0); c.restore();
    // линии воды
    c.save(); c.beginPath(); c.rect(PL, PT, PW, PH); c.clip();
    c.setLineDash([5, 4]); c.lineWidth = 1.6; c.strokeStyle = '#1b5fc4';
    [[w.o2, 'O₂/H₂O'], [0, 'H⁺/H₂']].forEach(function (ln) {
      c.beginPath(); c.moveTo(PL, PT + (e[1] - ln[0]) / (e[1] - e[0]) * PH); c.lineTo(PL + PW, PT + (e[1] - (ln[0] - w.slope * 14)) / (e[1] - e[0]) * PH); c.stroke();
    });
    c.restore(); c.setLineDash([]);
    // подписи областей
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#1f2a44';
    sp.forEach(function (s, i) {
      var n = cnt[i], b = compute.labels[i]; if (!n || b[1] < 0) return;
      var fs = n > 1500 ? 13 : n > 450 ? 11 : n > 150 ? 9 : 0; if (!fs) return;
      c.font = '600 ' + fs + 'px system-ui,sans-serif'; c.fillText(s.label, PL + b[1], PT + b[2]);
    });
    c.font = '10px system-ui,sans-serif'; c.fillStyle = '#1b5fc4'; c.textAlign = 'right';
    c.fillText('O₂', PL + PW - 3, PT + (e[1] - (w.o2 - w.slope * 14)) / (e[1] - e[0]) * PH - 7);
    c.fillText('H₂', PL + PW - 3, PT + (e[1] - (-w.slope * 14)) / (e[1] - e[0]) * PH - 7);
  }
  function show() {
    var c = cv.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(base, 0, 0);
    if (mark) { c.setTransform(dpr, 0, 0, dpr, 0, 0); var x = PL + mark.ph / 14 * PW, e = ELEMENTS[el].e, y = PT + (e[1] - mark.E) / (e[1] - e[0]) * PH; c.strokeStyle = '#000'; c.fillStyle = '#fff'; c.lineWidth = 2; c.beginPath(); c.arc(x, y, 6, 0, 7); c.fill(); c.stroke(); c.beginPath(); c.arc(x, y, 1.6, 0, 7); c.fillStyle = '#000'; c.fill(); }
  }
  function legend() {
    $('legend').innerHTML = sp.map(function (s, i) { var c = cols[i]; return '<span class="chip' + (cnt[i] ? '' : ' none') + '"><i style="background:rgb(' + c.join(',') + ')"></i>' + s.label + (cnt[i] ? '' : ' (нет области)') + '</span>'; }).join('');
  }
  function redraw() {
    var box = $('plot'); W = Math.max(280, Math.floor(box.clientWidth)); Hh = Math.max(320, Math.min(720, Math.round(W * 1.12)));
    dpr = Math.min(window.devicePixelRatio || 1, 3); cv.width = W * dpr; cv.height = Hh * dpr; cv.style.width = W + 'px'; cv.style.height = Hh + 'px';
    compute(); drawBase(); show(); legend(); $('aOut').textContent = loga === 0 ? '1' : '10' + String(loga).replace('-', '⁻').replace(/\d/g, function (d) { return '⁰¹²³⁴⁵⁶⁷⁸⁹'[+d]; }) + ' М';
    $('tgInfo').textContent = 'Наклон Нернста RT·ln10/F = ' + fnum(consts(T).slope, 4) + ' В при T = ' + fnum(T, 1) + ' K.';
    if (mark) info(mark.ph, mark.E);
  }
  function info(ph, E) {
    var e = ELEMENTS[el].e, w = waterLines(T), x = Math.max(0, Math.min(PW - 1, Math.round(ph / 14 * PW - 0.5))), y = Math.max(0, Math.min(PH - 1, Math.round((e[1] - E) / (e[1] - e[0]) * PH - 0.5)));
    var k = idx[y * PW + x], s = sp[k], o = '<b>pH ' + fnum(ph, 2) + ', E = ' + fnum(E, 3) + ' В</b><br>Устойчива форма: <b>' + s.label + '</b> (' + { s: 'твёрдая фаза', aq: 'в растворе', g: 'газ' }[s.ph] + ')';
    if (ELEMENTS[el].metal) o += s.o === 0 && s.z === 0 && s.ph === 's' ? ' — область иммунности (металл устойчив)' : s.ph === 's' ? ' — область пассивации (плёнка на металле)' : ' — область коррозии (растворённая форма)';
    o += '.<br>';
    var eo = w.o2 - w.slope * ph, eh = -w.slope * ph;
    o += E > eo ? 'Вода окисляется до O₂ (выше линии O₂/H₂O).' : E < eh ? 'Вода восстанавливается до H₂ (ниже линии H⁺/H₂).' : 'Вода устойчива (между линиями ' + fnum(eh, 2) + ' и ' + fnum(eo, 2) + ' В при этом pH).';
    var r, bx = -1, by = -1, bd = 1e18, j = -1, dx, dy, d, R = Math.max(PW, PH);
    for (r = 1; r < R && j < 0; r++) {
      for (dy = -r; dy <= r; dy++) for (dx = -r; dx <= r; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
        var xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= PW || yy >= PH) continue;
        var kk = idx[yy * PW + xx]; if (kk !== k) { d = dx * dx + dy * dy; if (d < bd) { bd = d; j = kk; bx = dx; by = dy; } }
      }
    }
    if (j >= 0) {
      var ds = describe(s, sp[j], L[k], L[j], T);
      o += '<br><br>Ближайшая граница: <b>' + s.label + ' | ' + sp[j].label + '</b> (≈ ' + fnum(Math.abs(bx) / PW * 14, 1) + ' ед. pH, ' + fnum(Math.abs(by) / PH * (e[1] - e[0]), 2) + ' В)<br>' +
        '<span class="rx">' + ds.text + '</span><br>Линия: ' + ds.type + '; ' + ds.eq + (ds.nernst ? '<br>Наклон = ' + ds.nernst : '') + '.';
    } else o += '<br><br>На диаграмме одна область.';
    $('info').innerHTML = o;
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
  function buildControls() {
    $('el').innerHTML = Object.keys(ELEMENTS).map(function (k) { return '<option value="' + k + '">' + ELEMENTS[k].name + '</option>'; }).join('');
  }
  function buildToggles() {
    $('toggles').innerHTML = ELEMENTS[el].tg.map(function (t) { return '<label class="chk"><input type="checkbox" data-tg="' + t + '"' + (tg[t] ? ' checked' : '') + '> ' + TOGGLE_LABEL[t] + '</label>'; }).join('');
  }
  function init() {
    cv = $('cv'); buildControls(); buildToggles();
    $('el').onchange = function () { el = this.value; mark = null; $('info').textContent = 'Нажмите на диаграмму, чтобы узнать устойчивую форму и ближайшую границу.'; buildToggles(); redraw(); };
    $('toggles').onchange = function (e) { var t = e.target.getAttribute('data-tg'); if (t) { tg[t] = e.target.checked; redraw(); } };
    $('aRange').oninput = function () { loga = parseFloat(this.value); redraw(); };
    $('tIn').onchange = function () { T = Math.max(250, Math.min(500, num('tIn', 298.15))); this.value = String(T).replace('.', ','); redraw(); };
    cv.addEventListener('click', function (ev) {
      var r = cv.getBoundingClientRect(), x = ev.clientX - r.left, y = ev.clientY - r.top, e = ELEMENTS[el].e;
      if (x < PL || x > PL + PW || y < PT || y > PT + PH) return;
      mark = { ph: (x - PL) / PW * 14, E: e[1] - (y - PT) / PH * (e[1] - e[0]) }; show(); info(mark.ph, mark.E);
    });
    var tm; window.addEventListener('resize', function () { clearTimeout(tm); tm = setTimeout(function () { if (Math.abs($('plot').clientWidth - W) > 4) redraw(); }, 150); });
    redraw();
    fetch('content/pourbaix-theory.md' + (SITE.ver ? '?v=' + SITE.ver : '')).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.text(); }).then(function (t) { $('theoryBody').innerHTML = mdToHtml(t); }).catch(function (e) { $('theoryBody').innerHTML = '<p class="hint">Не удалось загрузить теорию: ' + html(e.message) + '</p>'; });
  }
  SITE.json('data/reference.json').then(function (r) { ref = r; init(); }).catch(function (e) { document.querySelector('main').insertAdjacentHTML('afterbegin', '<p class="warn">Ошибка загрузки справочника: ' + html(e.message) + '</p>'); console.error(e); });
})(typeof window !== 'undefined' ? window : globalThis);
