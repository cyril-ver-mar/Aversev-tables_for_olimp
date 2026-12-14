/* Просмотр кристаллических структур на 3Dmol 2.5.5.
   Данные: data/crystals.json (атомы элементарной ячейки в долях) + data/reference.json (параметры ячейки, радиусы, источники). */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var ref, db, viewer, model, cur = null, fileMode = false, sigma = 1e-3;
  var st = { s: 'nacl', n: 1, scale: 0.35, bonds: true, cell: true, spin: false };

  function val(id) { var v = ref.values[id]; if (!v) throw new Error('нет значения ' + id); return v.value; }
  function esc(s) { return String(s).replace(/[&<>]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]; }); }
  function status(t) { $('status').textContent = t; }

  function readUrl() {
    var q = new URLSearchParams(location.search);
    if (q.get('s')) st.s = q.get('s');
    if (q.get('n')) st.n = Math.max(1, Math.min(3, +q.get('n') || 1));
    if (q.get('r')) st.scale = Math.max(0.1, Math.min(1, +q.get('r') || 0.35));
    if (q.get('b')) st.bonds = q.get('b') !== '0';
    if (q.get('c')) st.cell = q.get('c') !== '0';
  }
  function writeUrl() {
    if (fileMode) return;
    var q = new URLSearchParams({ s: st.s, n: st.n, r: st.scale, b: st.bonds ? 1 : 0, c: st.cell ? 1 : 0 });
    history.replaceState(null, '', location.pathname + '?' + q.toString());
  }

  // параметры ячейки: число, ссылка на reference.json или «=a»
  function cellOf(s) {
    var c = s.cell, a = val(c.a);
    function g(x) { return x === '=a' ? a : (typeof x === 'number' ? x : val(x)); }
    return { a: a, b: g(c.b), c: g(c.c), al: c.alpha, be: c.beta, ga: c.gamma };
  }
  function toCart(f, p) {
    var r = Math.PI / 180, ca = Math.cos(p.al * r), cb = Math.cos(p.be * r), cg = Math.cos(p.ga * r), sg = Math.sin(p.ga * r);
    var bx = p.b * cg, by = p.b * sg, cx = p.c * cb, cy = p.c * (ca - cb * cg) / sg;
    var cz = Math.sqrt(Math.max(0, p.c * p.c - cx * cx - cy * cy));
    return [f[0] * p.a + f[1] * bx + f[2] * cx, f[1] * by + f[2] * cy, f[2] * cz];
  }

  // атомы n×n×n ячеек вместе с атомами на гранях и рёбрах (они показываются во всех ячейках, которым принадлежат)
  function buildAtoms(s, n) {
    var p = cellOf(s), atoms = [], i, t0, t1, t2;
    s.atoms.forEach(function (a) {
      for (t0 = 0; t0 <= n; t0++) for (t1 = 0; t1 <= n; t1++) for (t2 = 0; t2 <= n; t2++) {
        var f = [a.f[0] + t0, a.f[1] + t1, a.f[2] + t2];
        if (f[0] > n + sigma || f[1] > n + sigma || f[2] > n + sigma) continue;
        var c = toCart(f, p), sp = s.species[a.sp];
        atoms.push({ elem: a.sp, x: c[0], y: c[1], z: c[2], color: sp.color, serial: atoms.length, bonds: [], bondOrder: [], properties: { sp: a.sp, f: f } });
      }
    });
    var bl = null;
    s.bonds.forEach(function (b) {
      for (i = 0; i < atoms.length; i++) for (var j = i + 1; j < atoms.length; j++) {
        var A = atoms[i], B = atoms[j];
        if (!((A.elem === b.a && B.elem === b.b) || (A.elem === b.b && B.elem === b.a))) continue;
        var d = Math.hypot(A.x - B.x, A.y - B.y, A.z - B.z);
        if (d < b.max && d > 0.5) { A.bonds.push(j); A.bondOrder.push(1); B.bonds.push(i); B.bondOrder.push(1); if (bl == null || d < bl.d) bl = { d: d, a: b.a, b: b.b }; }
      }
    });
    return { atoms: atoms, p: p, bl: bl };
  }

  function stickRadius() { return 0.09; }
  function applyStyle() {
    if (!model) return;
    viewer.setStyle({}, {});
    if (cur && !fileMode) {
      Object.keys(cur.species).forEach(function (k) {
        var r = val(cur.species[k].r) * st.scale;
        var style = { sphere: { radius: r } };
        if (st.bonds) style.stick = { radius: stickRadius(), color: cur.species[k].color };
        viewer.setStyle({ elem: k }, style);
      });
    } else {
      viewer.setStyle({}, { stick: { radius: 0.12 }, sphere: { scale: 0.27 } });
    }
    drawCell();
    viewer.render();
  }
  function drawCell() {
    try { viewer.removeUnitCell(model); } catch (e) { /* ячейки нет */ }
    if (!st.cell || !model.getCrystData || !model.getCrystData()) return;
    viewer.addUnitCell(model, {
      box: { color: isDark() ? '#c5cddb' : '#444444' },
      alabel: 'a', blabel: 'b', clabel: 'c',
      astyle: { color: '#dc2626', radius: 0.05, midpos: -1 },
      bstyle: { color: '#16a34a', radius: 0.05, midpos: -1 },
      cstyle: { color: '#2563eb', radius: 0.05, midpos: -1 },
      alabelstyle: { fontColor: '#dc2626', fontSize: 14, showBackground: false, inFront: true },
      blabelstyle: { fontColor: '#16a34a', fontSize: 14, showBackground: false, inFront: true },
      clabelstyle: { fontColor: '#2563eb', fontSize: 14, showBackground: false, inFront: true }
    });
  }

  function show(id, keepView) {
    var s = db.structures.filter(function (x) { return x.id === id; })[0] || db.structures[0];
    cur = s; fileMode = false; st.s = s.id; $('sel').value = s.id;
    var built = buildAtoms(s, st.n), p = built.p;
    viewer.removeAllLabels(); viewer.removeAllShapes(); viewer.removeAllModels();
    model = viewer.addModel();
    model.addAtoms(built.atoms);
    model.setCrystData(p.a, p.b, p.c, p.al, p.be, p.ga);
    viewer.setClickable({}, true, onPick);
    applyStyle();
    if (!keepView) { viewer.zoomTo(); viewer.rotate(25, 'y'); viewer.rotate(-18, 'x'); fitZoom(); }
    viewer.render();
    fillInfo(s, built);
    status(s.formula + ' · ' + built.atoms.length + ' атомов на экране');
    writeUrl();
  }

  function fillInfo(s, built) {
    var p = built.p, cnt = {};
    s.atoms.forEach(function (a) { cnt[a.sp] = (cnt[a.sp] || 0) + 1; });
    var cells = [['a', p.a]]; if (Math.abs(p.c - p.a) > 1e-9) cells.push(['c', p.c]);
    var dims = cells.map(function (x) { return x[0] + ' = ' + x[1].toFixed(4).replace(/0+$/, '').replace(/\.$/, '') + ' Å'; }).join(', ') + (p.ga === 120 ? ', γ = 120°' : '');
    var src = ref.sources[s.source], v = ref.values[s.cell.a];
    $('info').innerHTML = '<h3>' + esc(s.name) + ' · ' + s.formula + '</h3><dl>' +
      '<dt>Тип</dt><dd>' + esc(s.kind) + '</dd>' +
      '<dt>Пр. группа</dt><dd>' + esc(s.spaceGroup) + '</dd>' +
      '<dt>Ячейка</dt><dd>' + dims + '</dd>' +
      '<dt>Атомов в ячейке</dt><dd>' + Object.keys(cnt).map(function (k) { return s.species[k].label + ' — ' + cnt[k]; }).join(', ') + '</dd>' +
      '<dt>КЧ</dt><dd>' + esc(s.cn) + '</dd>' +
      (built.bl ? '<dt>Расстояние</dt><dd>d(' + built.bl.a + '–' + built.bl.b + ') = ' + built.bl.d.toFixed(3) + ' Å</dd>' : '') +
      '</dl><p>' + esc(s.description) + '</p>' +
      '<div class="hint">' + (v && !v.verified ? 'Значения ещё не сверены коллегой. ' : '') + 'Источник параметров: ' + esc(src ? src.cite : s.source) + '</div>';
    $('legend').innerHTML = Object.keys(s.species).map(function (k) {
      var sp = s.species[k];
      return '<span><i style="background:' + sp.color + '"></i>' + sp.label + ' (r = ' + val(sp.r) + ' Å)</span>';
    }).join('');
  }

  function onPick(atom) {
    if (!atom) return;
    if (fileMode) { status((atom.elem || '?') + ' #' + (atom.serial + 1) + ' · ' + [atom.x, atom.y, atom.z].map(function (x) { return x.toFixed(3); }).join(', ') + ' Å'); return; }
    var sp = cur.species[atom.elem], f = atom.properties && atom.properties.f;
    status((sp ? sp.label : atom.elem) + (f ? ' · в долях: ' + f.map(function (x) { return +x.toFixed(3); }).join(', ') : '') + (atom.bonds ? ' · связей: ' + atom.bonds.length : ''));
  }

  function openFile(file) {
    var rd = new FileReader();
    rd.onload = function () {
      var text = String(rd.result), ext = file.name.split('.').pop().toLowerCase();
      try {
        viewer.removeAllLabels(); viewer.removeAllShapes(); viewer.removeAllModels();
        if (ext === 'mae') { if (!window.PVMae) throw new Error('нет assets/mae.js'); var sc = window.PVMae.to3Dmol(text); model = viewer.addModel(); model.addAtoms(sc.atoms); }
        else model = viewer.addModel(text, ext === 'mol' ? 'sdf' : ext, { keepH: true, assignBonds: true });
        if (!model.selectedAtoms({}).length) throw new Error('в файле нет атомов');
        fileMode = true; cur = null;
        viewer.setClickable({}, true, onPick);
        applyStyle(); viewer.zoomTo(); viewer.render();
        $('info').innerHTML = '<h3>' + esc(file.name) + '</h3><p>Атомов: ' + model.selectedAtoms({}).length + '. Это ваш файл, в справочнике он не сохраняется.</p>';
        $('legend').innerHTML = '';
        status(file.name);
      } catch (e) { status('Ошибка файла: ' + e.message); }
    };
    rd.readAsText(file);
  }

  // 3Dmol держит постоянным вертикальный угол обзора: в узком окне (ширина < высоты) модель нужно уменьшать пропорционально ширине
  function fitZoom() { var v = $('view'), a = v.clientWidth / Math.max(1, v.clientHeight); viewer.zoomTo(); viewer.zoom(0.9 * Math.min(1, a)); }
  function refit() { fitZoom(); viewer.render(); }
  function bind() {
    $('sel').onchange = function () { show(this.value); };
    $('scale').oninput = function () { st.scale = +this.value; applyStyle(); writeUrl(); };
    $('nsc').onchange = function () { st.n = +this.value; if (!fileMode) show(st.s, true); };
    $('cBonds').onchange = function () { st.bonds = this.checked; applyStyle(); writeUrl(); };
    $('cCell').onchange = function () { st.cell = this.checked; applyStyle(); writeUrl(); };
    $('cSpin').onchange = function () { st.spin = this.checked; viewer.spin(st.spin ? 'y' : false, 0.6); };
    $('btnFit').onclick = refit;
    $('btnPanel').onclick = function () {
      var c = $('lay').classList.toggle('collapsed');
      this.setAttribute('aria-expanded', String(!c)); this.textContent = c ? '⚙ Панель' : '✕ Скрыть';
      setTimeout(function () { viewer.resize(); refit(); }, 60);
    };
    $('file').onchange = function () { if (this.files[0]) openFile(this.files[0]); };
    $('btnBack').onclick = function () { show(st.s); };
    $('btnLink').onclick = function () {
      var u = location.href, b = this;
      (navigator.clipboard ? navigator.clipboard.writeText(u) : Promise.reject()).then(function () { b.textContent = 'Скопировано'; }, function () { prompt('Ссылка:', u); });
    };
    // при заметной смене размера (поворот телефона, окно) модель вписывается заново; мелкие сдвиги (адресная строка) — только перерисовка
    if (window.ResizeObserver) {
      var lw = 0, lh = 0;
      new ResizeObserver(function (es) {
        var r = es[0].contentRect, big = Math.abs(r.width - lw) > 60 || Math.abs(r.height - lh) > 120;
        lw = r.width; lh = r.height; viewer.resize();
        if (big) refit(); else viewer.render();
      }).observe($('view'));
    }
  }

  function isDark() { return !!(window.SITE && SITE.isDark ? SITE.isDark() : matchMedia('(prefers-color-scheme: dark)').matches); }
  function init() {
    readUrl();
    var dark = isDark();
    viewer = window.crystalViewer = $3Dmol.createViewer($('view'), (window.gl3dConfig || Object)({ backgroundColor: dark ? '#10141c' : '#ffffff', antialias: true }));
    $('sel').innerHTML = db.structures.map(function (s) { return '<option value="' + s.id + '">' + esc(s.name) + ' — ' + s.formula + '</option>'; }).join('');
    $('scale').value = st.scale; $('nsc').value = st.n; $('cBonds').checked = st.bonds; $('cCell').checked = st.cell;
    var vals = Object.keys(ref.values).length, unv = Object.keys(ref.values).filter(function (k) { return !ref.values[k].verified; }).length;
    $('src').innerHTML = '<p>Все числа (параметры ячеек, радиусы) взяты из <a href="data/reference.json">data/reference.json</a>, у каждого указан источник. Сейчас там ' + vals + ' значений, не сверено коллегами: ' + unv + '.</p><p class="hint">Положения атомов в ячейке — <a href="data/crystals.json">data/crystals.json</a>, строится скриптом tools/gen-crystals.mjs. Шары по умолчанию уменьшены, чтобы была видна структура.</p>' +
      '<ul>' + Object.keys(ref.sources).map(function (k) { var s = ref.sources[k]; return '<li><b>' + esc(k) + '</b>: ' + esc(s.cite) + ' <a href="' + esc(s.url) + '">ссылка</a></li>'; }).join('') + '</ul>';
    bind();
    show(st.s);
    // T-24: фон и рамка ячейки под выбранную тему
    document.addEventListener('themechange', function () { viewer.setBackgroundColor(isDark() ? '#10141c' : '#ffffff'); drawCell(); viewer.render(); });
  }

  Promise.all([SITE.json('data/reference.json'), SITE.json('data/crystals.json')]).then(function (r) { ref = r[0]; db = r[1]; init(); })
    .catch(function (e) { status('Ошибка: ' + e.message); console.error(e); });
})();
