/* 3D-поверхности комплексообразования: z = αn или n̄ над lg C(L) и lg C(M).
   Расчёт — ядро complexes.js (OlComplex: точный баланс масс C(L) = [L] + n̄·C(M)). Рисование — свой canvas 2D с проекцией (без новых библиотек). */
(function () {
  'use strict';
  if (typeof document === 'undefined') return;
  var C = window.OlComplex, $ = function (id) { return document.getElementById(id); };
  var ref = null, sysList = [], cur = null, surf = null, dirty = true;
  var R = { l0: -6, l1: 1, m0: -6, m1: 0 }; // диапазоны lg C
    var chart2 = null;
  var COL = ['#1f4fa8', '#a5281b', '#146c36', '#6a1b9a', '#a84300', '#0f6e60', '#ad1457'];
  var COLD = ['#8fb4ff', '#ff8a7a', '#5fd68f', '#d7a6f0', '#ffb070', '#5fd3c4', '#f48fb1'];
  function dark() { return !!(window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches); }
  function fmt(x, d) { return x.toFixed(d).replace('.', ',').replace('-', '−'); }
  function sci(x) { if (!isFinite(x)) return '—'; if (x === 0) return '0'; if (x >= 0.001 && x < 1000) return String(+x.toPrecision(3)).replace('.', ','); var s = x.toExponential(2).split('e'); return s[0].replace('.', ',') + '·10' + s[1].replace('+', '').replace('-', '⁻').replace(/\d/g, function (c) { return '⁰¹²³⁴⁵⁶⁷⁸⁹'[+c]; }); }
  function html(s) { return String(s).replace(/[&<>]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]; }); }
  function betaOf(s) { return s.beta.map(function (b) { return b == null ? 0 : b; }); }
  function num(id, d) { var x = parseFloat(String($(id).value).replace(',', '.')); return isFinite(x) ? x : d; }

  // состояние в точке: общие концентрации → свободный [L], доли, n̄
  function state(beta, CM, CL) {
    var l = C.solveFreeL(beta, CM, CL), a = C.alphas(beta, l);
    return { l: l, a: a, nbar: C.nbar(beta, l) };
  }
  var N = 30;
  function build() {
    var b = betaOf(cur), z = $('zsel').value, g = [], i, j;
    for (j = 0; j <= N; j++) {
      var row = [], lm = R.m0 + (R.m1 - R.m0) * j / N, CM = Math.pow(10, lm);
      for (i = 0; i <= N; i++) {
        var ll = R.l0 + (R.l1 - R.l0) * i / N, st = state(b, CM, Math.pow(10, ll));
        row.push(z === 'nbar' ? st.nbar : st.a[+z]);
      }
      g.push(row);
    }
    surf = g;
  }
  // палитра: от синего через бирюзовый к жёлтому (одинаковая в обеих темах, подписи — цветом текста)
  function color(t) {
    t = Math.max(0, Math.min(1, t));
    var st = [[40, 60, 140], [30, 130, 170], [60, 180, 130], [200, 210, 70], [250, 230, 120]];
    var x = t * (st.length - 1), k = Math.min(st.length - 2, Math.floor(x)), f = x - k;
    return 'rgb(' + st[k].map(function (v, q) { return Math.round(v + (st[k + 1][q] - v) * f); }).join(',') + ')';
  }
  function zMax() { return $('zsel').value === 'nbar' ? Math.max(1, betaOf(cur).length) : 1; }

  // ---------- 3D через three.js (буфер глубины), библиотека подгружается при первом показе ----------
  var T3 = null, OC = null, R3 = null, loading = null;
  function load3d() {
    if (loading) return loading;
    loading = Promise.all([import('./vendor/three/build/three.module.min.js'), import('./vendor/three/addons/controls/OrbitControls.js')]).then(function (m) { T3 = m[0]; OC = m[1].OrbitControls; setup3d(); }).catch(function (e) { $('c3note').textContent = 'Не удалось загрузить 3D: ' + (e && e.message); });
    return loading;
  }
  function label(text, color, px) {
    var c = document.createElement('canvas'), g = c.getContext('2d'), f = (px || 44) + 'px system-ui, sans-serif';
    g.font = f; var w = Math.ceil(g.measureText(text).width) + 12; c.width = w; c.height = (px || 44) + 14;
    g = c.getContext('2d'); g.font = f; g.fillStyle = color; g.textBaseline = 'middle'; g.fillText(text, 6, c.height / 2);
    var t = new T3.CanvasTexture(c); t.anisotropy = 2;
    var sp = new T3.Sprite(new T3.SpriteMaterial({ map: t, depthTest: false, transparent: true }));
    sp.scale.set(c.width / c.height * 0.15 * (px || 44) / 44, 0.15 * (px || 44) / 44, 1); sp.renderOrder = 10;
    return sp;
  }
  function setup3d() {
    var cv = $('c3d');
    var renderer = new T3.WebGLRenderer({ canvas: cv, antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    var scene = new T3.Scene(), cam = new T3.PerspectiveCamera(38, 1, 0.1, 100);
    var ctl = new OC(cam, cv); ctl.enablePan = false; ctl.minDistance = 2.2; ctl.maxDistance = 9; ctl.maxPolarAngle = Math.PI / 2 - 0.05;
    ctl.addEventListener('change', function () { renderer.render(scene, cam); });
    R3 = { renderer: renderer, scene: scene, cam: cam, ctl: ctl, group: new T3.Group() };
    scene.add(R3.group);
    resetView();
    draw();
  }
  function resetView() { if (!R3) return; R3.cam.position.set(-0.89, 2.3, 4.67); R3.ctl.target.set(0, -0.1, 0); R3.ctl.update(); }
  function clearGroup() { var g = R3.group; while (g.children.length) { var o = g.children.pop(); if (o.geometry) o.geometry.dispose(); if (o.material) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); } } }
  function draw() {
    if (!surf) return;
    var ll = num('lgL3', -2), lm = num('lgM3', -2), b = betaOf(cur), st = state(b, Math.pow(10, lm), Math.pow(10, ll));
    var zv = $('zsel').value === 'nbar' ? st.nbar : st.a[+$('zsel').value];
    readout(st, ll, lm, zv);
    if (!R3) { load3d(); return; }
    var W = $('c3d').parentElement.clientWidth, H = Math.round(Math.min(W * 0.95, 420));
    R3.renderer.setSize(W, H, false); $('c3d').style.height = H + 'px'; R3.cam.aspect = W / H; R3.cam.updateProjectionMatrix();
    clearGroup();
    var G = R3.group, ink = getComputedStyle(document.body).color, zm = zMax(), dk = dark();
    // координаты: x = lg C(L), z = lg C(M), y = высота
    var pos = [], col = [], idx = [], i, j, c = new T3.Color();
    for (j = 0; j <= N; j++) for (i = 0; i <= N; i++) {
      pos.push(-1 + 2 * i / N, -1 + 2 * Math.max(0, Math.min(1, surf[j][i] / zm)), -1 + 2 * j / N);
      var m = /rgb\((\d+),(\d+),(\d+)\)/.exec(color(surf[j][i] / zm)); c.setRGB(m[1] / 255, m[2] / 255, m[3] / 255, T3.SRGBColorSpace); col.push(c.r, c.g, c.b);
    }
    for (j = 0; j < N; j++) for (i = 0; i < N; i++) { var a = j * (N + 1) + i, bb = a + 1, d = a + N + 1, e = d + 1; idx.push(a, d, bb, bb, d, e); }
    var geo = new T3.BufferGeometry();
    geo.setAttribute('position', new T3.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new T3.Float32BufferAttribute(col, 3)); geo.setIndex(idx);
    G.add(new T3.Mesh(geo, new T3.MeshBasicMaterial({ vertexColors: true, side: T3.DoubleSide })));
    var wf = new T3.WireframeGeometry(geo); G.add(new T3.LineSegments(wf, new T3.LineBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.13 })));
    // рамка основания и вертикальная ось
    var lc = dk ? 0xb8c2d6 : 0x3c465a;
    var base = new T3.BufferGeometry().setFromPoints([new T3.Vector3(-1, -1, -1), new T3.Vector3(1, -1, -1), new T3.Vector3(1, -1, 1), new T3.Vector3(-1, -1, 1)]);
    G.add(new T3.LineLoop(base, new T3.LineBasicMaterial({ color: lc })));
    G.add(new T3.Line(new T3.BufferGeometry().setFromPoints([new T3.Vector3(-1, -1, 1), new T3.Vector3(-1, 1, 1)]), new T3.LineBasicMaterial({ color: lc })));
    // деления и подписи
    function ticks(axis) {
      var a0 = axis === 'x' ? R.l0 : R.m0, a1 = axis === 'x' ? R.l1 : R.m1;
      var tv = axis === 'x' ? [a0, (a0 + a1) / 2, a1] : [a0, a1];
      for (var ti = 0; ti < tv.length; ti++) { var t = tv[ti];
        var u = -1 + 2 * (t - a0) / (a1 - a0), sp = label(fmt(t, 0), ink, 40);
        if (axis === 'x') sp.position.set(u, -1.05, 1.3); else if (t === a0) sp.position.set(-1.6, -1.12, -1.6); else sp.position.set(-1.5, -1.05, u + 0.08);
        G.add(sp);
      }
    }
    ticks('x'); ticks('y');
    var tx = label('lg C(L)', ink, 46); tx.position.set(0.55, -1.1, 1.5); G.add(tx);
    var ty = label('lg C(M)', ink, 46); ty.position.set(-1.55, -1.08, 0); G.add(ty);
    for (var k = 0; k <= 2; k++) { var tz = label(fmt(zm * k / 2, 1), ink, 40); if (k === 0) continue; tz.position.set(-1.22, -1 + k, 1.05); G.add(tz); }
    var tn = label($('zsel').value === 'nbar' ? 'n̄' : 'α', ink, 48); tn.position.set(-1.05, 1.22, 1.22); G.add(tn);
    // текущая точка
    var px = -1 + 2 * (ll - R.l0) / (R.l1 - R.l0), py = -1 + 2 * (lm - R.m0) / (R.m1 - R.m0);
    if (px >= -1 && px <= 1 && py >= -1 && py <= 1) {
      var pz = -1 + 2 * Math.max(0, Math.min(1, zv / zm));
      var mk = new T3.Mesh(new T3.SphereGeometry(0.055, 20, 14), new T3.MeshBasicMaterial({ color: dk ? 0xff5a5a : 0xd00000 }));
      mk.position.set(px, pz, py); G.add(mk);
      var dl = new T3.Line(new T3.BufferGeometry().setFromPoints([new T3.Vector3(px, -1, py), new T3.Vector3(px, pz, py)]), new T3.LineDashedMaterial({ color: new T3.Color(ink), dashSize: 0.05, gapSize: 0.04 }));
      dl.computeLineDistances(); G.add(dl);
    }
    R3.renderer.render(R3.scene, R3.cam);
  }
  function readout(st, ll, lm, zv) {
    var CM = Math.pow(10, lm), CL = Math.pow(10, ll), bound = CL - st.l;
    var o = '<b>C(L) = ' + sci(CL) + ', C(M) = ' + sci(CM) + ' моль/л.</b> Свободный [L] = ' + sci(st.l) + ' моль/л (lg[L] = ' + fmt(Math.log10(st.l), 2) + '); n̄ = ' + fmt(st.nbar, 3) + '.';
    o += '<div class="f3"><table><tr><th>Форма</th><th>α</th><th>c, моль/л</th></tr>';
    st.a.forEach(function (a, i) { if (i > 0 && cur.beta[i - 1] == null) return; o += '<tr><td>' + html(cur.forms[i]) + '</td><td>' + fmt(a * 100, a >= 0.1 ? 1 : 2) + ' %</td><td>' + sci(a * CM) + '</td></tr>'; });
    o += '</table></div>';
    var sumA = st.a.reduce(function (s, x) { return s + x; }, 0), balL = st.l + st.nbar * CM;
    o += '<p class="hint">Проверка: Σα = ' + fmt(sumA, 4) + '; [L] + n̄·C(M) = ' + sci(balL) + ' ≈ C(L) = ' + sci(CL) + '.</p>';
    $('r3').innerHTML = o;
  }
  function drawStack() {
    if (typeof Chart === 'undefined' || !$('stack').open) return;
    var b = betaOf(cur), n = b.length, lg = b.filter(function (x) { return x > 0; }).map(Math.log10);
    var lo = lg.length ? -Math.max.apply(null, lg) - 3 : -8, hi = lg.length ? -Math.min.apply(null, lg) + 3 : 2;
    lo = Math.max(lo, -14); hi = Math.min(hi, 3);
    var ds = [], ser = []; for (var k = 0; k <= n; k++) ser.push([]);
    for (var x = lo; x <= hi + 1e-9; x += (hi - lo) / 120) { var a = C.alphas(b, Math.pow(10, x)), cum = 0; a.forEach(function (v, i) { cum += v; ser[i].push({ x: x, y: cum }); }); }
    var pal = dark() ? COLD : COL;
    ser.forEach(function (d, i) { if (i > 0 && cur.beta[i - 1] == null) return; ds.push({ label: cur.forms[i], data: d, borderColor: pal[i % pal.length], backgroundColor: pal[i % pal.length] + '99', fill: i === 0 ? 'origin' : '-1', pointRadius: 0, borderWidth: 1 }); });
    var ll = num('lgL3', -2), lm = num('lgM3', -2), st = state(b, Math.pow(10, lm), Math.pow(10, ll)), lf = Math.log10(st.l);
    ds.push({ label: 'текущая точка', data: [{ x: lf, y: 0 }, { x: lf, y: 1 }], borderColor: dark() ? '#e6eaf2' : '#1d2433', borderDash: [4, 3], pointRadius: 0, fill: false, borderWidth: 1.5 });
    if (chart2) chart2.destroy();
    if (dark()) { Chart.defaults.color = '#c9d2e3'; Chart.defaults.borderColor = 'rgba(201,210,227,0.25)'; }
    chart2 = new Chart($('chart2'), { type: 'line', data: { datasets: ds }, options: { responsive: true, maintainAspectRatio: false, animation: false,
      scales: { x: { type: 'linear', min: lo, max: hi, title: { display: true, text: 'lg [L] свободного' } }, y: { min: 0, max: 1, stacked: false, title: { display: true, text: 'накопленная доля' } } },
      plugins: { legend: { labels: { boxWidth: 12 } } } } });
  }
  function refresh(rebuild) { if (!cur) return; if (rebuild || !surf) build(); draw(); drawStack(); }
  function fillZ() {
    var s = $('zsel'), old = s.value, o = '<option value="0">' + html(cur.forms[0]) + ' (α₀)</option>';
    for (var i = 1; i <= cur.beta.length; i++) if (cur.beta[i - 1] != null) o += '<option value="' + i + '">' + html(cur.forms[i]) + ' (α' + i + ')</option>';
    o += '<option value="nbar">среднее лигандное число n̄</option>';
    s.innerHTML = o; if ([].some.call(s.options, function (op) { return op.value === old; })) s.value = old; else s.value = cur.beta.length >= 1 ? String(cur.beta.length) : '0';
  }
  function customSys() {
    var kind = $('customKind').value, p = String($('customK').value).split(/[;\s]+/).filter(Boolean).map(function (x) { return parseFloat(x.replace(',', '.')); }).filter(isFinite).slice(0, 6);
    if (!p.length) p = [3, 3];
    var beta = [], b = 1; p.forEach(function (v) { b *= kind === 'kd' ? 1 / v : Math.pow(10, v); beta.push(b); });
    var forms = ['M']; for (var i = 1; i <= beta.length; i++) forms.push('ML' + (i > 1 ? i : ''));
    cur = { id: '__custom', beta: beta, forms: forms }; $('c3note').textContent = 'Свои константы.'; fillZ(); refresh(true);
  }
  function pickSystem() {
    var id = $('sys').value;
    if (id === '__custom') { customSys(); return; }
    cur = sysList.filter(function (s) { return s.id === id; })[0] || cur; $('c3note').textContent = '';
    fillZ(); refresh(true);
  }
  function bindControls() {
    $('c3d').style.touchAction = 'none';
    $('rotL').onclick = function () { if (R3) { R3.scene.rotation.y -= 0; orbit(-0.3); } };
    $('rotR').onclick = function () { if (R3) orbit(0.3); };
    $('resetV').onclick = resetView;
  }
  function orbit(d) { var p = R3.cam.position, t = R3.ctl.target, x = p.x - t.x, z = p.z - t.z; p.x = t.x + x * Math.cos(d) + z * Math.sin(d); p.z = t.z - x * Math.sin(d) + z * Math.cos(d); R3.ctl.update(); }
  function sync(fromRange, rId, iId) {
    if (fromRange) $(iId).value = fmt(+$(rId).value, 2).replace('−', '-'); else { var v = num(iId, NaN); if (isFinite(v)) $(rId).value = v; }
  }
  function init(r) {
    ref = r; sysList = C.systems(r); cur = sysList.filter(function (s) { return s.id === $('sys').value; })[0] || sysList[0];
    fillZ(); bindControls();
    $('sys').addEventListener('change', pickSystem);
    ['customK', 'customKind'].forEach(function (id) { var el = $(id); if (el) el.addEventListener('input', function () { if ($('sys').value === '__custom') customSys(); }); });
    [['lgL3r', 'lgL3'], ['lgM3r', 'lgM3']].forEach(function (p) {
      $(p[0]).addEventListener('input', function () { sync(true, p[0], p[1]); refresh(false); });
      $(p[1]).addEventListener('input', function () { sync(false, p[0], p[1]); refresh(false); });
    });
    $('zsel').addEventListener('change', function () { refresh(true); });
    $('stack').addEventListener('toggle', drawStack);
    window.addEventListener('resize', function () { refresh(false); });
    if (window.matchMedia) matchMedia('(prefers-color-scheme: dark)').addEventListener('change', function () { refresh(false); });
    // 3D-блок рисуется, только когда открыт
    $('sec3d').addEventListener('toggle', function () { if ($('sec3d').open) refresh(true); });
    refresh(true);
    fetch('content/complexes3d-theory.md' + (window.SITE && SITE.ver ? '?v=' + SITE.ver : '')).then(function (x) { return x.text(); }).then(function (t) {
      $('theory3d').innerHTML = t.split(/\n\s*\n/).map(function (p) { p = p.trim(); if (/^## /.test(p)) return '<h3>' + html(p.slice(3)) + '</h3>'; return '<p>' + html(p).replace(/\$([^$]*)\$/g, '$1').replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>') + '</p>'; }).join('');
    }).catch(function () {});
  }
  document.addEventListener('DOMContentLoaded', function () {
    if (!$('c3d')) return;
    SITE.json('data/reference.json').then(init).catch(function () { $('r3').textContent = 'Не удалось загрузить данные.'; });
  });
})();
