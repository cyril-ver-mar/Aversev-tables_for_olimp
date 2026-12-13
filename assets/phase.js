/* Фазовые диаграммы: однокомпонентные P–T и бинарные T–x.
   Все константы — ключи ph.* в data/reference.json. Давления внутри расчётов — в Па. */
(function (root) {
  'use strict';
  var ref = null;
  function v(k) { var e = ref.values['ph.' + k]; if (!e) throw new Error('нет значения ph.' + k); return e.value; }
  var PA = { 'Па': 1, 'кПа': 1e3, 'МПа': 1e6, 'ГПа': 1e9 };
  function vP(k) { var e = ref.values['ph.' + k]; if (!e) throw new Error('нет значения ph.' + k); return e.value * PA[e.unit]; }
  function Rgas() { return ref.values['const.R'].value; }
  var PATM = 101325;

  // ---------- однокомпонентные системы ----------
  function wagner(id, T) { // P насыщенного пара жидкости, Па
    var Tc = v(id + '.Tc'), Pc = vP(id + '.Pc'), th = 1 - T / Tc;
    return Pc * Math.exp(Tc / T * (v(id + '.wag.a1') * th + v(id + '.wag.a2') * Math.pow(th, 1.5) + v(id + '.wag.a3') * Math.pow(th, 3) + (ref.values['ph.' + id + '.wag.a5'] ? v(id + '.wag.a4') * Math.pow(th, 3.5) + v(id + '.wag.a5') * Math.pow(th, 4) + v(id + '.wag.a6') * Math.pow(th, 7.5) : v(id + '.wag.a4') * Math.pow(th, 6))));
  }
  function cc(A, B, T) { return Math.exp(v(A) - v(B) / T); } // ln(P/Па) = A − B/T
  function h2oSub(T) { return Math.exp(v('H2O.sub.c0') + v('H2O.sub.c1') / T + v('H2O.sub.c2') * Math.log(T) + v('H2O.sub.c3') * T); }
  function simon(id, T) { var Tt = v(id + '.Tt'); return vP(id + '.Pt') + vP(id + '.melt.a') * (Math.pow(T / Tt, v(id + '.melt.c')) - 1); }
  function simonT(id, P) { var Tt = v(id + '.Tt'); return Tt * Math.pow((P - vP(id + '.Pt')) / vP(id + '.melt.a') + 1, 1 / v(id + '.melt.c')); }
  function h2oMeltP(T) { var Tt = v('H2O.Tt'), r = T / Tt; return vP('H2O.Pt') * (1 - v('H2O.melt.a') * (1 - Math.pow(r, -3)) + v('H2O.melt.b') * (1 - Math.pow(r, 21.2))); }
  // ---------- уточнённые кривые (T-21) ----------
  function has(k) { return !!ref.values['ph.' + k]; }
  // давление насыщенного пара: p = Pc·exp(Tc/T·Σ nᵢ·θ^tᵢ), вспомогательные уравнения Span–Wagner (CO₂) и Span et al. (N₂)
  function vsat(id, T) {
    var Tc = v(id + '.Tc'), Pc = vP(id + '.Pc'), th = 1 - T / Tc, s = 0;
    for (var i = 1; has(id + '.vsat.n' + i); i++) s += v(id + '.vsat.n' + i) * Math.pow(th, v(id + '.vsat.t' + i));
    return Pc * Math.exp(Tc / T * s);
  }
  // CO₂, сублимация (Span–Wagner, ур. 3.12): ln(P/Pt) = (Tt/T)·[a1·x + a2·x^1,9 + a3·x^2,9], x = 1 − T/Tt
  function co2Sub(T) {
    var Tt = v('CO2.Tt'), x = 1 - T / Tt;
    return vP('CO2.Pt') * Math.exp(Tt / T * (v('CO2.subsw.a1') * x + v('CO2.subsw.a2') * Math.pow(x, 1.9) + v('CO2.subsw.a3') * Math.pow(x, 2.9)));
  }
  // CO₂, плавление (Span–Wagner, ур. 3.10): Pm/Pt = 1 + a1(T/Tt − 1) + a2(T/Tt − 1)²
  function co2MeltP(T) { var Tt = v('CO2.Tt'), x = T / Tt - 1; return vP('CO2.Pt') * (1 + v('CO2.meltsw.a1') * x + v('CO2.meltsw.a2') * x * x); }
  // N₂, плавление (Саймон, Span et al., ур. 7)
  function n2MeltP(T) { var Tt = v('N2.Tt'); return vP('N2.Pt') * (1 + v('N2.meltsw.a') * (Math.pow(T / Tt, v('N2.meltsw.c')) - 1)); }
  // N₂, сублимация (Fray, Schmitt 2009): ln(P/бар) = Σ cᵢ/Tⁱ; ветви β (выше 35 K) и α; отнормировано, чтобы в тройной точке было Pt
  function n2SubRaw(T) {
    var br = T < v('N2.subFS.Tab') ? 'a' : 'b', s = 0;
    for (var i = 0; has('N2.subFS.' + br + i); i++) s += v('N2.subFS.' + br + i) / Math.pow(T, i);
    return 1e5 * Math.exp(s);
  }
  function n2Sub(T) {
    var Tt = v('N2.Tt'), k = vP('N2.Pt') / n2SubRaw(Tt), P = n2SubRaw(T) * k;
    if (T < v('N2.subFS.Tab')) { var Ta = v('N2.subFS.Tab'); P *= n2SubRawB(Ta) / n2SubRawA(Ta); } // непрерывность на границе α–β
    return P;
  }
  function n2SubRawB(T) { var s = 0; for (var i = 0; has('N2.subFS.b' + i); i++) s += v('N2.subFS.b' + i) / Math.pow(T, i); return 1e5 * Math.exp(s); }
  function n2SubRawA(T) { var s = 0; for (var i = 0; has('N2.subFS.a' + i); i++) s += v('N2.subFS.a' + i) / Math.pow(T, i); return 1e5 * Math.exp(s); }
  // I₂: сублимация — Антуан NIST/Stull (отнормирован на Pt в тройной точке); испарение — Антуан Sako и др. (отнормирован на Pt)
  function i2SubRaw(T) { return 1e5 * Math.pow(10, v('I2.subAN.A') - v('I2.subAN.B') / (T + v('I2.subAN.C'))); }
  function i2Sub(T) { return i2SubRaw(T) * vP('I2.Pt') / i2SubRaw(v('I2.Tt')); }
  function i2VapRaw(T) { return v('I2.mmHg') * Math.pow(10, v('I2.vapAN.A') - v('I2.vapAN.B') / (T - 273.15 + v('I2.vapAN.C'))); }
  function i2Vap(T) { return i2VapRaw(T) * vP('I2.Pt') / i2VapRaw(v('I2.Tt')); }
  // H₂O: плавление льда III, V, VI (IAPWS 2011): π = 1 − a(1 − θ^t), θ = T/T0
  function iceMeltP(nm, T) { var th = T / v('H2O.m' + nm + '.T0'); return vP('H2O.m' + nm + '.P0') * (1 - v('H2O.m' + nm + '.a') * (1 - Math.pow(th, v('H2O.m' + nm + '.t')))); }
  function h2oMeltAll(T) { // давление плавления льда (I, III, V, VI) при температуре T; T задаётся вдоль кривой
    return T;
  }
  function h2oMeltPofT(T) {
    if (T >= v('H2O.mVI.T0')) return iceMeltP('VI', T);
    if (T >= v('H2O.mV.T0')) return iceMeltP('V', T);
    if (T >= v('H2O.mIII.T0')) return iceMeltP('III', T);
    return h2oMeltP(T);
  }
  function invMelt(f, P, t0, t1) { return bisect(function (T) { return f(T) - P; }, t0, t1); }

  function bisect(f, a, b) { var fa = f(a), i, m; for (i = 0; i < 80; i++) { m = (a + b) / 2; var fm = f(m); if ((fm > 0) === (fa > 0)) { a = m; fa = fm; } else b = m; } return (a + b) / 2; }

  var SUB = {
    H2O: { name: 'Вода H₂O', kind: 'w', T: [200, 720], P: [1, 1e9], meltNeg: true,
      triple: function () { return [{ T: v('H2O.Tt'), P: vP('H2O.Pt'), label: 'тройная' }]; },
      crit: function () { return { T: v('H2O.Tc'), P: vP('H2O.Pc') }; } },
    CO2: { name: 'Углекислый газ CO₂', kind: 'n', T: [150, 330], P: [1e2, 1e9],
      triple: function () { return [{ T: v('CO2.Tt'), P: vP('CO2.Pt'), label: 'тройная' }]; },
      crit: function () { return { T: v('CO2.Tc'), P: vP('CO2.Pc') }; } },
    N2: { name: 'Азот N₂', kind: 'n', T: [40, 140], P: [1, 1e9],
      triple: function () { return [{ T: v('N2.Tt'), P: vP('N2.Pt'), label: 'тройная' }]; },
      crit: function () { return { T: v('N2.Tc'), P: vP('N2.Pc') }; } },
    I2: { name: 'Иод I₂', kind: 'i', T: [280, 900], P: [1e-1, 1e9],
      triple: function () { return [{ T: v('I2.Tt'), P: vP('I2.Pt'), label: 'тройная' }]; },
      crit: function () { return { T: v('I2.Tc'), P: vP('I2.Pc') }; } }
  };
  // кривые: для обычных веществ (n: CO2, N2) и I2
  function curveSub(id, T) {
    if (id === 'CO2' && has('CO2.subsw.a1')) return co2Sub(T);
    if (id === 'N2' && has('N2.subFS.b0')) return n2Sub(T);
    if (id === 'I2' && has('I2.subAN.A')) return i2Sub(T);
    return id === 'I2' ? cc('I2.sub.A', 'I2.sub.B', T) : cc(id + '.sub.A', id + '.sub.B', T);
  }
  function curveVap(id, T) {
    if ((id === 'CO2' || id === 'N2') && has(id + '.vsat.n1')) return vsat(id, T);
    if (id === 'I2' && has('I2.vapAN.A')) return i2Vap(T);
    return id === 'I2' || id === 'CO2' || id === 'N2' ? cc(id + '.vap.A', id + '.vap.B', T) : wagner(id, T);
  }
  function meltT(id, P) { // температура плавления при давлении P
    if (id === 'H2O') {
      if (P <= vP('H2O.Pt')) return v('H2O.Tt');
      if (!has('H2O.mIII.a')) { if (P >= h2oMeltP(v('H2O.melt.Tmin'))) return v('H2O.melt.Tmin'); return bisect(function (T) { return h2oMeltP(T) - P; }, v('H2O.melt.Tmin') - 5, v('H2O.Tt') + 1); }
      if (P <= vP('H2O.mIII.P0')) return bisect(function (T) { return h2oMeltP(T) - P; }, v('H2O.melt.Tmin') - 5, v('H2O.Tt') + 1);
      if (P <= vP('H2O.mV.P0')) return invMelt(function (T) { return iceMeltP('III', T); }, P, v('H2O.mIII.T0'), v('H2O.mV.T0'));
      if (P <= vP('H2O.mVI.P0')) return invMelt(function (T) { return iceMeltP('V', T); }, P, v('H2O.mV.T0'), v('H2O.mVI.T0'));
      return invMelt(function (T) { return iceMeltP('VI', T); }, P, v('H2O.mVI.T0'), v('H2O.mVI.Tmax') + 5);
    }
    if (id === 'I2') return v('I2.Tt') + v('I2.melt.slope') * (P - vP('I2.Pt')) / 1e6;
    if (id === 'CO2' && has('CO2.meltsw.a1')) return bisect(function (T) { return co2MeltP(T) - P; }, v('CO2.Tt') - 1, v('CO2.Tt') + 400);
    if (id === 'N2' && has('N2.meltsw.a')) return v('N2.Tt') * Math.pow((P / vP('N2.Pt') - 1) / v('N2.meltsw.a') + 1, 1 / v('N2.meltsw.c'));
    return simonT(id, P);
  }
  // фаза в точке (T, P): 'solid' | 'liquid' | 'gas' | 'sc' ; для S: 'alpha','beta'
  function phaseOf(id, T, P) {
    var S = SUB[id], Tt, Pt, c, Tm;
    if (id === 'H2O') {
      Tt = v('H2O.Tt'); Pt = vP('H2O.Pt'); c = SUB.H2O.crit();
      if (T < Tt && P <= Pt) return P < h2oSub(T) ? 'gas' : 'solid';
      if (T >= Tt || P > Pt) {
        Tm = meltT('H2O', P);
        if (T < Tm && P > Pt) return 'solid';
        if (T <= c.T) return P < wagner('H2O', T) ? 'gas' : 'liquid';
        return P >= c.P ? 'sc' : 'gas';
      }
      return 'gas';
    }
    Tt = v(id + '.Tt'); Pt = vP(id + '.Pt'); c = S.crit();
    if (T <= Tt) return P < curveSub(id, T) ? 'gas' : 'solid';
    Tm = P > Pt ? meltT(id, P) : Tt;
    if (P > Pt && T < Tm) return 'solid';
    if (T <= c.T) return P < curveVap(id, T) ? 'gas' : 'liquid';
    return P >= c.P ? 'sc' : 'gas';
  }
  // ---------- сера ----------
  function sT2() { return v('S.T2'); }
  function sulfurSub(T) { return T < sT2() ? cc('S.subA.A', 'S.subA.B', T) : T < v('S.T3') ? cc('S.subB.A', 'S.subB.B', T) : cc('S.vapL.A', 'S.vapL.B', T); }
  function sLine(T0, slope, P0, P) { return T0 + slope * (P - P0) / 1e6; } // T(P) линейно в P (МПа)
  function sAB(P) { return sLine(v('S.T2'), v('S.mAB.slope'), vP('S.P2'), P); }
  function sBL(P) { return sLine(v('S.T3'), v('S.mBL.slope'), vP('S.P3'), P); }
  function sAL(P) { return sLine(v('S.T4'), v('S.mAL.slope'), vP('S.P4'), P); }
  function sulfurPhase(T, P) {
    var P4 = vP('S.P4');
    if (P <= vP('S.P3') && T >= v('S.T3') || P > vP('S.P3') && T >= (P <= P4 ? sBL(P) : sAL(P)) || T >= v('S.T3') && P < sulfurSub(T) && false) { /* см. ниже */ }
    // газ: ниже кривой сублимации/испарения
    if (P < sulfurSub(T) && T < 1200) {
      // кривая пара определена только до T, где давление пара пересекает границы? ниже кривой всегда газ
      return 'gas';
    }
    if (P < vP('S.P3')) return T < sT2() ? 'alpha' : T < v('S.T3') ? 'beta' : 'liquid';
    if (P < P4) { if (T < sAB(P)) return 'alpha'; return T < sBL(P) ? 'beta' : 'liquid'; }
    return T < sAL(P) ? 'alpha' : 'liquid';
  }
  // ---------- углерод ----------
  function cGD(T) { return (v('C.Tgd0') + v('C.Tgd.slope') * (T - 298)) * 1e9; } // P(T) границы графит–алмаз, Па
  function cGDT(P) { return 298 + (P / 1e9 - v('C.Tgd0')) / v('C.Tgd.slope'); }
  function cGL(P) { return v('C.Tgl0') + v('C.Tgl.slope') * P / 1e9; } // плавление графита
  function cDL(P) { return v('C.T3.T') + v('C.Tdl.slope') * (P / 1e9 - v('C.T3.P')); }
  function cPg() { return v('C.Tg.P') * 1e9; }
  function cVapP(T) { return T < v('C.Tg.T') ? cc('C.sub.A', 'C.sub.B', T) : cc('C.vap.A', 'C.vap.B', T); } // давление пара над графитом / жидкостью
  function carbonPhase(T, P) {
    var P3 = v('C.T3.P') * 1e9;
    if (P < cVapP(T)) return 'gas'; // ниже кривой сублимации/испарения
    if (P < P3) { if (P < cPg() || T < cGL(P)) return P > cGD(T) && T < cGDT(P) ? 'diamond' : 'graphite'; return 'liquid'; }
    if (T < cDL(P)) return T < cGDT(P) ? 'diamond' : 'graphite';
    return 'liquid';
  }
  var LABEL = { solid: 'твёрдое', liquid: 'жидкость', gas: 'газ', sc: 'сверхкрит.', alpha: 'α-S', beta: 'β-S', graphite: 'графит', diamond: 'алмаз' };

  // границы для вывода: список линий в виде массива точек [T,P] и подписей
  function lines(id) {
    var out = [], i, T, n = 160, a, b;
    function seg(name, f, t0, t1, eq) { var pts = []; for (i = 0; i <= n; i++) { T = t0 + (t1 - t0) * i / n; pts.push([T, f(T)]); } out.push({ name: name, pts: pts, eq: eq }); }
    function segPT(name, f, p0, p1, eq) { var pts = [], P; for (i = 0; i <= n; i++) { P = Math.exp(Math.log(p0) + (Math.log(p1) - Math.log(p0)) * i / n); pts.push([f(P), P]); } out.push({ name: name, pts: pts, eq: eq }); }
    var S;
    if (id === 'S') {
      seg('α ⇄ пар', function (T) { return cc('S.subA.A', 'S.subA.B', T); }, 330, v('S.T2'), 'ln(P/Па) = ' + f2(v('S.subA.A')) + ' − ' + f2(v('S.subA.B')) + '/T');
      seg('β ⇄ пар', function (T) { return cc('S.subB.A', 'S.subB.B', T); }, v('S.T2'), v('S.T3'), 'ln(P/Па) = ' + f2(v('S.subB.A')) + ' − ' + f2(v('S.subB.B')) + '/T');
      seg('жидкость ⇄ пар', function (T) { return cc('S.vapL.A', 'S.vapL.B', T); }, v('S.T3'), 700, 'ln(P/Па) = ' + f2(v('S.vapL.A')) + ' − ' + f2(v('S.vapL.B')) + '/T');
      segPT('α ⇄ β', sAB, vP('S.P2'), vP('S.P4'), 'T ≈ ' + f2(v('S.T2')) + ' + ' + f2(v('S.mAB.slope')) + '·P (P в МПа)');
      segPT('β ⇄ жидкость', sBL, vP('S.P3'), vP('S.P4'), 'T ≈ ' + f2(v('S.T3')) + ' + ' + f2(v('S.mBL.slope')) + '·P (P в МПа)');
      segPT('α ⇄ жидкость', sAL, vP('S.P4'), 1e9, 'T ≈ ' + f2(v('S.T4')) + ' + ' + f2(v('S.mAL.slope')) + '·(P − ' + f2(v('S.P4')) + ') (P в МПа)');
      return out;
    }
    if (id === 'C') {
      // графит–алмаз: от P при низкой T до тройной точки
      var pts = []; for (i = 0; i <= n; i++) { T = 300 + (v('C.T3.T') - 300) * i / n; pts.push([T, cGD(T)]); } out.push({ name: 'графит ⇄ алмаз', pts: pts, eq: 'P(ГПа) ≈ ' + f2(v('C.Tgd0')) + ' + ' + v('C.Tgd.slope') + '·(T − 298)' });
      seg('графит ⇄ пар (сублимация)', function (T) { return cc('C.sub.A', 'C.sub.B', T); }, 3000, v('C.Tg.T'), 'ln(P/Па) = ' + f2(v('C.sub.A')) + ' − ' + f2(v('C.sub.B')) + '/T');
      seg('жидкость ⇄ пар (испарение)', function (T) { return cc('C.vap.A', 'C.vap.B', T); }, v('C.Tg.T'), 6000, 'ln(P/Па) = ' + f2(v('C.vap.A')) + ' − ' + f2(v('C.vap.B')) + '/T');
      segPT('графит ⇄ жидкость', cGL, cPg(), v('C.T3.P') * 1e9, 'T ≈ ' + f2(v('C.Tgl0')) + ' ' + (v('C.Tgl.slope') < 0 ? '−' : '+') + ' ' + f2(Math.abs(v('C.Tgl.slope'))) + '·P (ГПа)');
      segPT('алмаз ⇄ жидкость', cDL, v('C.T3.P') * 1e9, 3e10, 'T ≈ ' + f2(v('C.T3.T')) + ' + ' + f2(v('C.Tdl.slope')) + '·(P − ' + f2(v('C.T3.P')) + ') (ГПа)');
      return out;
    }
    S = SUB[id];
    var Tt = v(id + '.Tt'), Pt = vP(id + '.Pt'), c = S.crit();
    seg('твёрдое ⇄ газ (сублимация)', id === 'H2O' ? h2oSub : function (T) { return curveSub(id, T); }, S.T[0], Tt, id === 'H2O' ? 'формула Мёрфи–Купа' : id === 'CO2' ? 'уравнение Span–Wagner для сублимации' : id === 'N2' ? 'уравнение Fray–Schmitt (отнормировано на тройную точку)' : id === 'I2' ? 'уравнение Антуана (NIST, Stull; отнормировано на тройную точку)' : 'ln(P/Па) = ' + f2(v(id + '.sub.A')) + ' − ' + f2(v(id + '.sub.B')) + '/T (Клапейрон–Клаузиус)');
    seg('жидкость ⇄ газ (испарение)', id === 'H2O' ? function (T) { return wagner('H2O', T); } : function (T) { return curveVap(id, T); }, Tt, c.T, id === 'CO2' || id === 'N2' ? 'вспомогательное уравнение для давления насыщенного пара (' + (id === 'CO2' ? 'Span–Wagner' : 'Span et al.') + ')' : id === 'I2' ? 'уравнение Антуана (Sako et al.; отнормировано на тройную точку)' : 'уравнение Вагнера');
    if (id === 'H2O' && has('H2O.mIII.a')) {
      seg('лёд I ⇄ жидкость (плавление)', h2oMeltP, bisect(function (T) { return h2oMeltP(T) - vP('H2O.mIII.P0'); }, v('H2O.mIII.T0') - 3, v('H2O.Tt')), Tt, 'уравнение IAPWS (наклон отрицательный)');
      seg('лёд III ⇄ жидкость', function (T) { return iceMeltP('III', T); }, v('H2O.mIII.T0'), v('H2O.mV.T0'), 'уравнение IAPWS для льда III');
      seg('лёд V ⇄ жидкость', function (T) { return iceMeltP('V', T); }, v('H2O.mV.T0'), v('H2O.mVI.T0'), 'уравнение IAPWS для льда V');
      seg('лёд VI ⇄ жидкость', function (T) { return iceMeltP('VI', T); }, v('H2O.mVI.T0'), v('H2O.mVI.Tmax'), 'уравнение IAPWS для льда VI');
    }
    else if (id === 'H2O') seg('твёрдое ⇄ жидкость (плавление)', h2oMeltP, v('H2O.melt.Tmin'), Tt, 'уравнение IAPWS (наклон отрицательный)');
    else if (id === 'I2') segPT('твёрдое ⇄ жидкость (плавление)', function (P) { return meltT('I2', P); }, Pt, S.P[1], 'T ≈ ' + f2(Tt) + ' + ' + v('I2.melt.slope') + '·P (МПа)');
    else if (id === 'CO2' && has('CO2.meltsw.a1')) seg('твёрдое ⇄ жидкость (плавление)', co2MeltP, Tt, bisect(function (T) { return co2MeltP(T) - S.P[1]; }, Tt, Tt + 400), 'уравнение Span–Wagner для кривой плавления');
    else if (id === 'N2' && has('N2.meltsw.a')) seg('твёрдое ⇄ жидкость (плавление)', n2MeltP, Tt, meltT('N2', S.P[1]), 'уравнение Саймона (Span et al.)');
    else segPT('твёрдое ⇄ жидкость (плавление)', function (P) { return simonT(id, P); }, Pt, S.P[1], 'уравнение Саймона–Глатцеля');
    return out;
  }
  function f2(x) { return String(Math.round(x * 1000) / 1000).replace('.', ','); }
  function phase(id, T, P) { return id === 'S' ? sulfurPhase(T, P) : id === 'C' ? carbonPhase(T, P) : phaseOf(id, T, P); }
  function triples(id) {
    if (id === 'S') return [{ T: v('S.T2'), P: vP('S.P2'), label: 'α–β–пар' }, { T: v('S.T3'), P: vP('S.P3'), label: 'β–ж–пар' }, { T: v('S.T4'), P: vP('S.P4'), label: 'α–β–ж' }];
    if (id === 'C') return [{ T: v('C.Tg.T'), P: cPg(), label: 'графит–ж–пар' }, { T: v('C.T3.T'), P: v('C.T3.P') * 1e9, label: 'графит–алмаз–ж' }];
    return SUB[id].triple();
  }
  function critical(id) { return SUB[id] ? SUB[id].crit() : null; }
  function range(id) {
    if (id === 'S') return { T: [320, 700], P: [1e-3, 1e9] };
    if (id === 'C') return { T: [300, 6000], P: [1e5, 3e10] };
    return { T: SUB[id].T, P: SUB[id].P };
  }
  var IDS = ['H2O', 'CO2', 'S', 'C', 'I2', 'N2'];
  function names() { var o = {}; IDS.forEach(function (i) { o[i] = i === 'S' ? 'Сера S' : i === 'C' ? 'Углерод C' : SUB[i].name; }); return o; }

  // ---------- бинарные системы ----------
  var BIN = { PbSn: { name: 'Pb–Sn', A: 'Pb', B: 'Sn' }, BiCd: { name: 'Bi–Cd', A: 'Bi', B: 'Cd' } };
  function bin(id) {
    var b = BIN[id], g = function (k) { return v('bin.' + id + '.' + k); };
    var TA = g('TA'), TB = g('TB'), Te = g('Te'), xe = g('xe'), saA = g('saA'), saB = g('saB');
    // ликвидус: прямые от TA/TB к эвтектике; солидус: прямые от TA/TB к пределу растворимости при Te
    function liqA(x) { return TA + (Te - TA) * x / xe; }            // 0..xe
    function liqB(x) { return Te + (TB - Te) * (x - xe) / (100 - xe); } // xe..100
    function solA(x) { return TA + (Te - TA) * x / saA; }
    function solB(x) { return TB + (Te - TB) * (100 - x) / (100 - saB); }
    function liquidus(x) { return x <= xe ? liqA(x) : liqB(x); }
    // обратные функции
    function invLiqA(T) { return xe * (TA - T) / (TA - Te); }
    function invLiqB(T) { return xe + (100 - xe) * (T - Te) / (TB - Te); }
    function invSolA(T) { return saA * (TA - T) / (TA - Te); }
    function invSolB(T) { return 100 - (100 - saB) * (TB - T) / (TB - Te); }
    return { id: id, name: b.name, A: b.A, B: b.B, TA: TA, TB: TB, Te: Te, xe: xe, saA: saA, saB: saB, liqA: liqA, liqB: liqB, solA: solA, solB: solB, liquidus: liquidus, invLiqA: invLiqA, invLiqB: invLiqB, invSolA: invSolA, invSolB: invSolB,
      Tmin: Math.min(Te, 20) - 60, Tmax: Math.max(TA, TB) + 40 };
  }
  // состояние и правило рычага в точке (x — мас.% B, T — °C)
  function binState(id, x, T) {
    var b = bin(id), r = { phases: [], lever: null, x: x, T: T };
    function two(name1, x1, name2, x2) { // доля фазы 2 по правилу рычага
      var f2 = (x - x1) / (x2 - x1); f2 = Math.max(0, Math.min(1, f2));
      return { a: { name: name1, x: x1, frac: 1 - f2 }, b: { name: name2, x: x2, frac: f2 } };
    }
    var liq = b.liquidus(x), left = x <= b.xe;
    if (T >= liq) { r.phases = ['жидкость (расплав)']; return r; }
    if (T > b.Te) {
      if (left) {
        if (x < b.invSolA(T)) { r.phases = ['твёрдый раствор α (' + b.A + ')']; return r; }
        r.phases = ['α + жидкость']; r.lever = two('α', b.invSolA(T), 'жидкость', b.invLiqA(T)); return r;
      }
      if (x > b.invSolB(T)) { r.phases = ['твёрдый раствор β (' + b.B + ')']; return r; }
      r.phases = ['жидкость + β']; r.lever = two('жидкость', b.invLiqB(T), 'β', b.invSolB(T)); return r;
    }
    // ниже эвтектики
    if (T === b.Te) { /* не достигается */ }
    var sA = b.saA, sB = b.saB; // границы солидуса ниже Te приняты вертикальными
    if (x <= sA) { r.phases = ['твёрдый раствор α (' + b.A + ')']; return r; }
    if (x >= sB) { r.phases = ['твёрдый раствор β (' + b.B + ')']; return r; }
    r.phases = ['α + β (твёрдые)']; r.lever = two('α', sA, 'β', sB); return r;
  }
  var core = { IDS: IDS, names: names, phase: phase, lines: lines, triples: triples, critical: critical, range: range, LABEL: LABEL, wagner: wagner, bin: bin, binState: binState, BIN: BIN, PATM: PATM, setRef: function (x) { ref = x; }, Rgas: Rgas };
  if (typeof module !== 'undefined' && module.exports) { module.exports = core; return; }
  root.OlPhase = core;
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
  function pTxt(P) { // P в Па → удобные единицы
    var a = Math.abs(P), s;
    if (a >= 1e9) s = fnum(P / 1e9, 3) + ' ГПа'; else if (a >= 1e6) s = fnum(P / 1e6, 3) + ' МПа'; else if (a >= 1e3) s = fnum(P / 1e3, 3) + ' кПа'; else if (a >= 1) s = fnum(P, 2) + ' Па'; else s = P.toExponential(2).replace('.', ',') + ' Па';
    return s;
  }
  var COL = { solid: [176, 206, 240], liquid: [160, 222, 176], gas: [250, 226, 170], sc: [214, 190, 236], alpha: [250, 214, 120], beta: [244, 176, 110], graphite: [176, 206, 240], diamond: [200, 190, 236], a: [176, 206, 240] };
  var mode = 'pt', sub = 'H2O', logP = true, mark = null, path = 'none', pathVal = 0, binId = 'PbSn', bmark = null;
  var cv, W = 0, H = 0, dpr = 1, PL = 52, PR = 10, PT = 10, PB = 36, PW, PH, idx = null, lab = [];
  var cur = null; // {rg, lg}
  function setup() { var rg = core.range(sub); cur = { rg: rg, lg: logP }; PW = W - PL - PR; PH = H - PT - PB; }
  function xOf(T) { var r = cur.rg; return PL + (T - r.T[0]) / (r.T[1] - r.T[0]) * PW; }
  function yOf(P) { var r = cur.rg; if (cur.lg) return PT + (Math.log(r.P[1]) - Math.log(P)) / (Math.log(r.P[1]) - Math.log(r.P[0])) * PH; return PT + (r.P[1] - P) / (r.P[1] - r.P[0]) * PH; }
  function TOf(x) { var r = cur.rg; return r.T[0] + (x - PL) / PW * (r.T[1] - r.T[0]); }
  function POf(y) { var r = cur.rg, f = (y - PT) / PH; if (cur.lg) return Math.exp(Math.log(r.P[1]) - f * (Math.log(r.P[1]) - Math.log(r.P[0]))); return r.P[1] - f * (r.P[1] - r.P[0]); }
  function niceStep(span) { var raw = span / 6, p = Math.pow(10, Math.floor(Math.log10(raw))), m = raw / p; return (m < 1.5 ? 1 : m < 3.5 ? 2 : m < 7.5 ? 5 : 10) * p; }
  function draw() {
    setup();
    var c = cv.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.fillStyle = '#fff'; c.fillRect(0, 0, W, H);
    // области попиксельно
    var off = document.createElement('canvas'); off.width = PW; off.height = PH; var oc = off.getContext('2d'), img = oc.createImageData(PW, PH), D = img.data, x, y;
    idx = new Array(PW * PH);
    for (y = 0; y < PH; y++) { var P = POf(PT + y + 0.5); for (x = 0; x < PW; x++) { var T = TOf(PL + x + 0.5); var ph = core.phase(sub, T, P); idx[y * PW + x] = ph; } }
    for (y = 0; y < PH; y++) for (x = 0; x < PW; x++) {
      var p = y * PW + x, ph2 = idx[p], col = COL[ph2] || [230, 230, 230], o = p * 4;
      var edge = (x + 1 < PW && idx[p + 1] !== ph2) || (y + 1 < PH && idx[p + PW] !== ph2);
      if (edge) { D[o] = 40; D[o + 1] = 50; D[o + 2] = 70; } else { D[o] = col[0]; D[o + 1] = col[1]; D[o + 2] = col[2]; }
      D[o + 3] = 255;
    }
    oc.putImageData(img, 0, 0); c.imageSmoothingEnabled = false; c.drawImage(off, PL, PT, PW, PH);
    c.strokeStyle = 'rgba(0,0,0,.6)'; c.lineWidth = 1; c.strokeRect(PL + .5, PT + .5, PW - 1, PH - 1);
    // оси
    var r = cur.rg; c.font = '11px system-ui,sans-serif'; c.fillStyle = '#444'; c.textAlign = 'center'; c.textBaseline = 'top';
    var st = niceStep(r.T[1] - r.T[0]), t0 = Math.ceil(r.T[0] / st) * st;
    for (var T2 = t0; T2 <= r.T[1] + 1e-9; T2 += st) { var xx = xOf(T2); c.fillRect(xx, PT + PH, 1, 4); c.fillText(String(Math.round(T2)), xx, PT + PH + 5); }
    c.fillText('T, K', PL + PW / 2, PT + PH + 20);
    c.textAlign = 'right'; c.textBaseline = 'middle';
    if (cur.lg) {
      for (var e = Math.ceil(Math.log10(r.P[0])); e <= Math.floor(Math.log10(r.P[1])); e++) { var yy = yOf(Math.pow(10, e)); c.fillRect(PL - 4, yy, 4, 1); c.fillText('10' + sup(e), PL - 6, yy); }
    } else {
      var sp = niceStep(r.P[1] - r.P[0]); for (var P2 = 0; P2 <= r.P[1]; P2 += sp) { var y2 = yOf(P2); c.fillRect(PL - 4, y2, 4, 1); c.fillText(axisP(P2), PL - 6, y2); }
    }
    c.save(); c.translate(12, PT + PH / 2); c.rotate(-Math.PI / 2); c.textAlign = 'center'; c.textBaseline = 'top'; c.fillText(cur.lg ? 'P, Па (лог.)' : 'P, ' + pUnit(), 0, 0); c.restore();
    // подписи областей: самая частая фаза в окрестности — подпись у центра тяжести
    var cnt = {}, cand = {};
    for (y = 0; y < PH; y += 2) for (x = 0; x < PW; x += 2) { var k = idx[y * PW + x]; cnt[k] = (cnt[k] || 0) + 1; (cand[k] = cand[k] || []).push([x, y]); }
    // подпись — в точке области, наиболее удалённой от её границ (чтобы надпись помещалась внутри)
    function clear(x0, y0, k) { var lim = 70; for (var rr = 2; rr <= lim; rr += 2) { for (var an = 0; an < 12; an++) { var qx = Math.round(x0 + rr * Math.cos(an * Math.PI / 6)), qy = Math.round(y0 + rr * Math.sin(an * Math.PI / 6)); if (qx < 0 || qy < 0 || qx >= PW || qy >= PH || idx[qy * PW + qx] !== k) return rr; } } return lim + 2; }
    c.save(); c.beginPath(); c.rect(PL, PT, PW, PH); c.clip();
    c.fillStyle = '#1f2a44'; c.textAlign = 'center'; c.textBaseline = 'middle';
    Object.keys(cnt).forEach(function (k) {
      if (cnt[k] < 60) return;
      var txt = core.LABEL[k], bestR = -1, bx = 0, by = 0, fs = cnt[k] > 600 ? 13 : 11;
      c.font = '600 ' + fs + 'px system-ui,sans-serif';
      var half = c.measureText(txt).width / 2 + 3;
      cand[k].forEach(function (q) { if (q[0] < half || q[0] > PW - half) return; var rr = clear(q[0], q[1], k); if (rr > bestR) { bestR = rr; bx = q[0]; by = q[1]; } });
      if (bestR < 0 && txt.length > 8) { txt = 'сверхкрит.'; half = c.measureText(txt).width / 2 + 3; cand[k].forEach(function (q) { if (q[0] < half || q[0] > PW - half) return; var rr = clear(q[0], q[1], k); if (rr > bestR) { bestR = rr; bx = q[0]; by = q[1]; } }); }
      if (k === 'sc' && bestR < 7) { // узкая полоса сверхкритической области — подпись вертикально
        var sc2 = cand[k], top = 1e9, bot = -1e9, sx = 0;
        sc2.forEach(function (q) { if (q[1] < top) top = q[1]; if (q[1] > bot) bot = q[1]; sx += q[0]; });
        var mx = sx / sc2.length, vt = 'сверхкрит. флюид';
        c.font = '600 11px system-ui,sans-serif';
        if (bot - top <= c.measureText(vt).width + 8) vt = 'сверхкрит.';
        if (bot - top <= c.measureText(vt).width + 8) { c.font = '600 9px system-ui,sans-serif'; vt = 'сверхкр.'; }
        if (bot - top > c.measureText(vt).width + 6) { c.save(); c.translate(PL + mx, PT + (top + bot) / 2); c.rotate(-Math.PI / 2); c.fillText(vt, 0, 0); c.restore(); }
        return;
      }
      if (bestR < 0) return; // не помещается — подпись только в легенде
      if (bestR >= 0 && bestR < 7 && txt.length > 3) return; // слишком узкая область — подпись только в легенде
      c.fillText(txt, PL + bx, PT + by);
    });
    c.restore();
    // путь
    if (path !== 'none') {
      c.save(); c.beginPath(); c.rect(PL, PT, PW, PH); c.clip(); c.strokeStyle = '#c0392b'; c.lineWidth = 1.6; c.setLineDash([6, 4]); c.beginPath();
      if (path === 'isobar') { var yp = yOf(pathVal); c.moveTo(PL, yp); c.lineTo(PL + PW, yp); } else { var xp = xOf(pathVal); c.moveTo(xp, PT); c.lineTo(xp, PT + PH); }
      c.stroke(); c.restore();
    }
    // тройные и критическая точки
    c.font = '10px system-ui,sans-serif';
    core.triples(sub).forEach(function (t, ti) { var X = xOf(t.T), Y = yOf(t.P); if (X < PL || X > PL + PW || Y < PT || Y > PT + PH) return; c.fillStyle = '#b71c1c'; c.beginPath(); c.arc(X, Y, 4, 0, 7); c.fill(); c.fillStyle = '#7f0000';
      var lab = t.label === 'тройная' ? 'тройная' : t.label;
      if (sub === 'S') { c.textAlign = ti === 2 ? 'right' : 'left'; c.textBaseline = ti === 2 ? 'bottom' : 'top'; c.fillText(lab, ti === 2 ? X - 6 : X + 6, ti === 2 ? Y - 3 : Y + 5 + (ti === 0 ? 0 : 0)); }
      else if (X > PL + PW - 80) { c.textAlign = 'right'; c.textBaseline = 'bottom'; c.fillText(lab, X - 6, Y - 2); }
      else { c.textAlign = 'left'; c.textBaseline = 'bottom'; c.fillText(lab, X + 6, Y - 2); } });
    var cr = core.critical(sub);
    if (cr) { var X2 = xOf(cr.T), Y2 = yOf(cr.P); if (X2 >= PL && X2 <= PL + PW && Y2 >= PT && Y2 <= PT + PH) { c.fillStyle = '#4a148c'; c.beginPath(); c.arc(X2, Y2, 4, 0, 7); c.fill(); c.textAlign = 'right'; c.textBaseline = 'bottom'; c.fillText('критическая', X2 - 6, Y2 - 2); } }
    if (mark) { var mx = xOf(mark.T), my = yOf(mark.P); c.strokeStyle = '#000'; c.fillStyle = '#fff'; c.lineWidth = 2; c.beginPath(); c.arc(mx, my, 6, 0, 7); c.fill(); c.stroke(); c.fillStyle = '#000'; c.beginPath(); c.arc(mx, my, 1.6, 0, 7); c.fill(); }
  }
  function sup(e) { return String(e).replace('-', '⁻').replace(/\d/g, function (d) { return '⁰¹²³⁴⁵⁶⁷⁸⁹'[+d]; }); }
  function pUnit() { var m = cur.rg.P[1]; return m >= 1e9 ? 'ГПа' : m >= 1e6 ? 'МПа' : 'Па'; }
  function axisP(P) { var u = pUnit(), d = u === 'ГПа' ? 1e9 : u === 'МПа' ? 1e6 : 1; var x = P / d; return String(Math.round(x * 100) / 100).replace('.', ','); }
  function legend() {
    var seen = {}, x, y, out = [];
    for (y = 0; y < PH; y += 2) for (x = 0; x < PW; x += 2) seen[idx[y * PW + x]] = 1;
    Object.keys(seen).forEach(function (k) { var c = COL[k]; out.push('<span class="chip"><i style="background:rgb(' + c.join(',') + ')"></i>' + core.LABEL[k] + '</span>'); });
    $('legend').innerHTML = out.join('');
  }
  function resize() {
    var box = $('plot'); W = Math.max(280, Math.floor(box.clientWidth)); H = Math.max(320, Math.min(640, Math.round(W * 1.05)));
    dpr = Math.min(window.devicePixelRatio || 1, 3); cv.width = W * dpr; cv.height = H * dpr; cv.style.width = W + 'px'; cv.style.height = H + 'px';
  }
  // ближайшая граница: ищем ближайший пиксель другой фазы, затем линию, проходящую рядом
  function nearest(T, P) {
    var x = Math.round(xOf(T) - PL - 0.5), y = Math.round(yOf(P) - PT - 0.5), k = core.phase(sub, T, P), r, dx, dy, bd = 1e18, bx = 0, by = 0, found = false;
    x = Math.max(0, Math.min(PW - 1, x)); y = Math.max(0, Math.min(PH - 1, y));
    for (r = 1; r < Math.max(PW, PH) && !found; r++) for (dy = -r; dy <= r; dy++) for (dx = -r; dx <= r; dx++) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue; var xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= PW || yy >= PH) continue;
      if (idx[yy * PW + xx] !== k) { var d = dx * dx + dy * dy; if (d < bd) { bd = d; bx = xx; by = yy; found = true; } }
    }
    if (!found) return null;
    var Tb = TOf(PL + bx + 0.5), Pb = POf(PT + by + 0.5), ls = core.lines(sub), best = null, bd2 = 1e18;
    ls.forEach(function (L) { L.pts.forEach(function (q) { var a = (xOf(q[0]) - (PL + bx)), b = (yOf(q[1]) - (PT + by)), dd = a * a + b * b; if (dd < bd2) { bd2 = dd; best = L; } }); });
    return { line: best, T: Tb, P: Pb, dist: Math.sqrt(bd) };
  }
  function info(T, P) {
    var ph = core.phase(sub, T, P), o = '<b>T = ' + fnum(T, 1) + ' K (' + fnum(T - 273.15, 1) + ' °C), P = ' + pTxt(P) + '</b><br>Фаза: <b>' + core.LABEL[ph] + '</b>';
    var n = nearest(T, P);
    if (n && n.line) o += '<br>Ближайшая граница: <b>' + n.line.name + '</b><br>' + n.line.eq + '.';
    var cr = core.critical(sub);
    if (cr) o += '<br>Критическая точка: ' + fnum(cr.T, 2) + ' K, ' + pTxt(cr.P) + '.';
    core.triples(sub).forEach(function (t) { o += '<br>Тройная точка (' + t.label + '): ' + fnum(t.T, 2) + ' K, ' + pTxt(t.P) + '.'; });
    if (path !== 'none') o += '<br><br>' + pathInfo();
    $('info').innerHTML = o;
  }
  function pathInfo() {
    var r = cur.rg, res = [], i, n = 600, prev = null, trans = [], val;
    for (i = 0; i <= n; i++) {
      var T, P;
      if (path === 'isobar') { T = r.T[0] + (r.T[1] - r.T[0]) * i / n; P = pathVal; } else { P = cur.lg ? Math.exp(Math.log(r.P[0]) + (Math.log(r.P[1]) - Math.log(r.P[0])) * i / n) : r.P[0] + (r.P[1] - r.P[0]) * i / n; T = pathVal; }
      var ph = core.phase(sub, T, P);
      if (prev && ph !== prev.ph) trans.push({ from: prev.ph, to: ph, T: (T + prev.T) / 2, P: (P + prev.P) / 2 });
      prev = { ph: ph, T: T, P: P };
    }
    var s = (path === 'isobar' ? 'Изобара P = ' + pTxt(pathVal) : 'Изотерма T = ' + fnum(pathVal, 1) + ' K') + ': ';
    if (!trans.length) return s + 'фазовых переходов нет.';
    return s + trans.map(function (t) { return core.LABEL[t.from] + ' → ' + core.LABEL[t.to] + ' при ' + (path === 'isobar' ? fnum(t.T, 1) + ' K' : pTxt(t.P)); }).join('; ') + '.';
  }
  function pathControls() {
    var r = core.range(sub), box = $('pathBox');
    if (path === 'none') { box.hidden = true; return; }
    box.hidden = false;
    var rg = $('pathRange');
    if (path === 'isobar') { rg.min = Math.log10(r.P[0]); rg.max = Math.log10(r.P[1]); rg.step = 0.01; if (!(pathVal >= r.P[0] && pathVal <= r.P[1])) pathVal = Math.sqrt(r.P[0] * r.P[1]); rg.value = Math.log10(pathVal); $('pathLbl').textContent = 'P'; $('pathOut').textContent = pTxt(pathVal); }
    else { rg.min = r.T[0]; rg.max = r.T[1]; rg.step = (r.T[1] - r.T[0]) / 400; if (!(pathVal >= r.T[0] && pathVal <= r.T[1])) pathVal = (r.T[0] + r.T[1]) / 2; rg.value = pathVal; $('pathLbl').textContent = 'T'; $('pathOut').textContent = fnum(pathVal, 1) + ' K'; }
  }
  function redraw() { resize(); draw(); legend(); if (mark) info(mark.T, mark.P); else if (path !== 'none') $('info').innerHTML = pathInfo(); }
  // ---------- бинарная диаграмма ----------
  var bcv, bW, bH, bPL = 46, bPR = 10, bPT = 10, bPB = 36, bPW, bPH, bcur;
  function bResize() { bW = Math.max(280, Math.floor($('bplot').clientWidth)); bH = Math.max(320, Math.min(600, Math.round(bW * 1.0))); bcv.width = bW * dpr; bcv.height = bH * dpr; bcv.style.width = bW + 'px'; bcv.style.height = bH + 'px'; bPW = bW - bPL - bPR; bPH = bH - bPT - bPB; }
  function bx(x) { return bPL + x / 100 * bPW; }
  function bY(T) { return bPT + (bcur.Tmax - T) / (bcur.Tmax - bcur.Tmin) * bPH; }
  function drawBin() {
    bcur = core.bin(binId); bResize();
    var c = bcv.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.fillStyle = '#fff'; c.fillRect(0, 0, bW, bH);
    var b = bcur, x, T;
    // заливка областей по фазам (грубая сетка)
    var step = 2;
    for (var py = 0; py < bPH; py += step) for (var px = 0; px < bPW; px += step) {
      x = (px + step / 2) / bPW * 100; T = b.Tmax - (py + step / 2) / bPH * (b.Tmax - b.Tmin);
      var st = core.binState(binId, x, T), col;
      var nm = st.phases[0];
      col = nm.indexOf('расплав') >= 0 ? [250, 226, 170] : nm.indexOf('α + жидкость') >= 0 || nm.indexOf('жидкость + β') >= 0 ? [206, 226, 200] : nm.indexOf('α + β') >= 0 ? [214, 200, 232] : nm.indexOf('α') >= 0 ? [176, 206, 240] : [160, 222, 176];
      c.fillStyle = 'rgb(' + col.join(',') + ')'; c.fillRect(bPL + px, bPT + py, step, step);
    }
    // линии
    function poly(pts, color, w, dash) { c.strokeStyle = color; c.lineWidth = w; c.setLineDash(dash || []); c.beginPath(); pts.forEach(function (p, i) { if (i) c.lineTo(bx(p[0]), bY(p[1])); else c.moveTo(bx(p[0]), bY(p[1])); }); c.stroke(); c.setLineDash([]); }
    var L1 = [], L2 = [], S1 = [], S2 = [], i, n = 60;
    for (i = 0; i <= n; i++) { x = b.xe * i / n; L1.push([x, b.liqA(x)]); }
    for (i = 0; i <= n; i++) { x = b.xe + (100 - b.xe) * i / n; L2.push([x, b.liqB(x)]); }
    for (i = 0; i <= n; i++) { x = b.saA * i / n; S1.push([x, b.solA(x)]); }
    for (i = 0; i <= n; i++) { x = b.saB + (100 - b.saB) * i / n; S2.push([x, b.solB(x)]); }
    poly(L1, '#1f2a44', 2); poly(L2, '#1f2a44', 2); poly(S1, '#1f2a44', 1.4, [4, 3]); poly(S2, '#1f2a44', 1.4, [4, 3]);
    poly([[b.saA, b.Te], [b.saB, b.Te]], '#b71c1c', 1.6); poly([[b.saA, b.Te], [b.saA, b.Tmin]], '#1f2a44', 1.2, [4, 3]); poly([[b.saB, b.Te], [b.saB, b.Tmin]], '#1f2a44', 1.2, [4, 3]);
    // оси
    c.strokeStyle = 'rgba(0,0,0,.6)'; c.lineWidth = 1; c.strokeRect(bPL + .5, bPT + .5, bPW - 1, bPH - 1);
    c.font = '11px system-ui,sans-serif'; c.fillStyle = '#444'; c.textAlign = 'center'; c.textBaseline = 'top';
    for (x = 0; x <= 100; x += 20) { c.fillRect(bx(x), bPT + bPH, 1, 4); c.fillText(x, bx(x), bPT + bPH + 5); }
    c.fillText('мас. % ' + b.B, bPL + bPW / 2, bPT + bPH + 20);
    c.textAlign = 'right'; c.textBaseline = 'middle';
    var sT = niceStep(b.Tmax - b.Tmin), tt = Math.ceil(b.Tmin / sT) * sT;
    for (; tt <= b.Tmax; tt += sT) { c.fillRect(bPL - 4, bY(tt), 4, 1); c.fillText(String(Math.round(tt)).replace('-', '−'), bPL - 6, bY(tt)); }
    c.save(); c.translate(12, bPT + bPH / 2); c.rotate(-Math.PI / 2); c.textAlign = 'center'; c.textBaseline = 'top'; c.fillText('T, °C', 0, 0); c.restore();
    // подписи
    c.fillStyle = '#1f2a44'; c.font = '600 12px system-ui,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText('расплав', bx(50), bY(b.Tmax - 15));
    c.font = '600 11px system-ui,sans-serif';
    c.fillText('α', bx(b.saA / 2), bY((b.Te + b.Tmin) / 2)); c.fillText('β', bx((b.saB + 100) / 2), bY((b.Te + b.Tmin) / 2));
    c.fillText('α + β', bx(50), bY((b.Te + b.Tmin) / 2));
    c.fillStyle = '#b71c1c'; c.beginPath(); c.arc(bx(b.xe), bY(b.Te), 3.5, 0, 7); c.fill();
    // рычаг
    if (bmark) {
      var s = core.binState(binId, bmark.x, bmark.T);
      if (s.lever) { c.strokeStyle = '#c0392b'; c.lineWidth = 1.5; c.setLineDash([5, 3]); c.beginPath(); c.moveTo(bx(s.lever.a.x), bY(bmark.T)); c.lineTo(bx(s.lever.b.x), bY(bmark.T)); c.stroke(); c.setLineDash([]); [s.lever.a, s.lever.b].forEach(function (q) { c.fillStyle = '#c0392b'; c.beginPath(); c.arc(bx(q.x), bY(bmark.T), 3.5, 0, 7); c.fill(); }); }
      c.strokeStyle = '#000'; c.fillStyle = '#fff'; c.lineWidth = 2; c.beginPath(); c.arc(bx(bmark.x), bY(bmark.T), 6, 0, 7); c.fill(); c.stroke();
    }
  }
  function bInfo(x, T) {
    var b = core.bin(binId), s = core.binState(binId, x, T);
    var o = '<b>' + fnum(x, 1) + ' мас.% ' + b.B + ', T = ' + fnum(T, 1) + ' °C</b><br>Фазы: <b>' + s.phases.join(', ') + '</b>';
    if (s.lever) {
      var L = s.lever;
      o += '<br>Правило рычага: доля ' + L.a.name + ' = ' + fnum(L.a.frac * 100, 1) + ' %, доля ' + L.b.name + ' = ' + fnum(L.b.frac * 100, 1) + ' %';
      o += '<br>' + L.a.name + ': ' + fnum(L.a.x, 1) + ' % ' + b.B + '; ' + L.b.name + ': ' + fnum(L.b.x, 1) + ' % ' + b.B + '.';
      o += '<br>m(' + L.a.name + ')·(' + fnum(x, 1) + ' − ' + fnum(L.a.x, 1) + ') = m(' + L.b.name + ')·(' + fnum(L.b.x, 1) + ' − ' + fnum(x, 1) + ')';
    }
    o += '<br>Эвтектика: ' + fnum(b.Te, 0) + ' °C, ' + fnum(b.xe, 1) + ' % ' + b.B + '.';
    $('binfo').innerHTML = o;
  }
  function setMode(m) {
    mode = m; $('ptPane').hidden = m !== 'pt'; $('binPane').hidden = m !== 'bin'; $('modePt').classList.toggle('on', m === 'pt'); $('modeBin').classList.toggle('on', m === 'bin');
    if (m === 'pt') redraw(); else { drawBin(); if (bmark) bInfo(bmark.x, bmark.T); }
  }
  function setSub(s) { sub = s; mark = null; pathVal = 0; $('sub').value = s; $('logP').disabled = false; pathControls(); $('info').textContent = 'Нажмите на диаграмму, чтобы узнать фазу и ближайшую границу.'; redraw(); }
  function init() {
    cv = $('cv'); bcv = $('bcv'); dpr = Math.min(window.devicePixelRatio || 1, 3);
    $('sub').innerHTML = core.IDS.map(function (i) { return '<option value="' + i + '">' + core.names()[i] + '</option>'; }).join('');
    $('sub').onchange = function () { setSub(this.value); };
    $('logP').onchange = function () { logP = this.checked; redraw(); };
    $('path').onchange = function () { path = this.value; pathVal = 0; pathControls(); redraw(); };
    $('pathRange').oninput = function () { pathVal = path === 'isobar' ? Math.pow(10, parseFloat(this.value)) : parseFloat(this.value); $('pathOut').textContent = path === 'isobar' ? pTxt(pathVal) : fnum(pathVal, 1) + ' K'; draw(); if (mark) info(mark.T, mark.P); else $('info').innerHTML = pathInfo(); };
    function ptAt(ev) { var r = cv.getBoundingClientRect(), x = ev.clientX - r.left, y = ev.clientY - r.top; if (x < PL || x > PL + PW || y < PT || y > PT + PH) return; mark = { T: TOf(x), P: POf(y) }; draw(); info(mark.T, mark.P); }
    var down = false;
    cv.addEventListener('pointerdown', function (e) { down = true; ptAt(e); });
    cv.addEventListener('pointermove', function (e) { if (down) ptAt(e); });
    window.addEventListener('pointerup', function () { down = false; });
    $('binSel').innerHTML = Object.keys(core.BIN).map(function (k) { return '<option value="' + k + '">' + core.BIN[k].name + '</option>'; }).join('');
    $('binSel').onchange = function () { binId = this.value; bmark = null; $('binfo').textContent = 'Нажмите на диаграмму — покажем фазы и правило рычага.'; drawBin(); };
    bcv.addEventListener('pointerdown', function (e) { var r = bcv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; if (x < bPL || x > bPL + bPW || y < bPT || y > bPT + bPH) return; bmark = { x: (x - bPL) / bPW * 100, T: bcur.Tmax - (y - bPT) / bPH * (bcur.Tmax - bcur.Tmin) }; drawBin(); bInfo(bmark.x, bmark.T); });
    $('modePt').onclick = function () { setMode('pt'); }; $('modeBin').onclick = function () { setMode('bin'); };
    var tm; window.addEventListener('resize', function () { clearTimeout(tm); tm = setTimeout(function () { if (mode === 'pt') redraw(); else drawBin(); }, 150); });
    setSub('H2O');
    fetch('content/phase-theory.md' + (SITE.ver ? '?v=' + SITE.ver : '')).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.text(); }).then(function (t) { $('theoryBody').innerHTML = mdToHtml(t); }).catch(function (e) { $('theoryBody').innerHTML = '<p class="hint">Не удалось загрузить теорию: ' + html(e.message) + '</p>'; });
  }
  SITE.json('data/reference.json').then(function (r) { ref = r; init(); }).catch(function (e) { document.querySelector('main').insertAdjacentHTML('afterbegin', '<p class="warn">Ошибка загрузки справочника: ' + html(e.message) + '</p>'); console.error(e); });
})(typeof window !== 'undefined' ? window : globalThis);
