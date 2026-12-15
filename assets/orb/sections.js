/* Разделы просмотрщика орбиталей. Классический скрипт: регистрирует разделы в window.OrbSections.
   Каждый раздел: {id, title, create(ctx, el, group) → {enter(refit)}}. Числа берутся из data/reference.json через ctx.val(). */
(function () {
  'use strict';
  var SEC = window.OrbSections = [], S = Math.sqrt;
  var RED = 0xe0453a, BLUE = 0x2f6fde;
  function $(el, q) { return el.querySelector(q); }
  function fmt(x, d) { return (Math.round(x * Math.pow(10, d)) / Math.pow(10, d)).toString().replace('.', ','); }
  function sub(n) { return String(n).replace(/\d/g, function (c) { return '₀₁₂₃₄₅₆₇₈₉'[+c]; }); }
  function sup(n) { return String(n).replace(/\d/g, function (c) { return '⁰¹²³⁴⁵⁶⁷⁸⁹'[+c]; }).replace('-', '⁻').replace('+', '⁺'); }
  function opts(arr, sel) { return arr.map(function (a) { return '<option value="' + a[0] + '"' + (String(a[0]) === String(sel) ? ' selected' : '') + '>' + a[1] + '</option>'; }).join(''); }
  function pills(el, id, arr, sel) { var d = $(el, id); d.innerHTML = arr.map(function (a) { return '<button type="button" data-v="' + a[0] + '" class="' + (String(a[0]) === String(sel) ? 'on' : '') + '">' + a[1] + '</button>'; }).join(''); }
  function setPill(box, v) { [].forEach.call(box.children, function (b) { b.classList.toggle('on', b.dataset.v === String(v)); }); }
  function later(fn) { setTimeout(fn, 20); }

  // ---------- диаграмма уровней на canvas ----------
  function Diagram(canvas, onPick) {
    var self = this; this.c = canvas; this.spec = null; this.build = null; this.hit = [];
    canvas.addEventListener('click', function (e) {
      var r = canvas.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, best = null, bd = 1e9;
      self.hit.forEach(function (o) { var dy = Math.abs(y - o.y), dx = Math.max(0, Math.abs(x - o.x) - o.w / 2); if (dy < 14 && dx < 14 && dy + dx < bd) { bd = dy + dx; best = o; } });
      if (best && onPick) onPick(best.id);
    });
    if (window.ResizeObserver) { var lw = 0; new ResizeObserver(function () { var w = canvas.clientWidth; if (w && Math.abs(w - lw) > 2 && self.build) { lw = w; self.draw(self.build); } }).observe(canvas); }
  }
  Diagram.prototype.draw = function (build) {
    this.build = build; var c = this.c, W = c.clientWidth || 340, spec = build(W), H = spec.H, dpr = Math.min(window.devicePixelRatio || 1, 3);
    c.style.height = H + 'px'; c.width = Math.round(W * dpr); c.height = Math.round(H * dpr);
    var g = c.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H); g.lineCap = 'round';
    (spec.lines || []).forEach(function (l) { g.beginPath(); g.setLineDash(l.dash ? [4, 3] : []); g.strokeStyle = l.col || '#9aa5ba'; g.lineWidth = l.w || 1; g.moveTo(l.x1, l.y1); g.lineTo(l.x2, l.y2); g.stroke(); });
    g.setLineDash([]);
    (spec.texts || []).forEach(function (t) { g.font = (t.bold ? 'bold ' : '') + (t.size || 12) + 'px system-ui,sans-serif'; g.fillStyle = t.col || '#1d2433'; g.textAlign = t.align || 'left'; g.textBaseline = 'middle'; g.fillText(t.s, t.x, t.y); });
    this.hit = [];
    (spec.orbs || []).forEach(function (o) {
      g.beginPath(); g.strokeStyle = o.sel ? '#d6336c' : (o.col || '#1d2433'); g.lineWidth = o.sel ? 4 : 2.5; g.moveTo(o.x - o.w / 2, o.y); g.lineTo(o.x + o.w / 2, o.y); g.stroke();
      function arrow(x, up) { g.beginPath(); g.strokeStyle = '#1d2433'; g.lineWidth = 1.8; var y0 = o.y - 1, y1 = o.y - 15; if (up) { g.moveTo(x, y0); g.lineTo(x, y1); g.moveTo(x - 3, y1 + 4); g.lineTo(x, y1); g.lineTo(x + 3, y1 + 4); } else { g.moveTo(x, y1); g.lineTo(x, y0); g.moveTo(x - 3, y0 - 4); g.lineTo(x, y0); g.lineTo(x + 3, y0 - 4); } g.stroke(); }
      if (o.up) arrow(o.x - (o.dn ? 4 : 0), true); if (o.dn) arrow(o.x + (o.up ? 4 : 0), false);
      if (o.label) { g.font = (o.sel ? 'bold ' : '') + '12px system-ui,sans-serif'; g.fillStyle = o.sel ? '#d6336c' : '#1d2433'; g.textAlign = o.lab === 'l' ? 'right' : 'left'; g.textBaseline = 'middle'; g.fillText(o.label, o.lab === 'l' ? o.x - o.w / 2 - 4 : o.x + o.w / 2 + 4, o.y - 6); }
      if (o.id != null) this.hit.push({ id: o.id, x: o.x, y: o.y, w: o.w });
    }, this);
  };

  // ---------- общие вещи ----------
  function decorAxes(ctx, g, R, unit) { // оси x,y,z и кольца масштаба в плоскости xy
    var T = ctx.THREE, steps = [1, 2, 5, 10, 20, 50, 100, 200], lab = R * 0.05;
    [[1, 0, 0], [0, 1, 0], [0, 0, 1]].forEach(function (a) { g.add(ctx.line([[-a[0] * R, -a[1] * R, -a[2] * R], [a[0] * R, a[1] * R, a[2] * R]], 0x9aa5ba)); });
    g.add(ctx.sprite('z', lab * 1.2, '#444', [0, 0, R * 1.04])); g.add(ctx.sprite('x', lab * 1.2, '#444', [R * 1.04, 0, 0])); g.add(ctx.sprite('y', lab * 1.2, '#444', [0, R * 1.04, 0]));
    steps.forEach(function (r) {
      if (r > R * 0.98) return; var pts = []; for (var i = 0; i <= 96; i++) { var a = 2 * Math.PI * i / 96; pts.push([r * Math.cos(a), r * Math.sin(a), 0]); }
      g.add(ctx.line(pts, 0xc4cbd8, true)); g.add(ctx.sprite(r + ' a₀', lab, '#5d6779', [r * 0.7071, -r * 0.7071, 0]));
    });
  }

  // =====================================================================
  // 1. Атомные орбитали
  // =====================================================================
  SEC.push({ id: 'atom', title: 'Атомные', create: function (ctx, el, group) {
    var M = ctx.M, st = { n: 3, l: 2, k: 0, op: 0.6, clip: false, ghost: true, scale: '40' }, token = 0, decor = new ctx.THREE.Group(), body = new ctx.THREE.Group(), lastR = 40;
    group.add(decor); group.add(body);
    var LN = 'spdfg';
    el.innerHTML = '<h2>Атомные орбитали 1s … 7g</h2>' +
      '<div class="row"><label>n</label><select id="an">' + opts([1, 2, 3, 4, 5, 6, 7].map(function (n) { return [n, n]; }), st.n) + '</select>' +
      '<label style="min-width:0">l</label><select id="al"></select><label style="min-width:0">m</label><select id="ak"></select></div>' +
      '<div class="row"><label>Масштаб</label><select id="asc">' + opts([['20', 'общий, 20 a₀'], ['40', 'общий, 40 a₀'], ['80', 'общий, 80 a₀'], ['150', 'общий, 150 a₀ (до 7s)'], ['auto', 'по размеру орбитали']], st.scale) + '</select></div>' +
      '<div class="row"><label>Прозрачность</label><input type="range" id="aop" min="25" max="100" value="60"></div>' +
      '<div class="pills"><button type="button" id="aclip">Разрез (узлы)</button><button type="button" id="aghost" class="on">Контур 1s</button></div>' +
      '<div class="infoBox" id="ainfo"></div><canvas class="diag" id="arad"></canvas>' +
      '<div class="infoBox"><span class="sw" style="background:#e0453a"></span>ψ&gt;0 <span class="sw" style="background:#2f6fde"></span>ψ&lt;0. Поверхность охватывает 90 % вероятности. Пунктирные кольца — шкала в a₀ (1 a₀ = ' + fmt(ctx.val('orb.a0_A'), 4) + ' Å); все орбитали рисуются в одном масштабе.</div>';
    function fillL() { var h = ''; for (var l = 0; l < Math.min(st.n, 5); l++) h += '<option value="' + l + '"' + (l === st.l ? ' selected' : '') + '>' + st.n + LN[l] + '</option>'; $(el, '#al').innerHTML = h; }
    function fillK() { var h = ''; M.NAMES[st.l].forEach(function (nm, k) { h += '<option value="' + k + '"' + (k === st.k ? ' selected' : '') + '>' + (st.l ? nm : 's') + '</option>'; }); $(el, '#ak').innerHTML = h; }
    function plot(info) {
      var c = $(el, '#arad'), W = c.clientWidth || 340, H = 110, d = Math.min(window.devicePixelRatio || 1, 3); c.style.height = H + 'px'; c.width = W * d; c.height = H * d;
      var g = c.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, W, H);
      var rm = info.rMax * 1.1, mx = 0, i; for (i = 0; i < info.r.length && info.r[i] <= rm; i++) mx = Math.max(mx, info.P[i]);
      var X = function (r) { return 28 + (W - 40) * r / rm; }, Y = function (p) { return H - 22 - (H - 36) * p / mx; };
      g.strokeStyle = '#9aa5ba'; g.beginPath(); g.moveTo(28, H - 22); g.lineTo(W - 8, H - 22); g.moveTo(28, 6); g.lineTo(28, H - 22); g.stroke();
      g.beginPath(); g.strokeStyle = '#2f6fde'; g.lineWidth = 2; for (i = 0; i < info.r.length && info.r[i] <= rm; i++) { var x = X(info.r[i]), y = Y(info.P[i]); if (i) g.lineTo(x, y); else g.moveTo(x, y); } g.stroke();
      g.setLineDash([3, 3]); g.lineWidth = 1; g.strokeStyle = '#e0453a'; info.nodes.forEach(function (r) { g.beginPath(); g.moveTo(X(r), 6); g.lineTo(X(r), H - 22); g.stroke(); });
      g.strokeStyle = '#1a8a4a'; g.beginPath(); g.moveTo(X(info.r90), 6); g.lineTo(X(info.r90), H - 22); g.stroke(); g.setLineDash([]);
      g.fillStyle = '#5d6779'; g.font = '11px system-ui,sans-serif'; g.textBaseline = 'alphabetic'; g.textAlign = 'center';
      var step = rm > 100 ? 50 : rm > 40 ? 20 : rm > 15 ? 5 : 2; for (var r = 0; r <= rm; r += step) { g.fillText(r, X(r), H - 8); }
      g.textAlign = 'left'; g.fillText('r, a₀', W - 40, H - 8); g.fillText('r²R²', 32, 14);
    }
    function rebuild() {
      var my = ++token; ctx.status('Расчёт ' + st.n + LN[st.l] + '…');
      later(function () {
        if (my !== token) return; var t0 = performance.now(), o = M.atomicOrbital(st.n, st.l, st.k), dt = performance.now() - t0, tri = (o.pos.indices.length + o.neg.indices.length) / 3;
        var mxR = 0, pp = o.pos.positions, nn = o.neg.positions, q; for (q = 0; q < pp.length; q += 3) mxR = Math.max(mxR, Math.hypot(pp[q], pp[q + 1], pp[q + 2])); for (q = 0; q < nn.length; q += 3) mxR = Math.max(mxR, Math.hypot(nn[q], nn[q + 1], nn[q + 2]));
        if (st.scale !== 'auto' && mxR > +st.scale * 0.92) { var big = ['20', '40', '80', '150', '300'].filter(function (v) { return +v * 0.92 >= mxR; })[0] || '300'; st.scale = big; if (!$(el, '#asc option[value="300"]')) $(el, '#asc').insertAdjacentHTML('beforeend', '<option value="300">общий, 300 a₀</option>'); $(el, '#asc').value = big; }
        ctx.clear(body); var op = st.op, mp = ctx.mesh(o.pos, RED, { opacity: op }), mn = ctx.mesh(o.neg, BLUE, { opacity: op });
        if (o.pos.indices.length) body.add(mp); if (o.neg.indices.length) body.add(mn);
        if (st.ghost && !(st.n === 1 && st.l === 0)) { var g1 = M.radialInfo(1, 0).r90, gs = new ctx.THREE.Mesh(new ctx.THREE.SphereGeometry(g1, 24, 16), new ctx.THREE.MeshBasicMaterial({ color: 0x888888, wireframe: true, transparent: true, opacity: 0.35 })); body.add(gs); }
        ctx.setClip(st.clip);
        var info = o.info, nm = st.n + LN[st.l] + (st.l ? ' (' + M.NAMES[st.l][st.k] + ')' : '');
        $(el, '#ainfo').innerHTML = '<b>' + nm + '</b>: радиальных узлов ' + (st.n - st.l - 1) + ', угловых (узловых поверхностей) ' + st.l + '.<br>⟨r⟩ = ' + fmt(info.mean, 1) + ' a₀ (' + fmt(info.mean * ctx.val('orb.a0_A'), 2) + ' Å); r(90 %) = ' + fmt(info.r90, 1) + ' a₀' + (info.nodes.length ? '; узлы при r = ' + info.nodes.map(function (r) { return fmt(r, 1); }).join('; ') + ' a₀' : '') + '.';
        plot(info); ctx.render(); frameScale(o.Rmax);
        ctx.status(nm + ': ' + Math.round(dt) + ' мс, ' + Math.round(tri / 1000) + ' тыс. треугольников');
      });
    }
    var lastO = 10;
    function frameScale(Rorb) {
      lastO = Rorb; var R = st.scale === 'auto' ? Rorb : +st.scale; ctx.clear(decor); decorAxes(ctx, decor, R);
      if (Math.abs(R - lastR) > 1e-6) { lastR = R; ctx.frame(R); } ctx.render();
    }
    function enter(refit) { fillL(); fillK(); if (!body.children.length) { lastR = -1; rebuild(); } else { var R = st.scale === 'auto' ? lastO : +st.scale; lastR = R; ctx.frame(R); } }
    $(el, '#an').onchange = function () { st.n = +this.value; if (st.l >= st.n) st.l = st.n - 1; if (st.l > 4) st.l = 4; st.k = 0; fillL(); fillK(); rebuild(); };
    $(el, '#al').onchange = function () { st.l = +this.value; st.k = 0; fillK(); rebuild(); };
    $(el, '#ak').onchange = function () { st.k = +this.value; rebuild(); };
    $(el, '#asc').onchange = function () { st.scale = this.value; lastR = -1; rebuild(); };
    $(el, '#aop').oninput = function () { st.op = this.value / 100; body.children.forEach(function (m) { if (m.material && m.userData.orbMat) { m.material.opacity = st.op; m.material.transparent = st.op < 1; m.material.depthWrite = st.op >= 1; m.material.needsUpdate = true; } }); ctx.render(); };
    $(el, '#aclip').onclick = function () { st.clip = !st.clip; this.classList.toggle('on', st.clip); ctx.setClip(st.clip); };
    $(el, '#aghost').onclick = function () { st.ghost = !st.ghost; this.classList.toggle('on', st.ghost); rebuild(); };
    return { enter: enter };
  } });

  // =====================================================================
  // 2. Гибридные орбитали
  // =====================================================================
  var A = function () { return window.OrbMath.ang; };
  function lin(terms) { var a = A(); var f = function (x, y, z) { var s = 0; for (var i = 0; i < terms.length; i++) s += terms[i][0] * a[terms[i][1]](x, y, z); return s; }; f.terms = terms; return f; }
  var HYB = {
    sp: { name: 'sp', geom: 'линейная', dirs: [[0, 0, 1], [0, 0, -1]], h: [lin([[S(0.5), 's'], [S(0.5), 'pz']]), lin([[S(0.5), 's'], [-S(0.5), 'pz']])], pairs: [[0, 1, 'sp.angle1']], },
    sp2: { name: 'sp²', geom: 'плоский треугольник', dirs: [[1, 0, 0], [-0.5, S(3) / 2, 0], [-0.5, -S(3) / 2, 0]],
      h: [lin([[S(1 / 3), 's'], [S(2 / 3), 'px']]), lin([[S(1 / 3), 's'], [-S(1 / 6), 'px'], [S(0.5), 'py']]), lin([[S(1 / 3), 's'], [-S(1 / 6), 'px'], [-S(0.5), 'py']])], pairs: [[0, 1, 'sp2.angle1']] },
    sp3: { name: 'sp³', geom: 'тетраэдр', dirs: [[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]].map(function (d) { return d.map(function (c) { return c / S(3); }); }),
      h: [[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]].map(function (d) { return lin([[0.5, 's'], [0.5 * d[0], 'px'], [0.5 * d[1], 'py'], [0.5 * d[2], 'pz']]); }), pairs: [[0, 1, 'sp3.angle1']] },
    sp3d: { name: 'sp³d', geom: 'тригональная бипирамида', dirs: [[1, 0, 0], [-0.5, S(3) / 2, 0], [-0.5, -S(3) / 2, 0], [0, 0, 1], [0, 0, -1]],
      h: [lin([[S(1 / 3), 's'], [S(2 / 3), 'px']]), lin([[S(1 / 3), 's'], [-S(1 / 6), 'px'], [S(0.5), 'py']]), lin([[S(1 / 3), 's'], [-S(1 / 6), 'px'], [-S(0.5), 'py']]), lin([[S(0.5), 'pz'], [S(0.5), 'dz2']]), lin([[-S(0.5), 'pz'], [S(0.5), 'dz2']])], pairs: [[0, 1, 'sp3d.angle2'], [0, 3, 'sp3d.angle1']],
      note: 'Три экваториальные (sp²) + две аксиальные (pd) орбитали; в этой упрощённой схеме s целиком уходит в экватор.' },
    sp3d2: { name: 'sp³d²', geom: 'октаэдр', dirs: [[0, 0, 1], [0, 0, -1], [1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0]],
      h: [[0, 0, 1], [0, 0, -1], [1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0]].map(function (d) { var x = d[0], y = d[1], z = d[2], t = [[S(1 / 6), 's']]; if (x) t.push([x * S(0.5), 'px']); if (y) t.push([y * S(0.5), 'py']); if (z) t.push([z * S(0.5), 'pz']);
        if (z) t.push([1 / S(3), 'dz2']); else { t.push([-1 / (2 * S(3)), 'dz2']); t.push([x ? 0.5 : -0.5, 'dx2y2']); } return lin(t); }), pairs: [[0, 2, 'sp3d2.angle1'], [0, 1, 'sp3d2.angle2']] }
  };
  SEC.push({ id: 'hyb', title: 'Гибриды', create: function (ctx, el, group) {
    var HFR = 0.35;
    function frameH() { return st.t.indexOf('d') >= 0 ? 19 : 5.2; }
    var st = { t: 'sp3', i: -1, op: 0.8, nuc: 1 }, body = new ctx.THREE.Group(); group.add(body);
    el.innerHTML = '<h2>Гибридные орбитали</h2><div class="pills" id="htype"></div><div class="row"><label>Показать</label><select id="hi"></select></div><div class="row"><label>Прозрачность</label><input type="range" id="hop" min="25" max="100" value="80"></div><div class="infoBox" id="hinfo"></div>' +
      '<div class="infoBox" id="hform"></div>';
    pills(el, '#htype', Object.keys(HYB).map(function (k) { return [k, HYB[k].name]; }), st.t);
    var SH = {};
    // форма доли: sp, sp², sp³ — схематичная капля; sp³d² — изоповерхность ψ (водородоподобные 3s, 3p, 3d); sp³d — форма доли sp³d², повёрнутая по осям sp³d
    function shapeOf(n) {
      var O = window.OrbMath, H = HYB[st.t], k = st.t + n;
      if (SH[k]) return SH[k];
      if (st.t === 'sp3d') {
        if (!SH.oct) SH.oct = O.hybridIso(HYB.sp3d2.h[0].terms, { n: 3, frac: HFR });
        var d = H.dirs[n]; return SH[k] = { pos: O.orientMesh(SH.oct.pos, d), neg: O.orientMesh(SH.oct.neg, d) };
      }
      if (st.t === 'sp3d2') return SH[k] = O.hybridIso(H.h[n].terms, { n: 3, frac: HFR });
      return SH[k] = O.dropScheme(H.dirs[n]);
    }
    function rebuild() {
      var H = HYB[st.t]; ctx.clear(body); var f0 = H.h[0], mx = 0, i, j; for (i = 0; i < 200; i++) { var a = Math.acos(1 - 2 * (i + 0.5) / 200), b = i * 2.399963; mx = Math.max(mx, Math.abs(f0(Math.sin(a) * Math.cos(b), Math.sin(a) * Math.sin(b), Math.cos(a)))); }
      var L = 2.6, nsh = st.t.indexOf('d') >= 0 ? 3 : 2;
      body.add(ctx.sphere(0.09, 0x444444));
      H.h.forEach(function (f, n) {
        if (st.i >= 0 && st.i !== n) return;
        var iso = shapeOf(n);
        // порядок отрисовки задаётся при создании (renderOrder), поэтому при вращении ничего не «прыгает»
        if (iso.pos.indices.length) body.add(ctx.mesh(iso.pos, RED, { opacity: st.op }));
        if (iso.neg.indices.length) body.add(ctx.mesh(iso.neg, BLUE, { opacity: st.op }));
      });
      H.dirs.forEach(function (d, n) { var u = d.map(function (c) { return c / S(d[0] * d[0] + d[1] * d[1] + d[2] * d[2]); }); body.add(ctx.line([[0, 0, 0], [u[0] * L, u[1] * L, u[2] * L]], 0x777777)); body.add(ctx.sprite(String(n + 1), 0.28, '#1d2433', [u[0] * (L + 0.2), u[1] * (L + 0.2), u[2] * (L + 0.2)])); });
      H.pairs.forEach(function (p) {
        var u = norm(H.dirs[p[0]]), v = norm(H.dirs[p[1]]), ang = ctx.val('hyb.' + p[2]), r = 0.8 + 0.18 * H.pairs.indexOf(p), pts = [], w = Math.acos(Math.max(-1, Math.min(1, dot(u, v)))), k;
        if (w > 3.1) { var q = Math.abs(u[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0]; v = cross(u, q); v = norm(v); w = Math.PI; var half = []; for (k = 0; k <= 24; k++) { var t = Math.PI * k / 24; half.push([r * (u[0] * Math.cos(t) + v[0] * Math.sin(t)), r * (u[1] * Math.cos(t) + v[1] * Math.sin(t)), r * (u[2] * Math.cos(t) + v[2] * Math.sin(t))]); } pts = half; }
        else for (k = 0; k <= 24; k++) { var t2 = w * k / 24, so = Math.sin(w), c1 = Math.sin(w - t2) / so, c2 = Math.sin(t2) / so; pts.push([r * (u[0] * c1 + v[0] * c2), r * (u[1] * c1 + v[1] * c2), r * (u[2] * c1 + v[2] * c2)]); }
        body.add(ctx.line(pts, 0x1a8a4a)); var m = pts[12]; body.add(ctx.sprite(fmt(ang, ang % 1 ? 1 : 0) + '°', 0.3, '#1a8a4a', [m[0] * 1.25, m[1] * 1.25, m[2] * 1.25]));
      });
      var sPct = ctx.val('hyb.' + st.t + '.s'), pPct = ctx.val('hyb.' + st.t + '.p'), dPct = ctx.val('hyb.' + st.t + '.d');
      $(el, '#hinfo').innerHTML = '<b>' + H.name + '</b> — ' + H.geom + '. Орбиталей: ' + H.h.length + '. Состав (в среднем на одну орбиталь): s ' + fmt(sPct, 1) + ' %, p ' + fmt(pPct, 1) + ' %' + (dPct ? ', d ' + fmt(dPct, 1) + ' %' : '') + '.<br>Углы: ' + H.pairs.map(function (p) { return fmt(ctx.val('hyb.' + p[2]), 1) + '°'; }).join(' и ') + '.' + (H.note ? '<br>' + H.note : '');
      var o = '<option value="-1">все ' + H.h.length + '</option>'; H.h.forEach(function (f, n) { o += '<option value="' + n + '"' + (n === st.i ? ' selected' : '') + '>№ ' + (n + 1) + '</option>'; }); $(el, '#hi').innerHTML = o;
      $(el, '#hform').innerHTML = '<span class="sw" style="background:#e0453a"></span>большая доля — «+», <span class="sw" style="background:#2f6fde"></span>малая — «−». ' + (
        st.t === 'sp3d2' ? 'Форма — изоповерхность ψ = Σ c·R(r)·Y на уровне 35 % от максимума |ψ| с водородоподобными радиальными функциями 3s, 3p и 3d (одна оболочка n = 3). Из-за радиальных узлов 3s и 3p у доли появляются дополнительные оболочки.'
        : st.t === 'sp3d' ? 'Форма доли взята у sp³d² (изоповерхность ψ на уровне 35 % от максимума |ψ|, водородоподобные 3s, 3p и 3d), потому что там она получается нагляднее; доля повёрнута вдоль пяти осей sp³d. Это схема формы, а не отдельный расчёт sp³d.'
        : 'Форма — схема («учебная капля»): геометрическая поверхность вращения, а не изоповерхность ψ. Острый конец в ядре, вытянутая большая доля вдоль оси гибрида (длина к ширине ≈ 1,8) и маленькая задняя доля противоположного знака.') + ' Цифры на дугах — углы между осями гибридных орбиталей.';
      ctx.render();
    }
    function norm(d) { var l = S(d[0] * d[0] + d[1] * d[1] + d[2] * d[2]); return [d[0] / l, d[1] / l, d[2] / l]; }
    function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
    function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
    $(el, '#htype').onclick = function (e) { var b = e.target.closest('button'); if (!b) return; st.t = b.dataset.v; st.i = -1; setPill(this, st.t); rebuild(); ctx.frame(frameH()); };
    $(el, '#hi').onchange = function () { st.i = +this.value; rebuild(); };
    $(el, '#hop').oninput = function () { st.op = this.value / 100; rebuild(); };
    return { enter: function () { if (!body.children.length) rebuild(); ctx.frame(frameH()); } };
  } });

  // заполнение групп вырожденных уровней (по возрастанию энергии), правило Хунда внутри группы
  function fillGroups(groups, ne, nOrb) {
    var occ = []; for (var i = 0; i < nOrb; i++) occ.push({ up: 0, dn: 0 });
    groups.forEach(function (g) { var t; for (t = 0; t < g.length && ne > 0; t++) { occ[g[t]].up = 1; ne--; } for (t = 0; t < g.length && ne > 0; t++) { occ[g[t]].dn = 1; ne--; } });
    return occ;
  }
  // =====================================================================
  // 3. МО двухатомных молекул
  // =====================================================================
  var VAL = { H: 1, He: 2, Li: 1, Be: 2, B: 3, C: 4, N: 5, O: 6, F: 7 };
  var MOLS = [['H2', 'H₂'], ['He2', 'He₂'], ['Li2', 'Li₂'], ['Be2', 'Be₂'], ['B2', 'B₂'], ['C2', 'C₂'], ['N2', 'N₂'], ['O2', 'O₂'], ['F2', 'F₂'], ['HF', 'HF'], ['CO', 'CO']];
  function greek(s) { return s.replace('sigma', 'σ').replace('pistar', 'π*').replace('pi', 'π').replace('star', '*'); }
  var TYPE_RU = { b: 'связывающая', a: 'разрыхляющая', n: 'почти несвязывающая' };
  SEC.push({ id: 'mo', title: 'МО', create: function (ctx, el, group) {
    var M = ctx.M, V = ctx.val, st = { mol: 'N2', mix: true, sel: null }, body = new ctx.THREE.Group(), token = 0, model = null, firstFrame = true; group.add(body); group.rotation.y = Math.PI / 2; // ось молекулы (z) по умолчанию горизонтальна
    el.innerHTML = '<h2>МО двухатомных молекул (ЛКАО)</h2><div class="pills" id="mmol"></div>' +
      '<div class="row" id="mmixrow"><label>s–p смешивание</label><button type="button" id="mmix" class="on">вкл</button></div>' +
      '<canvas class="diag" id="mdiag"></canvas><div class="infoBox" id="minfo"></div>' +
      '<div class="infoBox"><span class="sw" style="background:#e0453a"></span>фаза «+», <span class="sw" style="background:#2f6fde"></span>фаза «−». Нажмите на уровень — увидите форму МО (у π-уровней два вырожденных уровня: π<sub>x</sub> и π<sub>y</sub>). Орбитали построены из АО типа Слейтера (ЛКАО); у молекул 2-го периода внутренние 1s не показаны. Высоты уровней у гомоядерных молекул условные, у HF и CO — по потенциалам ионизации (эВ).</div>';
    pills(el, '#mmol', MOLS, st.mol);
    var diag = new Diagram($(el, '#mdiag'), function (id) { st.sel = id; drawDiag(); rebuild3D(); info(); });
    function oneS(a) { return a === 'H' || a === 'He'; }
    function nOf(a) { return oneS(a) ? 1 : 2; }
    function buildModel() {
      var m = st.mol, lam = V('mo.mix.lambda'), L = [], ao = [], hetero = (m === 'HF' || m === 'CO'), d = V('mo.d.' + m) / V('orb.a0_A'), atoms, ne;
      if (!hetero) {
        var a = m.replace('2', ''); atoms = [a, a]; ne = 2 * VAL[a];
        if (oneS(a)) {
          L = [{ id: 's1', label: 'σ1s', E: V('mo.lev.1s.sigma1s'), type: 'b', deg: 1, t: [[0, 's', 1], [1, 's', 1]] }, { id: 's1*', label: 'σ*1s', E: V('mo.lev.1s.sigma1sstar'), type: 'a', deg: 1, t: [[0, 's', 1], [1, 's', -1]] }];
          [0, 1].forEach(function (i) { ao.push({ atom: i, cls: 's', label: '1s', E: V('mo.lev.ao.1s') }); });
        } else {
          var set = st.mix ? 'mix' : 'nomix', E = function (k) { return V('mo.lev.' + set + '.' + k); }, l = st.mix ? lam : 0;
          L = [{ id: 's2', label: 'σ2s', E: E('sigma2s'), type: 'b', deg: 1, t: [[0, 's', 1], [1, 's', 1], [0, 'pz', -l], [1, 'pz', l]] },
            { id: 's2*', label: 'σ*2s', E: E('sigma2sstar'), type: 'a', deg: 1, t: [[0, 's', 1], [1, 's', -1], [0, 'pz', l], [1, 'pz', l]] },
            { id: 'p2', label: 'π2p', E: E('pi2p'), type: 'b', deg: 2, t: [[0, 'px', 1], [1, 'px', 1]] },
            { id: 'z2', label: 'σ2p', E: E('sigma2p'), type: 'b', deg: 1, t: [[0, 'pz', 1], [1, 'pz', -1], [0, 's', l], [1, 's', l]] },
            { id: 'p2*', label: 'π*2p', E: E('pi2pstar'), type: 'a', deg: 2, t: [[0, 'px', 1], [1, 'px', -1]] },
            { id: 'z2*', label: 'σ*2p', E: E('sigma2pstar'), type: 'a', deg: 1, t: [[0, 'pz', 1], [1, 'pz', 1], [0, 's', -l], [1, 's', l]] }];
          [0, 1].forEach(function (i) { ao.push({ atom: i, cls: 's', label: '2s', E: V('mo.lev.ao.2s') }); ao.push({ atom: i, cls: 'p', label: '2p', E: V('mo.lev.ao.2p') }); });
        }
      } else {
        atoms = m === 'HF' ? ['F', 'H'] : ['C', 'O']; ne = VAL[atoms[0]] + VAL[atoms[1]];
        var pre = 'mo.' + m + '.c.', mos = {}, types = m === 'HF' ? { '1sigma': 'n', '2sigma': 'b', '1pi': 'n', '3sigmastar': 'a' } : { '3sigma': 'b', '4sigma': 'a', '1pi': 'b', '5sigma': 'b', '2pistar': 'a', '6sigmastar': 'a' };
        Object.keys(ctx.ref.values).forEach(function (k) { if (k.indexOf(pre) === 0) { var p = k.slice(pre.length).split('.'), mm = /^([A-Z][a-z]?)\d(s|p[xyz])$/.exec(p[1]); (mos[p[0]] = mos[p[0]] || []).push([atoms.indexOf(mm[1]), mm[2], ctx.ref.values[k].value]); } });
        Object.keys(mos).forEach(function (id) { L.push({ id: id, label: greek(id), E: V('mo.' + m + '.E.' + id), type: types[id], deg: /pi/.test(id) ? 2 : 1, t: mos[id] }); });
        atoms.forEach(function (a, i) {
          if (a === 'H') ao.push({ atom: i, cls: 's', label: '1s', E: V('mo.ao.H.1s_or_2s') });
          else { ao.push({ atom: i, cls: 's', label: '2s', E: V('mo.ao.' + a + '.1s_or_2s') }); ao.push({ atom: i, cls: 'p', label: '2p', E: V('mo.ao.' + a + '.2p') }); }
        });
      }
      L.sort(function (x, y) { return x.E - y.E; });
      var left = ne; L.forEach(function (l) { l.ne = Math.min(2 * l.deg, left); left -= l.ne; });
      return { atoms: atoms, d: d, L: L, ao: ao, ne: ne, hetero: hetero };
    }
    function homo() { var h = null; model.L.forEach(function (l) { if (l.ne > 0) h = l; }); return h; }
    function drawDiag() {
      diag.draw(function (W) {
        var H = 336, pad = 30, Es = model.L.map(function (l) { return l.E; }).concat(model.ao.map(function (a) { return a.E; })), lo = Math.min.apply(null, Es), hi = Math.max.apply(null, Es), span = (hi - lo) || 1; lo -= span * 0.07; hi += span * 0.07;
        var Y = function (E) { return H - pad - (H - 2 * pad) * (E - lo) / (hi - lo); }, spec = { H: H, orbs: [], lines: [], texts: [] }, cx = W / 2, aoX = [46, W - 46], pos = {};
        spec.texts.push({ s: 'Энергия ↑' + (model.hetero ? ' (эВ)' : ''), x: 6, y: 10, size: 11, col: '#5d6779' });
        model.ao.forEach(function (a) { var y = Y(a.E); pos[a.atom + a.cls] = { x: aoX[a.atom], y: y }; spec.orbs.push({ x: aoX[a.atom], y: y, w: 42, label: a.label, lab: a.atom ? 'r' : 'l', col: '#7b8598' }); });
        model.L.forEach(function (l) {
          var items = l.deg === 2 ? [0, 1] : [0], w = l.deg === 2 ? 40 : 50, y = Y(l.E), linked = {};
          items.forEach(function (j) {
            var x = cx + (l.deg === 2 ? (j ? 26 : -26) : 0), up = l.deg === 2 ? (l.ne > j ? 1 : 0) : (l.ne > 0 ? 1 : 0), dn = l.deg === 2 ? (l.ne > 2 + j ? 1 : 0) : (l.ne > 1 ? 1 : 0), oid = l.id + (j ? 'y' : '');
            spec.orbs.push({ id: oid, x: x, y: y, w: w, up: up, dn: dn, sel: st.sel === oid, label: j === items.length - 1 ? l.label : '', lab: 'r', col: l.type === 'a' ? '#a02c8f' : '#1d2433' });
            l.t.forEach(function (q) { if (Math.abs(q[2]) < 0.15) return; var p = pos[q[0] + (q[1] === 's' ? 's' : 'p')]; if (!p || linked[p.x + ',' + p.y + ',' + j]) return; linked[p.x + ',' + p.y + ',' + j] = 1; var left = p.x < cx; spec.lines.push({ x1: p.x + (left ? 21 : -21), y1: p.y, x2: x + (left ? -w / 2 : w / 2), y2: y, dash: true, col: '#c4cbd8' }); });
          });
        });
        spec.texts.push({ s: model.atoms[0], x: aoX[0], y: H - 10, align: 'center', bold: true, size: 13 }); spec.texts.push({ s: model.atoms[1], x: aoX[1], y: H - 10, align: 'center', bold: true, size: 13 });
        return spec;
      });
    }
    function info() {
      var b = 0, a = 0, un = 0; model.L.forEach(function (l) { if (l.type === 'b') b += l.ne; else if (l.type === 'a') a += l.ne; un += l.deg === 2 ? (l.ne <= 2 ? l.ne : 4 - l.ne) : (l.ne === 1 ? 1 : 0); });
      var bo = (b - a) / 2, sel = st.sel || (homo() || model.L[0]).id, lv = model.L.filter(function (l) { return l.id === sel.replace(/y$/, ''); })[0] || model.L[0], nm = model.atoms[0] === model.atoms[1] ? MOLS.filter(function (x) { return x[0] === st.mol; })[0][1] : st.mol;
      var h = '<b>' + nm + '</b>: валентных электронов ' + model.ne + '. Порядок связи = (' + b + ' − ' + a + ') / 2 = <b>' + fmt(bo, 1) + '</b>' + (bo <= 0 ? ' — устойчивой молекулы нет' : '') + '. ' + (un ? 'Парамагнитна: неспаренных электронов ' + un + '.' : 'Диамагнитна.') +
        '<br>Выбрана МО <b>' + lv.label + '</b>' + (lv.deg === 2 ? ' (' + (/y$/.test(sel) ? 'y' : 'x') + ')' : '') + ': ' + TYPE_RU[lv.type] + ', электронов на уровне ' + lv.ne + ' из ' + 2 * lv.deg + '.';
      if (model.hetero) h += '<br>Тяжёлый атом ' + model.atoms[0] + ' слева (z < 0). ' + (st.mol === 'CO' ? '5σ — HOMO, неподелённая пара у углерода; 2π* — LUMO.' : '1σ почти целиком 2s F, 1π — неподелённые пары F, 2σ — связь H–F.');
      if (!model.hetero && st.mol === 'He2') h += '<br>Заняты и σ1s, и σ*1s — связи нет.';
      $(el, '#minfo').innerHTML = h;
    }
    function rebuild3D() {
      var my = ++token; ctx.status('Расчёт МО…');
      later(function () {
        if (my !== token) return; var t0 = performance.now(), sel = st.sel || (homo() || model.L[0]).id, comp = /y$/.test(sel) ? 'y' : 'x', lv = model.L.filter(function (l) { return l.id === sel.replace(/y$/, ''); })[0] || model.L[0];
        var pos = model.atoms.map(function (a, i) { return [0, 0, (i ? 0.5 : -0.5) * model.d]; }), minEx = 9;
        var terms = lv.t.map(function (q) { var a = model.atoms[q[0]], n = nOf(a), z = V('mo.zeff.' + a), ty = comp === 'y' && q[1] === 'px' ? 'py' : q[1]; minEx = Math.min(minEx, z / n); return { f: M.makeAO(ty[0] === 's' ? 's' : ty, n, z, pos[q[0]]), c: q[2] }; });
        var fn = function (x, y, z) { var s = 0; for (var i = 0; i < terms.length; i++) s += terms[i].c * terms[i].f(x, y, z); return s; };
        var ex = Math.max(4.5, Math.min(11, V('mo.ext.k') * 1.25 / minEx)), box = [[-ex, ex], [-ex, ex], [-ex - model.d / 2, ex + model.d / 2]], lat = M.cartLattice(box, 64, fn), iso = M.isoBoth(lat, V('mo.iso.frac'));
        ctx.clear(body); if (iso.pos.indices.length) body.add(ctx.mesh(iso.pos, RED, { opacity: 0.85 })); if (iso.neg.indices.length) body.add(ctx.mesh(iso.neg, BLUE, { opacity: 0.85 }));
        model.atoms.forEach(function (a, i) { body.add(ctx.sphere(0.28, 0x555555, pos[i])); body.add(ctx.sprite(a, 0.9, '#111', [pos[i][0] + 0.9, pos[i][1], pos[i][2] + 0.5])); });
        body.add(ctx.cyl(pos[0], pos[1], 0.07, 0x555555)); ctx.setClip(false);
        if (firstFrame || my) { if (firstFrame) { horiz(); ctx.frame(Math.sqrt(ex * ex + (ex + model.d / 2) * (ex + model.d / 2)) * 0.75); firstFrame = false; } }
        ctx.status(lv.label + ': ' + Math.round(performance.now() - t0) + ' мс, ' + Math.round((iso.pos.indices.length + iso.neg.indices.length) / 3000) + ' тыс. треугольников'); ctx.render(); lastFrame = Math.sqrt(ex * ex + (ex + model.d / 2) * (ex + model.d / 2)) * 0.75;
      });
    }
    var lastFrame = 8;
    // камера смотрит спереди (чуть сверху): ось молекулы на экране строго горизонтальна
    function horiz() { var c = ctx.camera, l = c.position.length(); c.position.set(0, 0.3, 1).normalize().multiplyScalar(l); ctx.controls.update(); }
    function setMol(m) {
      st.mol = m; st.mix = ['Li2', 'Be2', 'B2', 'C2', 'N2'].indexOf(m) >= 0; st.sel = null; model = buildModel(); firstFrame = true;
      var two = /^(Li|Be|B|C|N|O|F)2$/.test(m); $(el, '#mmixrow').style.display = two ? '' : 'none'; $(el, '#mmix').textContent = st.mix ? 'вкл' : 'выкл'; $(el, '#mmix').classList.toggle('on', st.mix);
      st.sel = homo() ? homo().id : model.L[0].id; drawDiag(); info(); rebuild3D();
    }
    $(el, '#mmol').onclick = function (e) { var b = e.target.closest('button'); if (b) { setPill(this, b.dataset.v); setMol(b.dataset.v); } };
    $(el, '#mmix').onclick = function () { st.mix = !st.mix; this.textContent = st.mix ? 'вкл' : 'выкл'; this.classList.toggle('on', st.mix); model = buildModel(); drawDiag(); info(); rebuild3D(); };
    return { enter: function (refit) { if (!model) setMol(st.mol); else { drawDiag(); if (refit === true) horiz(); ctx.frame(lastFrame); } } };
  } });

  // =====================================================================
  // 4. Орбитали π-систем (метод Хюккеля)
  // =====================================================================
  var HK = {
    eth: { name: 'Этилен', n: 2, ne: 2, adj: [[0, 1], [1, 0]], xyz: function (L) { return [[-L[0] / 2, 0, 0], [L[0] / 2, 0, 0]]; }, bonds: [[0, 1]], d: ['ethylene'] },
    allyl: { name: 'Аллил', n: 3, ne: 3, adj: [[0, 1, 0], [1, 0, 1], [0, 1, 0]], xyz: function (L) { var s = Math.sin(Math.PI / 3); return [[-L[0] * s, -L[0] * 0.25, 0], [0, L[0] * 0.25, 0], [L[0] * s, -L[0] * 0.25, 0]]; }, bonds: [[0, 1], [1, 2]], d: ['allyl'] },
    but: { name: 'Бутадиен', n: 4, ne: 4, adj: [[0, 1, 0, 0], [1, 0, 1, 0], [0, 1, 0, 1], [0, 0, 1, 0]], xyz: function (L) { var c = Math.cos(Math.PI / 6), s = Math.sin(Math.PI / 6), p = [[0, 0, 0]], sg = 1; L.forEach(function (l) { var q = p[p.length - 1]; p.push([q[0] + l * c, q[1] + sg * l * s, 0]); sg = -sg; }); var cx = 0, cy = 0; p.forEach(function (q) { cx += q[0] / 4; cy += q[1] / 4; }); return p.map(function (q) { return [q[0] - cx, q[1] - cy, 0]; }); }, bonds: [[0, 1], [1, 2], [2, 3]], d: ['butadiene12', 'butadiene23', 'butadiene12'] },
    ben: { name: 'Бензол', n: 6, ne: 6, adj: [[0, 1, 0, 0, 0, 1], [1, 0, 1, 0, 0, 0], [0, 1, 0, 1, 0, 0], [0, 0, 1, 0, 1, 0], [0, 0, 0, 1, 0, 1], [1, 0, 0, 0, 1, 0]], xyz: function (L) { var p = []; for (var i = 0; i < 6; i++) p.push([L[0] * Math.cos(Math.PI / 3 * i), L[0] * Math.sin(Math.PI / 3 * i), 0]); return p; }, bonds: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 0]], d: ['benzene'] }
  };
  SEC.push({ id: 'huc', title: 'π-МО', create: function (ctx, el, group) {
    var M = ctx.M, V = ctx.val, st = { m: 'but', q: 3, sel: 0 }, body = new ctx.THREE.Group(), model = null, tpl = {}; group.add(body);
    el.innerHTML = '<h2>π-МО по Хюккелю</h2><div class="pills" id="km"></div><div class="row" id="kqrow"><label>Аллил</label><span class="pills" id="kq"></span></div><canvas class="diag" id="kdiag"></canvas><div class="infoBox" id="kinfo"></div>' +
      '<div class="infoBox"><span class="sw" style="background:#e0453a"></span>верхняя доля «+», <span class="sw" style="background:#2f6fde"></span>«−»; размер доли на атоме пропорционален |c|. Плоскость молекулы — узловая для всех π-МО. Энергия E = α + xβ, β &lt; 0, поэтому большие x — ниже по энергии. α = ' + fmt(V('huckel.alpha_eV'), 2) + ' эВ, β = ' + fmt(V('huckel.beta_eV'), 2) + ' эВ (приблизительно, см. data/reference.json).</div>';
    pills(el, '#km', [['eth', 'Этилен'], ['allyl', 'Аллил'], ['but', 'Бутадиен'], ['ben', 'Бензол']], st.m); pills(el, '#kq', [[2, 'катион'], [3, 'радикал'], [4, 'анион']], st.q);
    var diag = new Diagram($(el, '#kdiag'), function (id) { st.sel = +id; draw(); build3D(); info(); });
    function setM(m) {
      st.m = m; var H = HK[m], r = M.huckel(H.adj), occN = m === 'allyl' ? st.q : H.ne; model = { H: H, x: r.vals, c: r.vecs, ne: occN };
      var groups = [], i; for (i = 0; i < H.n; i++) { if (groups.length && Math.abs(r.vals[i] - r.vals[groups[groups.length - 1][0]]) < 1e-6) groups[groups.length - 1].push(i); else groups.push([i]); }
      model.groups = groups; model.occ = fillGroups(groups, occN, H.n); st.sel = Math.max(0, model.occ.filter(function (o) { return o.up; }).length - 1);
      $(el, '#kqrow').style.display = m === 'allyl' ? '' : 'none';
      var L = H.d.map(function (k) { return V('huckel.dCC.' + k); }); model.pos = H.xyz(L);
      draw(); info(); build3D(); ctx.frame(Math.max.apply(null, model.pos.map(function (p) { return Math.sqrt(p[0] * p[0] + p[1] * p[1]); })) + 1.9);
    }
    function draw() {
      diag.draw(function (W) {
        var H = 300, pad = 26, n = model.H.n, xs = model.x, mx = Math.max(2.1, Math.abs(xs[0]) + 0.2), Y = function (x) { return M.huckelY(x, mx, H, pad); }, spec = { H: H, orbs: [], lines: [], texts: [] }; // большие x (ниже по энергии) — ниже на экране
        spec.texts.push({ s: 'Энергия ↑', x: 6, y: 10, size: 11, col: '#5d6779' }); spec.lines.push({ x1: 40, y1: Y(0), x2: W - 10, y2: Y(0), dash: true, col: '#b7bfcd' }); spec.texts.push({ s: 'α', x: 30, y: Y(0), align: 'right', size: 12, col: '#5d6779' });
        model.groups.forEach(function (g) {
          g.forEach(function (i, j) { var x = W / 2 + (j - (g.length - 1) / 2) * 52, o = model.occ[i]; spec.orbs.push({ id: i, x: x, y: Y(xs[i]), w: 44, up: o.up, dn: o.dn, sel: st.sel === i, label: j === g.length - 1 ? '' : '', col: '#1d2433' }); spec.texts.push({ s: 'ψ' + (i + 1), x: x, y: Y(xs[i]) + 11, align: 'center', size: 10, col: st.sel === i ? '#d6336c' : '#5d6779' }); });
          spec.texts.push({ s: 'α' + (xs[g[0]] >= 0 ? '+' : '−') + fmt(Math.abs(xs[g[0]]), 3) + 'β', x: W - 8, y: Y(xs[g[0]]), align: 'right', size: 11, col: '#5d6779' });
        });
        return spec;
      });
    }
    function info() {
      var al = V('huckel.alpha_eV'), be = V('huckel.beta_eV'), xs = model.x, sel = st.sel, sumx = 0; model.occ.forEach(function (o, i) { sumx += (o.up + o.dn) * xs[i]; });
      var odd = model.ne % 2, ref = (model.ne - odd) , de = sumx - ref;
      var cs = model.c[sel].map(function (c) { return fmt(c, 3); }), nodes = 0; for (var i = 1; i < model.H.n; i++) if (model.c[sel][i] * model.c[sel][i - 1] < -1e-9) nodes++;
      $(el, '#kinfo').innerHTML = '<b>' + model.H.name + (model.H.n === 3 ? ' (' + model.ne + ' π-электрона)' : '') + '</b>: π-электронов ' + model.ne + ', E<sub>π</sub> = ' + model.ne + 'α ' + (sumx >= 0 ? '+ ' : '− ') + fmt(Math.abs(sumx), 3) + 'β. Энергия делокализации = ' + fmt(de, 3) + 'β ≈ ' + fmt(-de * be, 2) + ' эВ (относительно изолированных двойных связей).<br>ψ' + (sel + 1) + ': E = α ' + (xs[sel] >= 0 ? '+ ' : '− ') + fmt(Math.abs(xs[sel]), 3) + 'β = ' + fmt(al + xs[sel] * be, 2) + ' эВ; коэффициенты по атомам: ' + cs.join('; ') + '. Узлов (смен знака между соседями): ' + nodes + '.';
    }
    function lobe(sign) { return tpl[sign] || (tpl[sign] = null); }
    function build3D() {
      ctx.clear(body); var P = model.pos, c = model.c[st.sel];
      P.forEach(function (p) { body.add(ctx.sphere(0.13, 0x666666, p)); });
      model.H.bonds.forEach(function (b) { body.add(ctx.cyl(P[b[0]], P[b[1]], 0.05, 0x888888)); });
      c.forEach(function (ci, i) { if (Math.abs(ci) < 1e-3) return; var m = ctx.polar(ci > 0 ? function (x, y, z) { return z; } : function (x, y, z) { return -z; }, 1.9 * Math.abs(ci), { nth: 28, nph: 40, opacity: 0.88 }); m.position.set(P[i][0], P[i][1], P[i][2]); body.add(m); });
      ctx.render();
    }
    $(el, '#km').onclick = function (e) { var b = e.target.closest('button'); if (b) { setPill(this, b.dataset.v); setM(b.dataset.v); } };
    $(el, '#kq').onclick = function (e) { var b = e.target.closest('button'); if (b) { st.q = +b.dataset.v; setPill(this, st.q); setM('allyl'); } };
    return { enter: function () { if (!model) setM(st.m); else ctx.frame(Math.max.apply(null, model.pos.map(function (p) { return Math.sqrt(p[0] * p[0] + p[1] * p[1]); })) + 1.9); } };
  } });

  // =====================================================================
  // 5. Расщепление d-уровней в поле лигандов
  // =====================================================================
  var DN = { dz2: 'z²', dx2y2: 'x²−y²', dxy: 'xy', dxz: 'xz', dyz: 'yz' }, DIDS = ['dz2', 'dx2y2', 'dxy', 'dxz', 'dyz'];
  SEC.push({ id: 'cf', title: 'd-поле', create: function (ctx, el, group) {
    var M = ctx.M, V = ctx.val, st = { g: 'oh', nd: 4, spin: 'high', mode: 'elong', s: 0.8, sel: 'dz2' }, body = new ctx.THREE.Group(), maxF = {}; group.add(body);
    el.innerHTML = '<h2>d-орбитали в поле лигандов</h2><div class="pills" id="cg"></div>' +
      '<div class="row"><label>d-электронов</label><select id="cnd">' + opts([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(function (n) { return [n, 'd' + sup(n)]; }), st.nd) + '</select>' +
      '<span class="pills" id="cspin"></span></div>' +
      '<div class="row" id="ctrow"><label>Искажение</label><span class="pills" id="cmode"></span></div><div class="row" id="ctrow2"><label>Величина</label><input type="range" id="cs" min="0" max="100" value="80"></div>' +
      '<div class="pills" id="cpre"></div>' +
      '<canvas class="diag" id="cdiag"></canvas><div class="infoBox" id="cinfo"></div>' +
      '<div class="infoBox">Нажмите на уровень — покажем эту d-орбиталь. Энергии даны в долях Δ<sub>o</sub> от барицентра (центра тяжести 5 уровней); Δ<sub>t</sub> = 4/9 Δ<sub>o</sub>. Поправки на спаривание (P) в КСПЭ не включены.</div>';
    pills(el, '#cg', [['oh', 'Октаэдр'], ['td', 'Тетраэдр'], ['sq', 'Квадрат'], ['tet', 'Искажённый октаэдр']], st.g); pills(el, '#cspin', [['high', 'слабое поле (в.с.)'], ['low', 'сильное поле (н.с.)']], st.spin); pills(el, '#cmode', [['elong', 'удлинение по z'], ['comp', 'сжатие по z']], st.mode);
    pills(el, '#cpre', [['cu', 'Cu²⁺ d⁹'], ['cr', 'Cr²⁺/Mn³⁺ d⁴ (в.с.)'], ['co', 'Co²⁺/Ni³⁺ d⁷ (н.с.)']], '');
    function levels(s) {
      var g = st.g, E = {}, sets = {}, ir = {};
      if (g === 'oh' || (g === 'tet' && !s)) { E = { dz2: 0.6, dx2y2: 0.6, dxy: -0.4, dxz: -0.4, dyz: -0.4 }; ir = { dz2: 'e', dx2y2: 'e', dxy: 't', dxz: 't', dyz: 't' }; }
      else if (g === 'td') { var dt = V('cf.Dt_over_Do'); E = { dz2: -0.6 * dt, dx2y2: -0.6 * dt, dxy: 0.4 * dt, dxz: 0.4 * dt, dyz: 0.4 * dt }; ir = { dz2: 'e', dx2y2: 'e', dxy: 't', dxz: 't', dyz: 't' }; }
      else if (g === 'sq') { E = { dxz: V('cf.sq.dxzyz'), dyz: V('cf.sq.dxzyz'), dz2: V('cf.sq.dz2'), dxy: V('cf.sq.dxy'), dx2y2: V('cf.sq.dxy') + V('cf.sq.dsq') }; ir = { dxz: 'eg', dyz: 'eg', dz2: 'a1g', dxy: 'b2g', dx2y2: 'b1g' }; }
      else { var d1 = (st.mode === 'elong' ? 1 : -1) * s * V('cf.tet.d1max'), d2 = d1 * V('cf.tet.d2_over_d1'); E = { dz2: 0.6 - d1 / 2, dx2y2: 0.6 + d1 / 2, dxz: -0.4 - d2 / 3, dyz: -0.4 - d2 / 3, dxy: -0.4 + 2 * d2 / 3 }; ir = { dz2: 'a1g', dx2y2: 'b1g', dxz: 'eg', dyz: 'eg', dxy: 'b2g' }; }
      var setOf = (g === 'oh' || g === 'tet') ? { dz2: 1, dx2y2: 1, dxy: 0, dxz: 0, dyz: 0 } : g === 'td' ? { dz2: 0, dx2y2: 0, dxy: 1, dxz: 1, dyz: 1 } : { dz2: 0, dxy: 0, dxz: 0, dyz: 0, dx2y2: 1 };
      return DIDS.map(function (id) { return { id: id, E: E[id], set: setOf[id], ir: ir[id] }; });
    }
    function state() {
      var s = st.g === 'tet' ? st.s : 0, lv = levels(s), high = st.g === 'td' ? true : st.spin === 'high', occ = M.fillD(lv.map(function (l) { return { E: l.E, set: l.set }; }), st.nd, high), l0 = levels(0), cf = 0, cf0 = 0, un = 0;
      occ.forEach(function (o, i) { var n = o.up + o.dn; cf += n * lv[i].E; cf0 += n * l0[i].E; if (o.up + o.dn === 1) un++; });
      return { lv: lv, occ: occ, cf: cf, cf0: cf0, un: un, high: high };
    }
    function jt() { // тип эффекта Яна–Теллера для октаэдра
      var l0 = levels(0), occ = M.fillD(l0.map(function (l) { return { E: l.E, set: l.set }; }), st.nd, st.spin === 'high'), ne = 0, nt = 0, ue = 0, ut = 0; occ.forEach(function (o, i) { var n = o.up + o.dn; if (l0[i].set) { ne += n; } else nt += n; });
      var tp = [1, 2, 4, 5], strong = (ne === 1 || ne === 3), weak = tp.indexOf(nt) >= 0 && !(st.spin === 'high' && st.nd === 5);
      if (st.nd === 5 && st.spin === 'high') weak = false; if (nt === 3 && ne === 0) weak = false; if (nt === 6) weak = false; if (nt === 3 && ne === 2) weak = false;
      return strong ? 'сильный (eg заселён неравномерно: e = ' + ne + ')' : weak ? 'слабый (t₂g заселён неравномерно: t = ' + nt + ')' : 'нет (заселённость симметрична)';
    }
    function draw() {
      var S0 = state();
      diag.draw(function (W) {
        var H = 310, lo = -0.75, hi = 1.7, pad = 22, Y = function (E) { return H - pad - (H - 2 * pad) * (E - lo) / (hi - lo); }, spec = { H: H, orbs: [], lines: [], texts: [] };
        spec.texts.push({ s: 'Энергия ↑ (Δo)', x: 6, y: 10, size: 11, col: '#5d6779' }); spec.lines.push({ x1: 50, y1: Y(0), x2: W - 10, y2: Y(0), dash: true, col: '#b7bfcd' }); spec.texts.push({ s: 'барицентр', x: W - 10, y: Y(0) - 8, align: 'right', size: 10, col: '#8590a3' });
        var irRows = []; var rows = {}; S0.lv.forEach(function (l, i) { var k = Math.round(l.E * 1000); (rows[k] = rows[k] || []).push(i); });
        Object.keys(rows).forEach(function (k) {
          var ix = rows[k]; ix.forEach(function (i, j) { var l = S0.lv[i], o = S0.occ[i], x = W / 2 + 14 + (j - (ix.length - 1) / 2) * 50; spec.orbs.push({ id: l.id, x: x, y: Y(l.E), w: 42, up: o.up, dn: o.dn, sel: st.sel === l.id, col: '#1d2433' }); spec.texts.push({ s: DN[l.id], x: x, y: Y(l.E) + 11, align: 'center', size: 10, col: st.sel === l.id ? '#d6336c' : '#5d6779' }); });
          var l0 = S0.lv[ix[0]]; irRows.push({ s: irName(l0.ir, ix.length), y: Y(l0.E) });
        });
        irRows.sort(function (p, q) { return p.y - q.y; }); irRows.forEach(function (t, i) { if (i && t.y - irRows[i - 1].y < 14) t.y = irRows[i - 1].y + 14; spec.texts.push({ s: t.s, x: 8, y: t.y, size: 12, bold: true, col: '#1f4fa8' }); });
        var ys = S0.lv.map(function (l) { return l.E; }), mnE = Math.min.apply(null, ys), mxE = Math.max.apply(null, ys);
        if (st.g === 'oh' || st.g === 'td') { var xx = 58; spec.lines.push({ x1: xx, y1: Y(mnE), x2: xx, y2: Y(mxE), col: '#1a8a4a', w: 1.5 }); spec.texts.push({ s: st.g === 'oh' ? 'Δo' : 'Δt', x: xx + 4, y: (Y(mnE) + Y(mxE)) / 2, size: 12, col: '#1a8a4a', bold: true }); }
        return spec;
      });
    }
    function irName(ir, n) { return { e: 'e' + (st.g === 'oh' || st.g === 'tet' ? 'g' : ''), t: st.g === 'td' ? 't₂' : 't₂g', a1g: 'a₁g', b1g: 'b₁g', b2g: 'b₂g', eg: 'eg' }[ir] || ir; }
    function info() {
      var S0 = state(), n = st.nd, t = '', un = S0.un, cf = S0.cf;
      var fmtD = function (x) { return (x >= 0 ? '+' : '−') + fmt(Math.abs(x), 3); };
      t += '<b>' + { oh: 'Октаэдр', td: 'Тетраэдр', sq: 'Квадрат', tet: 'Искажённый октаэдр' }[st.g] + ', d' + sup(n) + (st.g === 'td' ? ' (в.с.)' : st.g === 'sq' ? '' : ', ' + (S0.high ? 'в.с.' : 'н.с.')) + '</b>: ';
      t += 'КСПЭ = ' + fmtD(cf) + ' Δo' + (st.g === 'td' ? ' (' + fmtD(cf / V('cf.Dt_over_Do')) + ' Δt)' : '') + '; неспаренных электронов ' + un + ', μ<sub>spin</sub> = ' + fmt(Math.sqrt(un * (un + 2)), 2) + ' μB.';
      if (st.g === 'tet') { t += '<br>Эффект Яна–Теллера: ' + jt() + '. Выигрыш от искажения: ' + fmtD(S0.cf - S0.cf0) + ' Δo (при ' + Math.round(st.s * 100) + ' % максимума).'; }
      if (st.g === 'td') t += '<br>В тетраэдрическом поле Δt мало (4/9 Δo), поэтому комплексы почти всегда высокоспиновые.';
      if (st.g === 'sq') t += '<br>Для d⁸ в сильном поле (Ni²⁺, Pd²⁺, Pt²⁺) заняты четыре нижние d-орбитали, x²−y² свободна — квадратные диамагнитные комплексы. Δsq (x²−y² − xy) ≈ ' + fmt(V('cf.sq.dsq'), 1) + ' Δo.';
      $(el, '#cinfo').innerHTML = t;
    }
    function ligands() {
      var L = V('cf.bond_A'), g = st.g, s = st.g === 'tet' ? st.s : 0, k = (st.mode === 'elong' ? 1 : -1) * s * V('cf.tet.zlig'), a = L / Math.sqrt(3);
      if (g === 'td') return [[a, a, a], [a, -a, -a], [-a, a, -a], [-a, -a, a]];
      if (g === 'sq') return [[L, 0, 0], [-L, 0, 0], [0, L, 0], [0, -L, 0]];
      var Z = L * (1 + k); return [[L, 0, 0], [-L, 0, 0], [0, L, 0], [0, -L, 0], [0, 0, Z], [0, 0, -Z]];
    }
    function build3D() {
      ctx.clear(body); body.add(ctx.sphere(0.28, 0xe39b2d)); var P = ligands();
      P.forEach(function (p) { body.add(ctx.sphere(0.24, 0x6c8ebf, p)); body.add(ctx.cyl([0, 0, 0], p, 0.04, 0x9aa5ba)); });
      var f = M.ang[st.sel]; if (!maxF[st.sel]) { var mx = 0; for (var i = 0; i < 400; i++) { var a = Math.acos(1 - 2 * (i + 0.5) / 400), b = i * 2.399963; mx = Math.max(mx, Math.abs(f(Math.sin(a) * Math.cos(b), Math.sin(a) * Math.sin(b), Math.cos(a)))); } maxF[st.sel] = mx; }
      body.add(ctx.polar(f, 1.55 / maxF[st.sel], { opacity: 0.8 })); ctx.render();
    }
    function refresh() { draw(); info(); build3D(); }
    $(el, '#cg').onclick = function (e) { var b = e.target.closest('button'); if (!b) return; st.g = b.dataset.v; setPill(this, st.g); ui(); refresh(); };
    $(el, '#cnd').onchange = function () { st.nd = +this.value; setPill($(el, '#cpre'), ''); refresh(); };
    $(el, '#cspin').onclick = function (e) { var b = e.target.closest('button'); if (!b || st.g === 'td') return; st.spin = b.dataset.v; setPill(this, st.spin); refresh(); };
    $(el, '#cmode').onclick = function (e) { var b = e.target.closest('button'); if (!b) return; st.mode = b.dataset.v; setPill(this, st.mode); refresh(); };
    $(el, '#cs').oninput = function () { st.s = this.value / 100; refresh(); };
    $(el, '#cpre').onclick = function (e) { var b = e.target.closest('button'); if (!b) return; var p = { cu: [9, 'high'], cr: [4, 'high'], co: [7, 'low'] }[b.dataset.v]; st.g = 'tet'; st.nd = p[0]; st.spin = p[1]; st.mode = 'elong'; st.s = 0.8; $(el, '#cs').value = 80; $(el, '#cnd').value = st.nd; setPill($(el, '#cg'), 'tet'); setPill($(el, '#cspin'), st.spin); setPill($(el, '#cmode'), 'elong'); setPill(this, b.dataset.v); ui(); refresh(); };
    function ui() { var tet = st.g === 'tet'; $(el, '#ctrow').style.display = tet ? '' : 'none'; $(el, '#ctrow2').style.display = tet ? '' : 'none'; $(el, '#cspin').style.opacity = st.g === 'td' ? 0.4 : 1; }
    var diag = new Diagram($(el, '#cdiag'), function (id) { st.sel = id; draw(); build3D(); });
    ui();
    return { enter: function () { refresh(); ctx.frame(3.3); } };
  } });
})();
