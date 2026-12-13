/* Генераторы задач тренажёров: buffer, galvanic, equilibrium, ellingham. Используют модели и данные самих страниц. */
(function (root) {
  'use strict';
  var SUB = '₀₁₂₃₄₅₆₇₈₉', SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
  function sub(s) { return String(s).replace(/\d/g, function (d) { return SUB[+d]; }); }
  function f(x, d) { if (x == null || !isFinite(x)) return '—'; return x.toFixed(d == null ? 2 : d).replace('.', ',').replace('-', '−'); }
  function sg(x, d) { return (x >= 0 ? '+' : '−') + f(Math.abs(x), d); }
  function e3(x) { return String(+x.toPrecision(3)).replace('.', ',').replace('-', '−'); }
  function sci(x) {
    if (!isFinite(x)) return '—'; if (x === 0) return '0';
    var ex = Math.floor(Math.log10(Math.abs(x))), m = x / Math.pow(10, ex);
    if (ex >= -2 && ex <= 3) return f(x, 3);
    return f(m, 2) + '·10' + String(ex).replace('-', '−').replace(/\d/g, function (d) { return SUP[+d]; });
  }
  function lg(x) { return Math.log10(x); }

  // ---------- buffer ----------
  function buffer(B, r) {
    var sys = B.systems(), s = r.pick(sys), id = s.id;
    var Ca = r.pick([0.05, 0.1, 0.1, 0.2]), Cs = r.pick([0.05, 0.1, 0.1, 0.2]);
    var Vol = r.pick([50, 100, 100, 200]), acid = r.random() < 0.5;
    var lim = (acid ? Cs : Ca) * Vol; // ммоль формы, которая расходуется
    var n = Math.max(0.5, +(lim * r.step(0.1, 0.6, 0.05)).toFixed(1));
    var c = n / Vol, add = acid ? c : -c;
    var p0 = B.pH(id, Ca, Cs, 0), p1 = B.pH(id, Ca, Cs, add), pka = B.pKa(id);
    var na = acid ? Ca + c : Ca - c, ns = acid ? Cs - c : Cs + c;
    var A = s.forms[0], S = s.forms[1], word = acid ? 'сильной кислоты' : 'сильной щёлочи';
    var text = '<p>Буфер <b>' + s.name + '</b>: [' + A + '] = ' + f(Ca, 2) + ' моль/л, [' + S + '] = ' + f(Cs, 2) + ' моль/л, объём ' + Vol + ' мл. ' +
      'К нему добавили ' + f(n, 1) + ' ммоль ' + word + ' (объём не меняется). Найдите pH буфера <b>после</b> добавки. pKa = ' + f(pka, 2) + '.</p>';
    var sol = '<ol><li>Исходный буфер: pH ≈ pKa + lg([' + S + ']/[' + A + ']) = ' + f(pka, 2) + ' + lg(' + f(Cs, 2) + '/' + f(Ca, 2) + ') = ' + f(B.hh(id, Ca, Cs), 2) + '; точный pH ' + f(p0, 3) + '.</li>' +
      '<li>Добавка: ' + f(n, 1) + ' ммоль / ' + Vol + ' мл = ' + e3(c) + ' моль/л.</li>' +
      '<li>Реакция: ' + (acid ? S + ' + H⁺ → ' + A : A + ' + OH⁻ → ' + S + ' + H₂O') + '. После добавки [' + A + '] ≈ ' + e3(na) + ', [' + S + '] ≈ ' + e3(ns) + ' моль/л.</li>' +
      '<li>По Гендерсону–Хассельбаху pH ≈ ' + f(pka, 2) + ' + lg(' + e3(ns) + '/' + e3(na) + ') = ' + f(B.hh(id, na, ns), 3) + '.</li>' +
      '<li>Точный pH из зарядового баланса (как на этой странице): <b>' + f(p1, 3) + '</b>.</li></ol>';
    return { kind: 'buffer-add', text: text, fields: [{ label: 'pH после добавки', answer: p1, tol: 0.06, digits: 2 }], solution: sol, data: { id: id, Ca: Ca, Cs: Cs, add: add } };
  }

  // ---------- galvanic ----------
  var METALS = ['Eseries.Zn.2+', 'Eseries.Cu.2+', 'Eseries.Ag.1+', 'Eseries.Fe.2+', 'Eseries.Ni.2+', 'Eseries.Pb.2+', 'Eseries.Sn.2+', 'Eseries.Cd.2+', 'Eseries.Mg.2+', 'Eseries.Al.3+'];
  function galvanic(G, r) {
    var keys = METALS.filter(function (k) { try { G.couple(k); return true; } catch (e) { return false; } });
    var ka = r.pick(keys), kb; do { kb = r.pick(keys); } while (kb === ka);
    var concs = [1, 0.1, 0.1, 0.01, 0.01, 0.5, 2];
    function cond(k) { var sp = G.species(k), a = {}; sp.forEach(function (s) { a[s.id] = r.pick(concs); }); return { key: k, a: a, sp: sp }; }
    var A = cond(ka), B = cond(kb), tC = r.pick([25, 25, 25, 20, 30, 50]), T = tC + 273.15;
    var c = G.cell(A, B, T);
    function desc(X) { return G.couple(X.key).R.filter(function (t) { return t.kind === 's'; }).map(function (t) { return sub(t.f); }).join('') + ' | ' + X.sp.map(function (s) { return s.label + ' (' + f(X.a[s.id], 2) + ' моль/л)'; }).join(', '); }
    var what = r.pick(['emf', 'emf', 'dg', 'lgk']);
    var text = '<p>Гальванический элемент из двух электродов: <b>' + desc(A) + '</b> и <b>' + desc(B) + '</b>, t = ' + tC + ' °C. E°: ' +
      G.couple(ka).R[0].f + ' — ' + f(G.half(ka, { T: T }).E0, 2) + ' В, ' + G.couple(kb).R[0].f + ' — ' + f(G.half(kb, { T: T }).E0, 2) + ' В.</p>';
    var hcat = c.cath, han = c.anod;
    var sol = '<ol><li>Потенциалы электродов по Нернсту: ' + f(hcat.E, 4) + ' В и ' + f(han.E, 4) + ' В.</li>' +
      '<li>Катод — электрод с большим потенциалом; ЭДС = E(катод) − E(анод) = ' + f(hcat.E, 4) + ' − (' + f(han.E, 4) + ') = <b>' + f(c.emf, 3) + ' В</b>.</li>' +
      '<li>Суммарная реакция: ' + c.eq + ', n = ' + c.n + '.</li>' +
      '<li>ΔG = −nFE = −' + c.n + '·96485·' + f(c.emf, 4) + ' / 1000 = <b>' + f(c.dG, 1) + ' кДж/моль</b>.</li>' +
      '<li>lg K = nFE°/(2,303·RT), E° = ' + f(c.emf0, 3) + ' В: <b>lg K = ' + f(c.lgK, 2) + '</b>.</li></ol>';
    var fields;
    if (what === 'emf') { text += '<p>Найдите ЭДС элемента.</p>'; fields = [{ label: 'ЭДС', answer: c.emf, tol: 0.006, unit: 'В', digits: 3 }]; }
    else if (what === 'dg') { text += '<p>Найдите ΔG реакции в элементе при данных концентрациях.</p>'; fields = [{ label: 'ΔG', answer: c.dG, rel: 0.01, abs: 0.6, unit: 'кДж/моль', digits: 1 }]; }
    else { text += '<p>Найдите lg K суммарной реакции (константа равновесия, ' + tC + ' °C).</p>'; fields = [{ label: 'lg K', answer: c.lgK, tol: 0.15, digits: 2 }]; }
    return { kind: 'galvanic-' + what, text: text, fields: fields, solution: sol, data: { A: ka, B: kb } };
  }

  // ---------- equilibrium ----------
  function equilibrium(Q, r) {
    var ps = Q.PRESETS.filter(function (p) { return p.type === 'gas'; });
    var p = r.pick(ps), rx = Q.preset(p.id), T = r.pick([300, 350, 400, 450, 500, 600, 700, 800, 900, 1000]);
    var t = Q.thermo(rx), dG = Q.dG(rx, T), K = Q.K(rx, T), lgK = Q.lnK(rx, T) / Math.LN10;
    var dir = r.random() < 0.5;
    var head = '<p>Реакция <b>' + p.eq + '</b> при T = ' + T + ' K. ΔH° = ' + f(t.dH, 1) + ' кДж/моль, ΔS° = ' + f(t.dS, 1) + ' Дж/(моль·К).</p>';
    var base = '<ol><li>ΔG°(T) = ΔH° − T·ΔS° = ' + f(t.dH, 1) + ' − ' + T + '·(' + f(t.dS / 1000, 4) + ') = ' + f(dG, 2) + ' кДж/моль.</li>' +
      '<li>ln K = −ΔG°/(RT) = ' + f(-dG / (Q.R() * T), 3) + ', lg K = ' + f(lgK, 3) + ', <b>K = ' + sci(K) + '</b>.</li>';
    if (!dir) return { kind: 'eq-K', text: head + '<p>Найдите константу равновесия K (можно записать как 1,2e-3 или 1,2·10⁻³).</p>', fields: [{ label: 'K', answer: K, rel: 0.05, abs: 0, digits: 4, sci: true }], solution: base + '</ol>', data: { id: p.id, T: T } };
    var act = rx.parts.map(function (x, i) { return i; }).filter(function (i) { return rx.parts[i].ph === 'g'; });
    var vals = rx.parts.map(function () { return r.pick([0.1, 0.2, 0.5, 1, 1, 2, 5]); });
    var q = Q.Q(rx, vals), lq = lg(q), dga = Q.dGactual(rx, T, q);
    var ans = Math.abs(lq - lgK) < 0.02 ? 2 : lq < lgK ? 0 : 1;
    var unit = 'бар';
    var given = act.map(function (i) { var x = rx.parts[i]; return 'p(' + x.id.replace(/\(.*\)$/, '').replace(/\d/g, function (d) { return SUB[+d]; }) + ') = ' + f(vals[i], 1) + ' ' + unit; }).join(', ');
    var text = head + '<p>В смеси: ' + given + '. В каком направлении пойдёт реакция?</p>';
    var sol = base + '<li>Q = ' + sci(q) + ', lg Q = ' + f(lq, 3) + ' (твёрдые и жидкие вещества в Q не входят).</li>' +
      '<li>ΔG = ΔG° + RT·ln Q = ' + f(dga, 2) + ' кДж/моль. ' + (ans === 2 ? 'Q ≈ K — равновесие.' : ans === 0 ? 'Q < K — реакция идёт <b>в прямом направлении</b> (→).' : 'Q > K — реакция идёт <b>в обратном направлении</b> (←).') + '</li></ol>';
    return { kind: 'eq-dir', text: text, choices: { label: 'Направление', options: ['в прямом направлении (→ продукты)', 'в обратном направлении (← реагенты)', 'система в равновесии'], answer: ans }, solution: sol, data: { id: p.id, T: T, Q: q, K: K } };
  }

  // ---------- ellingham ----------
  var RED = { 'C/CO': 'углеродом (с образованием CO)', 'H2/H2O': 'водородом', 'CO/CO2': 'угарным газом CO (с образованием CO₂)' };
  var OXN = { 'Ag': 'Ag₂O', 'Cu': 'CuO', 'Fe/FeO': 'FeO', 'Fe/Fe3O4': 'Fe₃O₄', 'Ni': 'NiO', 'Zn': 'ZnO', 'Cr': 'Cr₂O₃', 'Mn': 'MnO', 'Si': 'SiO₂', 'Ti': 'TiO₂', 'Al': 'Al₂O₃', 'Mg': 'MgO', 'Ca': 'CaO', 'Na': 'Na₂O', 'Pb': 'PbO', 'Hg': 'HgO' };
  function ellingham(E, r) {
    var ids = E.lines().map(function (l) { return l.id; }), pairs = [];
    Object.keys(RED).forEach(function (red) {
      ids.forEach(function (ox) {
        if (!OXN[ox]) return;
        E.crossings(red, ox).forEach(function (Tc) {
          if (Tc < 350 || Tc > 2150) return;
          // восстановитель восстанавливает оксид там, где его линия ниже: проверяем выше Tc
          if (E.dG(red, Tc + 5) < E.dG(ox, Tc + 5)) pairs.push({ red: red, ox: ox, T: Tc });
        });
      });
    });
    var pr = r.pick(pairs), red = pr.red, ox = pr.ox;
    var text = '<p>По диаграмме Эллингема: начиная с какой минимальной температуры <b>' + RED[red] + '</b> можно восстановить оксид <b>' + OXN[ox] + '</b>?</p><p class="hint">Ответ в кельвинах, допустимо отклонение ±20 K. Значения ΔG° линий при 600 K: линия «' + E.line(red).label + '» — ' + f(E.dG(red, 600), 0) + ' кДж, линия «' + E.line(ox).label + '» — ' + f(E.dG(ox, 600), 0) + ' кДж (на 1 моль O₂).</p>';
    var d1 = E.dG(red, 600) - E.dG(ox, 600), d2 = E.dG(red, pr.T + 100) - E.dG(ox, pr.T + 100);
    var sol = '<ol><li>Восстановитель отнимает кислород у оксида, если линия его окисления на диаграмме Эллингема лежит <b>ниже</b> линии оксида: ΔG°(восстановитель) < ΔG°(оксид).</li>' +
      '<li>При 600 K разность ΔG°(' + red + ') − ΔG°(' + ox + ') = ' + sg(d1, 0) + ' кДж — линия восстановителя ' + (d1 > 0 ? 'выше' : 'ниже') + '.</li>' +
      '<li>Линии пересекаются при T ≈ <b>' + f(pr.T, 0) + ' K</b>; выше этой температуры разность меняет знак (' + sg(d2, 0) + ' кДж при ' + f(pr.T + 100, 0) + ' K), и восстановление возможно.</li></ol>';
    return { kind: 'ell-Tmin', text: text, fields: [{ label: 'Минимальная температура', answer: pr.T, tol: 20, unit: 'K', digits: 0 }], solution: sol, data: pr, pairs: pairs.length };
  }

  var api = { buffer: buffer, galvanic: galvanic, equilibrium: equilibrium, ellingham: ellingham, sci: sci };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.OlTasks = api;
})(typeof window !== 'undefined' ? window : this);
