/* Карта нуклидов (N–Z), распады, цепочки, активность по Бейтману. Данные — data/nuclides.json. */
(function (root) {
  'use strict';
  var NU = [], BY = {}, META = null;
  var YEAR = 31557600;
  function key(z, n) { return z + '_' + n; }
  function setData(d) {
    META = d._source || null; NU = []; BY = {}; REV = null;
    d.nuclides.forEach(function (a) {
      var o = { z: a[0], n: a[1], sym: a[2], sec: a[3], stable: !!a[4], hlText: a[5], hlUnit: a[6], decays: a[7] || [], qa: a[8], qbm: a[9], qec: a[10] };
      o.a = o.z + o.n; NU.push(o); BY[key(o.z, o.n)] = o;
    });
  }
  function get(z, n) { return BY[key(z, n)] || null; }
  // основной вид распада → категория для окраски
  function category(o) {
    if (o.stable) return 'stable';
    if (!o.decays.length) return 'unknown';
    var m = o.decays[0][0];
    if (m === 'B-' || m === '2B-') return 'bm';
    if (m === 'B-N' || m === 'B-2N' || m === 'B-3N' || /^B-\dN$/.test(m)) return 'bm';
    if (m === 'EC+B+' || m === 'EC' || m === 'B+' || m === '2EC' || m === '2B+' || m === 'ECP' || m === 'B+P' || m === 'ECA' || m === 'B+A') return 'bp';
    if (m === 'A') return 'alpha';
    if (m === 'SF' || /SF/.test(m)) return 'sf';
    if (m === 'P' || m === '2P' || m === 'N' || m === '2N') return 'pn';
    return 'other';
  }
  // продукт распада по виду; null — деление/кластерный распад без одного дочернего
  var DM = { 'B-': [1, -1], '2B-': [2, -2], 'B-N': [1, -2], 'B-2N': [1, -3], 'B-3N': [1, -4], 'EC+B+': [-1, 1], 'EC': [-1, 1], 'B+': [-1, 1], '2EC': [-2, 2], '2B+': [-2, 2],
    'A': [-2, -2], 'P': [-1, 0], '2P': [-2, 0], 'N': [0, -1], '2N': [0, -2], 'ECP': [-2, 1], 'B+P': [-2, 1], 'B+2P': [-3, 1], 'EC2P': [-3, 1], 'B-P': [0, -1], 'ECA': [-3, -1], 'B+A': [-3, -1], 'B-A': [-1, -3] };
  function daughter(o, mode) {
    var d = DM[mode]; if (!d) { var m = /^B-(\d)N$/.exec(mode); if (m) d = [1, -1 - (+m[1])]; }
    if (!d) return null;
    return { z: o.z + d[0], n: o.n + d[1] };
  }
  function mainMode(o) { return o.decays.length ? o.decays[0][0] : null; }
  // цепочка по основному виду распада до стабильного
  function chain(z, n, maxLen) {
    var out = [], cur = get(z, n), seen = {}, guard = 0;
    if (!cur) return out;
    while (cur && guard++ < (maxLen || 60)) {
      out.push({ o: cur, mode: null, br: null });
      if (cur.stable) break;
      if (seen[key(cur.z, cur.n)]) break;
      seen[key(cur.z, cur.n)] = 1;
      var m = mainMode(cur); if (!m) break;
      var d = daughter(cur, m); if (!d) { out[out.length - 1].mode = m; break; }
      out[out.length - 1].mode = m; out[out.length - 1].br = cur.decays[0][1];
      var nx = get(d.z, d.n);
      if (!nx) { out.push({ o: { z: d.z, n: d.n, a: d.z + d.n, sym: '?', stable: false, missing: true, decays: [] }, mode: null, br: null }); break; }
      cur = nx;
    }
    return out;
  }
  // Бейтман для линейной цепочки: N_i(t), старт — только первый член (N1(0) = 1)
  function bateman(lambdas, t) {
    // N_i(t) при N_1(0) = 1, остальные 0; последний λ может быть 0 (стабильный конец)
    var n = lambdas.length, res = [], i, j, k;
    for (i = 0; i < n; i++) {
      var s = 0, num = 1;
      for (k = 0; k < i; k++) num *= lambdas[k];
      for (j = 0; j <= i; j++) {
        var den = 1;
        for (k = 0; k <= i; k++) if (k !== j) den *= lambdas[k] - lambdas[j];
        s += Math.exp(-lambdas[j] * t) / den;
      }
      res.push(num * s);
    }
    return res;
  }
  // повторное нажатие на уже выбранный нуклид снимает выбор
  function nextSel(sel, o) { return sel && o && sel.z === o.z && sel.n === o.n ? null : o; }
  // обратный индекс распадов: для каждого нуклида — кто в него распадается (любой вид распада с известным дочерним ядром)
  var REV = null;
  function revIndex() {
    if (REV) return REV;
    REV = {};
    NU.forEach(function (o) {
      if (o.stable || o.z === 0) return;
      o.decays.forEach(function (d) {
        if (d[1] != null && d[1] <= 0) return;
        var dd = daughter(o, d[0]); if (!dd) return;
        var t = get(dd.z, dd.n); if (!t || t === o) return;
        (REV[key(t.z, t.n)] = REV[key(t.z, t.n)] || []).push({ o: o, mode: d[0], br: d[1] });
      });
    });
    return REV;
  }
  // все ветви, сходящиеся в ряд (цепочку list): нуклиды, чья цепочка распада по любому виду распада попадает в ряд, и стрелки между ними
  function feeders(list) {
    var R = revIndex(), set = {}, queue = [], edges = [], feed = 0;
    list.forEach(function (c) { if (!c.o.missing) { set[key(c.o.z, c.o.n)] = 'chain'; queue.push(c.o); } });
    while (queue.length) {
      var t = queue.shift(), src = R[key(t.z, t.n)] || [];
      src.forEach(function (e) {
        edges.push({ a: e.o, b: t, mode: e.mode, br: e.br });
        var k = key(e.o.z, e.o.n);
        if (!set[k]) { set[k] = 'feed'; feed++; queue.push(e.o); }
      });
    }
    return { set: set, edges: edges, count: feed };
  }
  var core = { setData: setData, nextSel: nextSel, feeders: feeders, list: function () { return NU; }, get: get, category: category, daughter: daughter, chain: chain, bateman: bateman, meta: function () { return META; }, YEAR: YEAR };
  if (typeof module !== 'undefined' && module.exports) { module.exports = core; return; }
  root.OlNuc = core;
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
  function fnum(x, d) { return x.toFixed(d).replace('.', ',').replace('-', '−'); }
  var CAT = { stable: ['стабильный', '#2b2b2b'], bm: ['β⁻', '#3b6fd8'], bp: ['β⁺ / ЭЗ', '#e0564f'], alpha: ['α', '#f0c020'], sf: ['спонтанное деление', '#5cb85c'], pn: ['p / n', '#9b59b6'], other: ['другой', '#aaaaaa'], unknown: ['нет данных', '#dddddd'] };
  var MODE_RU = { 'B-': 'β⁻', '2B-': '2β⁻', 'B-N': 'β⁻n', 'B-2N': 'β⁻2n', 'EC+B+': 'ЭЗ/β⁺', 'EC': 'ЭЗ', 'B+': 'β⁺', 'A': 'α', 'SF': 'спонтанное деление', 'P': 'p', '2P': '2p', 'N': 'n', '2N': '2n', 'ECP': 'ЭЗ+p', 'B+P': 'β⁺p', 'IT': 'изомерный переход' };
  function modeRu(m) { if (MODE_RU[m]) return MODE_RU[m]; var c = /^\{?\+?(\d+)\}?([A-Za-z]+)$/.exec(m); if (c) return 'кластер ' + sup(c[1]) + c[2].charAt(0) + c[2].slice(1).toLowerCase(); if (m === 'B-A') return 'β⁻α'; if (m === 'ECSF') return 'ЭЗ + деление'; return m; }
  var SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
  function sup(n) { return String(n).replace(/\d/g, function (c) { return SUP[+c]; }); }
  function nucName(o) { return sup(o.a) + o.sym; }
  function hlText(o) {
    if (o.stable) return 'стабилен';
    if (o.sec == null) return o.hlText ? o.hlText + ' ' + o.hlUnit : 'нет данных';
    var t = o.hlText.replace('.', ',').replace(/E\+(\d+)/, '·10^$1');
    var m = /·10\^(\d+)/.exec(t); if (m) t = t.replace(m[0], '·10' + sup(m[1]));
    var u = { ys: 'ис', zs: 'зс', as: 'ас', ps: 'пс', ns: 'нс', us: 'мкс', ms: 'мс', s: 'с', m: 'мин', h: 'ч', d: 'сут', y: 'лет', Y: 'лет', keV: 'кэВ (ширина)', MeV: 'МэВ (ширина)', eV: 'эВ (ширина)' }[o.hlUnit] || o.hlUnit;
    return t + ' ' + u;
  }
  // ---------- карта ----------
  var cv, ctx, W = 0, H = 0, dpr = 1;
  var view = { x0: 0, y0: 0, s: 8 }; // x0,y0 — координаты левого нижнего угла в единицах (N,Z); s — пикселей на единицу
  var colorMode = 'decay', sel = null, chainList = [], showChain = true, branchOn = false, BR = null, seriesShown = false, maxN = 180, maxZ = 120;
  var SYM = {};
  function symTable() { NU.forEach(function (o) { if (o.z > 0 && o.sym && !SYM[o.z]) SYM[o.z] = o.sym; }); }
  function px(n) { return (n - view.x0) * view.s; }
  function py(z) { return H - (z - view.y0) * view.s; }
  function nAt(x) { return view.x0 + x / view.s; }
  function zAt(y) { return view.y0 + (H - y) / view.s; }
  function halfColor(o) {
    if (o.stable) return '#2b2b2b';
    if (o.sec == null) return '#dddddd';
    var l = Math.log10(o.sec), t = (l + 9) / 24; t = Math.max(0, Math.min(1, t));
    // от фиолетового (короткоживущие) через жёлтый к тёмно-зелёному (долгоживущие)
    var stops = [[68, 1, 84], [59, 82, 139], [33, 145, 140], [94, 201, 98], [253, 231, 37]];
    var f = t * (stops.length - 1), i = Math.min(stops.length - 2, Math.floor(f)), k = f - i;
    var c = stops[i].map(function (v, j) { return Math.round(v + (stops[i + 1][j] - v) * k); });
    return 'rgb(' + c.join(',') + ')';
  }
  function color(o) { return colorMode === 'decay' ? CAT[category(o)][1] : halfColor(o); }
  function chainEdges() { var e = []; for (var q = 0; q < chainList.length - 1; q++) e.push({ a: chainList[q].o, b: chainList[q + 1].o, mode: chainList[q].mode }); return e; }
  // три прохода: тёмная кайма, светлая кайма, цветная стрелка — читается на ячейке любого цвета
  function drawArrows(E, s, lw) {
    [[ '#0b0f18', Math.min(3.4, s * 0.3 + 1) ], [ '#ffffff', Math.min(1.8, s * 0.15 + 0.6) ], [ null, 0 ]].forEach(function (pass) {
      E.forEach(function (ed) {
        var a = ed.a, b = ed.b, acol = pass[0] || arrowColor(ed.mode);
        var ax = px(a.n) + s / 2, ay = py(a.z) - s / 2, bx = px(b.n) + s / 2, by = py(b.z) - s / 2;
        if ((ax < -20 && bx < -20) || (ax > W + 20 && bx > W + 20) || (ay < -20 && by < -20) || (ay > H + 20 && by > H + 20)) return;
        var ang = Math.atan2(by - ay, bx - ax), hl = Math.max(6, Math.min(10, s * 0.7)) + (pass[0] ? pass[1] * 0.6 : 0), w = lw + pass[1];
        ctx.strokeStyle = acol; ctx.fillStyle = acol; ctx.lineWidth = w;
        ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx - Math.cos(ang) * hl * 0.5, by - Math.sin(ang) * hl * 0.5); ctx.stroke();
        ctx.lineWidth = pass[0] ? pass[1] : 0.01;
        ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx - hl * Math.cos(ang - 0.4), by - hl * Math.sin(ang - 0.4)); ctx.lineTo(bx - hl * Math.cos(ang + 0.4), by - hl * Math.sin(ang + 0.4)); ctx.closePath(); ctx.fill(); if (pass[0]) ctx.stroke();
      });
    });
  }
  function draw() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H);
    var s = view.s, x, y;
    var n1 = Math.max(0, Math.floor(view.x0)), n2 = Math.min(maxN, Math.ceil(nAt(W)) + 1), z1 = Math.max(0, Math.floor(view.y0)), z2 = Math.min(maxZ, Math.ceil(zAt(0)) + 1);
    var i, o;
    var dimOn = showChain && chainList.length > 1, inChain = {};
    var brOn = dimOn && branchOn && BR;
    if (dimOn) { if (brOn) inChain = BR.set; else chainList.forEach(function (c) { inChain[key(c.o.z, c.o.n)] = 1; }); }
    for (i = 0; i < NU.length; i++) {
      o = NU[i]; if (o.z === 0) continue; // нейтрон
      if (o.n < n1 - 1 || o.n > n2 || o.z < z1 - 1 || o.z > z2) continue;
      x = px(o.n); y = py(o.z) - s;
      ctx.globalAlpha = (dimOn && !inChain[key(o.z, o.n)]) ? 0.16 : 1;
      ctx.fillStyle = color(o); ctx.fillRect(x, y, Math.max(1, s - (s > 4 ? 1 : 0)), Math.max(1, s - (s > 4 ? 1 : 0)));
    }
    ctx.globalAlpha = 1;
    // цепочка
    if (showChain && chainList.length > 1 && s > 2) {
      var lw = Math.max(1.6, s * 0.14), hl0 = 0;
      ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      if (s > 4) { ctx.strokeStyle = '#0b0f18'; ctx.lineWidth = 1.2; chainList.forEach(function (c) { if (!c.o.missing) ctx.strokeRect(px(c.o.n) + 0.6, py(c.o.z) - s + 0.6, s - 1.7, s - 1.7); }); }
      // ветви, сходящиеся в ряд: тонкие стрелки под основной цепочкой, ячейки питающих нуклидов — в коричневой рамке
      if (brOn) {
        if (s > 4) { ctx.strokeStyle = '#7a3300'; ctx.lineWidth = 1.2; Object.keys(BR.set).forEach(function (k) { if (BR.set[k] !== 'feed') return; var f = BY[k]; ctx.strokeRect(px(f.n) + 0.6, py(f.z) - s + 0.6, s - 1.7, s - 1.7); }); }
        drawArrows(BR.edges, s, Math.max(1.1, s * 0.09));
      }
      drawArrows(chainEdges(), s, lw);
      // подписи членов цепочки (с белой каймой), чтобы без нажатия было видно, кто есть кто
      ctx.font = '600 11px system-ui,sans-serif'; ctx.textBaseline = 'middle'; ctx.lineWidth = 3; ctx.strokeStyle = '#fff'; ctx.fillStyle = '#0b0f18'; ctx.lineJoin = 'round';
      var lastPt = [];
      chainList.forEach(function (c, q) {
        if (c.o.missing) return;
        var lx = px(c.o.n) + s + 3, ly = py(c.o.z) - s / 2, tx = nucName(c.o);
        if (lx > W - 30 || ly < 6 || ly > H - 16) return;
        if (lastPt.some(function (u) { return Math.abs(u[0] - lx) < 30 && Math.abs(u[1] - ly) < 13; }) && q !== 0 && q !== chainList.length - 1) return;
        lastPt.push([lx, ly]);
        ctx.textAlign = 'left'; ctx.strokeText(tx, lx, ly); ctx.fillText(tx, lx, ly);
      });
    }
    // выделение
    if (sel) { ctx.strokeStyle = '#ff00aa'; ctx.lineWidth = 2.5; ctx.strokeRect(px(sel.n) - 1.5, py(sel.z) - s - 1.5, s + 2, s + 2); }
    // оси
    ctx.fillStyle = '#333'; ctx.font = '11px system-ui,sans-serif';
    var stepN = niceStep((n2 - n1) / 6), stepZ = niceStep((z2 - z1) / 6);
    ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
    for (var nn = Math.ceil(n1 / stepN) * stepN; nn <= n2; nn += stepN) { var xx = px(nn) + s / 2; if (xx < 24 || xx > W) continue; ctx.fillText(nn, xx, H - 2); }
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    var stepL = niceStep(Math.max(1, 15 / s)); ctx.font = '600 11px system-ui,sans-serif';
    for (var zz = Math.ceil(z1 / stepL) * stepL; zz <= z2; zz += stepL) { var yy = py(zz) - s / 2; if (yy < 12 || yy > H - 14) continue; var sy = SYM[zz]; var lb = zz + (sy ? ' ' + sy : ''); ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.strokeText(lb, 2, yy); ctx.fillStyle = '#0b0f18'; ctx.fillText(lb, 2, yy); }
    ctx.font = '11px system-ui,sans-serif'; ctx.fillStyle = '#333';
    ctx.textAlign = 'right'; ctx.textBaseline = 'top'; ctx.fillText('N →', W - 4, 2);
    ctx.textAlign = 'left'; ctx.fillText('Z ↑', 2, 2);
  }
  function niceStep(v) { var p = Math.pow(10, Math.floor(Math.log10(Math.max(v, 1)))), m = v / p; return Math.max(1, (m < 1.5 ? 1 : m < 3.5 ? 2 : m < 7.5 ? 5 : 10) * p); }
  function resize() {
    var box = $('plot'); W = Math.max(280, Math.floor(box.clientWidth)); H = Math.max(320, Math.min(640, Math.round(W * 1.1)));
    dpr = Math.min(window.devicePixelRatio || 1, 3); cv.width = W * dpr; cv.height = H * dpr; cv.style.width = W + 'px'; cv.style.height = H + 'px';
  }
  function fitAll() { var s = Math.min(W / (maxN + 2), H / (maxZ + 2)); view.s = s; view.x0 = -1; view.y0 = -1 - ((H / s) - (maxZ + 2)) / 2; } // центрируем по вертикали
  function zoomAt(cx, cy, f) {
    var n = nAt(cx), z = zAt(cy), ns = Math.max(1.2, Math.min(40, view.s * f));
    view.s = ns; view.x0 = n - cx / ns; view.y0 = z - (H - cy) / ns;
  }
  // цвет стрелки распада по виду
  var ARROW = { alpha: '#c8960a', bm: '#3b6fd8', bp: '#e0564f', it: '#0f9d9a', sf: '#3f9a3f', pn: '#9b59b6', other: '#777777' };
  function arrowCat(m) {
    if (!m) return 'other';
    if (m === 'IT') return 'it';
    if (m === 'A') return 'alpha';
    if (/^B-/.test(m) || m === '2B-') return /^B-.*[PN]$/.test(m) && m !== 'B-' ? 'bm' : 'bm';
    if (/^(EC|B\+)/.test(m) || m === '2EC' || m === '2B+') return 'bp';
    if (/SF/.test(m)) return 'sf';
    if (/^(\d?P|\d?N)$/.test(m)) return 'pn';
    return 'other';
  }
  function arrowColor(m) { return ARROW[arrowCat(m)]; }
  function legend() {
    var h = '';
    if (colorMode === 'decay') Object.keys(CAT).forEach(function (k) { if (k === 'other' || k === 'unknown') return; h += '<span class="chip"><i style="background:' + CAT[k][1] + '"></i>' + CAT[k][0] + '</span>'; });
    else h = '<span class="chip"><i style="background:#2b2b2b"></i>стабильный</span><span class="chip"><i style="background:rgb(68,1,84)"></i>короткоживущий</span><span class="chip"><i style="background:rgb(33,145,140)"></i>средний</span><span class="chip"><i style="background:rgb(253,231,37)"></i>долгоживущий</span><span class="hint">цвет по lg t½ (от ~10⁻⁹ с до ~10¹⁵ с)</span>';
    if (showChain && chainList.length > 1) h += '<span class="chip arrleg"><b>стрелки:</b></span>' + [['alpha', 'α'], ['bm', 'β⁻'], ['bp', 'β⁺ / ЭЗ'], ['it', 'изомерный переход'], ['sf', 'спонтанное деление'], ['pn', 'p / n']].map(function (q) { return '<span class="chip"><i class="arr" style="background:' + ARROW[q[0]] + '"></i>' + q[1] + '</span>'; }).join('');
    if (showChain && chainList.length > 1 && branchOn && BR) h += '<span class="chip"><i style="background:#fff;border:2px solid #7a3300"></i>питающие нуклиды: ' + BR.count + '</span>';
    $('legend').innerHTML = h;
  }
  // ---------- сведения о нуклиде ----------
  function qText(o) {
    var q = [];
    if (o.qa != null && o.qa > 0) q.push('Qα = ' + o.qa + ' кэВ');
    if (o.qbm != null && o.qbm > 0) q.push('Qβ⁻ = ' + o.qbm + ' кэВ');
    if (o.qec != null && o.qec > 0) q.push('Q(ЭЗ) = ' + o.qec + ' кэВ');
    return q.length ? q.join('; ') : '—';
  }
  function showInfo(o) {
    var h = '<b class="big">' + nucName(o) + '</b> — Z = ' + o.z + ', N = ' + o.n + ', A = ' + o.a + '<br>Период полураспада: <b>' + hlText(o) + '</b>';
    if (!o.stable && o.decays.length) h += '<br>Распад: ' + o.decays.map(function (d) { return modeRu(d[0]) + (d[1] != null ? ' ' + fnum(d[1], d[1] < 1 ? 4 : 1).replace(/,?0+$/, '') + ' %' : ''); }).join('; ');
    else if (o.stable) h += '<br>Стабильный нуклид.';
    h += '<br>Энергии распада: ' + qText(o);
    // дочерние для каждого вида
    var ds = [];
    o.decays.forEach(function (d) { var dd = daughter(o, d[0]); if (dd) { var t = get(dd.z, dd.n); ds.push(modeRu(d[0]) + ' → ' + (t ? nucName(t) : 'Z=' + dd.z + ', N=' + dd.n)); } });
    if (ds.length) h += '<br>Дочерние: ' + ds.join('; ');
    $('info').innerHTML = h;
  }
  function showChainInfo() {
    var box = $('chainBox');
    if (!chainList.length) { box.innerHTML = ''; return; }
    var h = '<div class="chainline">', alphas = 0, betas = 0;
    chainList.forEach(function (c, i) {
      h += '<span class="cn">' + (c.o.missing ? 'Z=' + c.o.z : nucName(c.o)) + '</span>';
      if (c.mode) { h += ' <span class="cm">→<sup>' + modeRu(c.mode) + '</sup></span> '; if (c.mode === 'A') alphas++; if (c.mode === 'B-') betas++; }
    });
    h += '</div>';
    var last = chainList[chainList.length - 1].o;
    h += '<p class="hint">Шагов: ' + (chainList.length - 1) + (alphas || betas ? ' (α: ' + alphas + ', β⁻: ' + betas + ')' : '') + '. ' + (last.stable ? 'Конечный нуклид стабилен.' : 'Цепочка оборвана: нет данных или деление.') + ' Учтены только основные виды распада (наибольшая доля).</p>';
    // лента шагов: нуклид, вид распада (цветной значок), период полураспада, ветвление
    h += '<ol class="cstrip">' + chainList.map(function (c, i) {
      var o = c.o, badge = '';
      if (c.mode) {
        var multi = o.decays && o.decays.length > 1;
        badge = '<span class="cbadge" style="background:' + arrowColor(c.mode) + '">' + modeRu(c.mode) + (multi && c.br != null ? ' ' + fnum(c.br, 1).replace(/,0$/, '') + ' %' : '') + '</span>';
        var oth = o.decays.slice(1).filter(function (d) { return d[1] >= 0.0005; }); if (oth.length) badge += '<span class="cother">другие: ' + oth.map(function (d) { return modeRu(d[0]) + ' ' + (d[1] < 0.001 ? '< 0,001' : fnum(d[1], d[1] < 1 ? 3 : 1).replace(/,0$/, '')) + ' %'; }).join(', ') + '</span>';
      } else if (o.stable) badge = '<span class="cbadge stable">стабилен</span>';
      return '<li class="cstep"><span class="cnum">' + (i + 1) + '</span><span class="cn">' + (o.missing ? 'Z=' + o.z + ', N=' + o.n : nucName(o)) + '</span><span class="chl">' + (o.missing ? '—' : 't½ ' + hlText(o)) + '</span>' + badge + (c.mode ? '<span class="carr" aria-hidden="true">↓</span>' : '') + '</li>';
    }).join('') + '</ol>';
    // таблица
    h += '<div class="tw"><table class="dt"><tr><th>Нуклид</th><th>t½</th><th>Распад</th></tr>' + chainList.map(function (c) { return '<tr><td>' + (c.o.missing ? '?' : nucName(c.o)) + '</td><td>' + (c.o.missing ? '—' : hlText(c.o)) + '</td><td>' + (c.mode ? modeRu(c.mode) + (c.br != null ? ' ' + fnum(c.br, 1).replace(/,0$/, '') + ' %' : '') : '') + '</td></tr>'; }).join('') + '</table></div>';
    box.innerHTML = h;
    buildBateman();
  }
  // ---------- Бейтман ----------
  var batChart = null;
  function buildBateman() {
    var ok = chainList.length >= 2 && chainList.length <= 6 && chainList.every(function (c, i) { return i === chainList.length - 1 ? true : c.o.sec && c.mode && c.mode !== 'SF'; }) && chainList[chainList.length - 1].o;
    $('batSec').hidden = !ok;
    if (!ok || typeof Chart === 'undefined') return;
    var lam = chainList.slice(0, -1).map(function (c) { return Math.LN2 / c.o.sec; });
    // последний член может быть радиоактивным — тогда он тоже распадается, но для активности учитываем только члены цепочки
    var tEnd = 8 / Math.min.apply(null, lam), tMin = 0.001 / Math.max.apply(null, lam);
    if (!isFinite(tEnd) || tEnd <= 0) { $('batSec').hidden = true; return; }
    var pts = chainList.map(function () { return []; }), N = 160, i, j;
    for (i = 0; i <= N; i++) {
      var t = tMin * Math.pow(tEnd / tMin, i / N);
      var Nv = bateman(lam.concat(chainList.length > lam.length ? [0] : []), t);
      for (j = 0; j < chainList.length; j++) {
        var lj = j < lam.length ? lam[j] : 0;
        pts[j].push({ x: t, y: Math.max(1e-12, Nv[j] * lj / lam[0]) });
      }
    }
    var cols = ['#3b6fd8', '#e0564f', '#1a8a4a', '#f0a020', '#9b59b6', '#555'];
    if (batChart) batChart.destroy();
    batChart = new Chart($('chartBat'), { type: 'line', data: { datasets: chainList.map(function (c, j) { return { label: nucName(c.o), data: pts[j], borderColor: cols[j % cols.length], borderWidth: 2, pointRadius: 0 }; }) },
      options: { responsive: true, maintainAspectRatio: false, animation: false, parsing: false, scales: { x: { type: 'logarithmic', title: { display: true, text: 'время, с' } }, y: { type: 'logarithmic', min: 1e-6, title: { display: true, text: 'активность λN (отн. λ₁N₁(0))' } } }, plugins: { legend: { labels: { boxWidth: 14 } } } } });
  }
  var INFO0 = '', CHAIN0 = '';
  function branchRefresh() {
    BR = branchOn && chainList.length > 1 ? feeders(chainList) : null;
    var b = $('btnBranch'); if (!b) return;
    b.setAttribute('aria-pressed', branchOn ? 'true' : 'false');
    b.textContent = branchOn ? 'Скрыть ветви' + (BR ? ' (питают ряд: ' + BR.count + ')' : '') : 'Показать все ветви, питающие ряд';
    b.classList.toggle('on', branchOn); b.disabled = chainList.length < 2;
  }
  function deselect() {
    sel = null; chainList = []; branchOn = false; BR = null;
    branchRefresh();
    $('info').innerHTML = INFO0; $('chainBox').innerHTML = CHAIN0; $('batSec').hidden = true;
    legend(); draw();
  }
  function select(o, center) {
    sel = o; chainList = chain(o.z, o.n); branchRefresh(); $('brRow').hidden = !seriesShown;
    if (center) { view.x0 = o.n - W / view.s / 2; view.y0 = o.z - H / view.s / 2; }
    showInfo(o); showChainInfo(); legend(); draw();
  }
  function findByName(txt) {
    var m = /^\s*(\d+)\s*([A-Za-z]{1,2})\s*$/.exec(txt) || /^\s*([A-Za-z]{1,2})\s*-?\s*(\d+)\s*$/.exec(txt);
    if (!m) return null;
    var A, sym;
    if (/^\d/.test(m[1])) { A = +m[1]; sym = m[2]; } else { sym = m[1]; A = +m[2]; }
    sym = sym[0].toUpperCase() + sym.slice(1).toLowerCase();
    for (var i = 0; i < NU.length; i++) if (NU[i].sym === sym && NU[i].a === A) return NU[i];
    return null;
  }
  var SERIES = [['U-238', 'ряд урана-238'], ['U-235', 'ряд урана-235'], ['Th-232', 'ряд тория-232'], ['Np-237', 'ряд нептуния-237'], ['Sr-90', 'Sr-90 → Zr-90'], ['C-14', 'C-14 → N-14']];
  function init(data) {
    setData(data); symTable(); INFO0 = $('info').innerHTML; CHAIN0 = $('chainBox').innerHTML;
    cv = $('cv'); ctx = cv.getContext('2d');
    resize(); fitAll();
    $('series').innerHTML = SERIES.map(function (s) { return '<button type="button" class="btn" data-s="' + s[0] + '">' + s[1] + '</button>'; }).join('');
    $('series').onclick = function (e) { var b = e.target.closest('button'); if (!b) return; var o = findByName(b.getAttribute('data-s')); if (o) { if (view.s < 6) view.s = 6; seriesShown = true; branchOn = false; select(o, true); } };
    $('btnBranch').onclick = function () { branchOn = !branchOn; branchRefresh(); legend(); draw(); };
    $('colorMode').onchange = function () { colorMode = this.value; legend(); draw(); };
    $('showChain').onchange = function () { showChain = this.checked; legend(); draw(); };
    $('btnFind').onclick = function () { var o = findByName($('find').value); if (o) { if (view.s < 8) view.s = 8; select(o, true); $('findMsg').textContent = ''; } else $('findMsg').textContent = 'Не найдено. Пример: U-238 или 238U.'; };
    $('find').onkeydown = function (e) { if (e.key === 'Enter') $('btnFind').click(); };
    $('btnAll').onclick = function () { fitAll(); draw(); };
    $('btnIn').onclick = function () { zoomAt(W / 2, H / 2, 1.5); draw(); };
    $('btnOut').onclick = function () { zoomAt(W / 2, H / 2, 1 / 1.5); draw(); };
    // указатели: перетаскивание, щипок, касание
    var pts = {}, last = null, pinch = null, moved = false, downAt = null;
    function pos(e) { var r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
    cv.addEventListener('pointerdown', function (e) { cv.setPointerCapture(e.pointerId); pts[e.pointerId] = pos(e); var ids = Object.keys(pts); moved = false; downAt = pos(e); if (ids.length === 1) last = pos(e); if (ids.length === 2) { var a = pts[ids[0]], b = pts[ids[1]]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), cx: (a.x + b.x) / 2, cy: (a.y + b.y) / 2 }; } });
    cv.addEventListener('pointermove', function (e) {
      if (!pts[e.pointerId]) return;
      pts[e.pointerId] = pos(e); var ids = Object.keys(pts);
      if (ids.length === 2 && pinch) {
        var a = pts[ids[0]], b = pts[ids[1]], d = Math.hypot(a.x - b.x, a.y - b.y), cx = (a.x + b.x) / 2, cy = (a.y + b.y) / 2;
        if (pinch.d > 0) zoomAt(pinch.cx, pinch.cy, d / pinch.d);
        view.x0 -= (cx - pinch.cx) / view.s; view.y0 += (cy - pinch.cy) / view.s;
        pinch = { d: d, cx: cx, cy: cy }; moved = true; draw(); return;
      }
      if (ids.length === 1 && last) {
        var p = pos(e), dx = p.x - last.x, dy = p.y - last.y;
        if (Math.hypot(p.x - downAt.x, p.y - downAt.y) > 6) moved = true;
        if (moved) { view.x0 -= dx / view.s; view.y0 += dy / view.s; draw(); }
        last = p;
      }
    });
    function up(e) {
      var p = pts[e.pointerId]; delete pts[e.pointerId];
      if (Object.keys(pts).length < 2) pinch = null;
      if (p && !moved && Object.keys(pts).length === 0) {
        var n = Math.floor(nAt(p.x)), z = Math.floor(zAt(p.y) + 1);
        // ближайший нуклид среди соседних клеток
        var best = null, bd = 1e9;
        for (var dz = -1; dz <= 1; dz++) for (var dn = -1; dn <= 1; dn++) { var o = get(z + dz, n + dn); if (!o || o.z === 0) continue; var cx = px(o.n) + view.s / 2, cy = py(o.z) - view.s / 2, d = Math.hypot(cx - p.x, cy - p.y); if (d < bd) { bd = d; best = o; } }
        if (best && bd <= Math.max(view.s, 14)) { if (nextSel(sel, best) === null) deselect(); else select(best, false); }
      }
      last = null;
    }
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', function (e) { delete pts[e.pointerId]; });
    cv.addEventListener('wheel', function (e) { e.preventDefault(); var p = pos(e); zoomAt(p.x, p.y, e.deltaY < 0 ? 1.15 : 1 / 1.15); draw(); }, { passive: false });
    var tm; window.addEventListener('resize', function () { clearTimeout(tm); tm = setTimeout(function () { var c = nAt(W / 2), zz = zAt(H / 2); resize(); view.x0 = c - W / view.s / 2; view.y0 = zz - H / view.s / 2; draw(); }, 150); });
    legend(); draw();
    var u = findByName('U-238'); if (u) { view.s = Math.max(view.s, 3); }
    fetch('content/nuclides-theory.md' + (SITE.ver ? '?v=' + SITE.ver : '')).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.text(); }).then(function (t) { $('theoryBody').innerHTML = mdToHtml(t); }).catch(function (e) { $('theoryBody').innerHTML = '<p class="hint">Не удалось загрузить теорию: ' + html(e.message) + '</p>'; });
  }
  SITE.json('data/nuclides.json').then(init).catch(function (e) { document.querySelector('main').insertAdjacentHTML('afterbegin', '<p class="warn">Ошибка загрузки данных: ' + html(e.message) + '</p>'); console.error(e); });
  // T-24: перерисовка при смене темы
  if (typeof document !== 'undefined') document.addEventListener('themechange', function () { if (batChart && batChart.canvas && batChart.canvas.isConnected) buildBateman(); });
})(typeof window !== 'undefined' ? window : globalThis);
