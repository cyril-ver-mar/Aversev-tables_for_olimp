/* Растворимость: lg S от pH, влияние избытка лиганда, дробное осаждение. Ядро без DOM. Данные — data/reference.json. */
(function (root) {
  'use strict';
  var ref = null;
  function setRef(r) { ref = r; }
  function V(k) { var e = ref.values[k]; if (!e) throw new Error('нет значения ' + k); return e.value; }
  function Kw() { return V('const.Kw'); }
  function bisect(f, a, b) { var fa = f(a), m, fm; for (var i = 0; i < 200; i++) { m = (a + b) / 2; fm = f(m); if ((fm > 0) === (fa > 0)) { a = m; fa = fm; } else b = m; } return (a + b) / 2; }

  // ---------- режим A: соли ----------
  // kind: hydroxide | carbonate | sulfide | phosphate | oxalate | fluoride
  // m, x — стехиометрия M_m X_x; n — заряд катиона; prot — ключи Ka кислоты аниона (по ступеням)
  var SALTS = [
    { id: 'Mg(OH)2', name: 'Mg(OH)₂', kind: 'hydroxide', ksp: 'Ksp.Mg(OH)2', m: 1, x: 2, n: 2 },
    { id: 'Fe(OH)2', name: 'Fe(OH)₂', kind: 'hydroxide', ksp: 'Ksp.Fe(OH)2', m: 1, x: 2, n: 2 },
    { id: 'Fe(OH)3', name: 'Fe(OH)₃', kind: 'hydroxide', ksp: 'Ksp.Fe(OH)3', m: 1, x: 3, n: 3 },
    { id: 'Ni(OH)2', name: 'Ni(OH)₂', kind: 'hydroxide', ksp: 'Ksp.Ni(OH)2', m: 1, x: 2, n: 2 },
    { id: 'Cu(OH)2', name: 'Cu(OH)₂', kind: 'hydroxide', ksp: 'Ksp.Cu(OH)2', m: 1, x: 2, n: 2, hyd: [{ f: 'Kinst.Cu(OH)42-=', q: 4, label: 'Cu(OH)₄²⁻' }] },
    { id: 'Zn(OH)2', name: 'Zn(OH)₂', kind: 'hydroxide', ksp: 'Ksp.Zn(OH)2', m: 1, x: 2, n: 2, hyd: [{ f: 'Kinst.Zn(OH)42-=', q: 4, label: 'Zn(OH)₄²⁻' }] },
    { id: 'Al(OH)3', name: 'Al(OH)₃', kind: 'hydroxide', ksp: 'Ksp.Al(OH)3', m: 1, x: 3, n: 3, hyd: [{ ks: 'sol.Al.Ks4', label: 'Al(OH)₄⁻' }] },
    { id: 'Cr(OH)3', name: 'Cr(OH)₃', kind: 'hydroxide', ksp: 'Ksp.Cr(OH)3', m: 1, x: 3, n: 3, hyd: [{ ks: 'sol.Cr.Ks4', label: 'Cr(OH)₄⁻' }] },
    { id: 'Pb(OH)2', name: 'Pb(OH)₂', kind: 'hydroxide', ksp: 'Ksp.Pb(OH)2', m: 1, x: 2, n: 2, hyd: [{ ks: 'sol.Pb.Ks3', label: 'Pb(OH)₃⁻' }] },
    { id: 'CaCO3', name: 'CaCO₃', kind: 'carbonate', ksp: 'Ksp.CaCO3', m: 1, x: 1, prot: ['Ka.H2CO3', 'Ka.HCO3-'] },
    { id: 'BaCO3', name: 'BaCO₃', kind: 'carbonate', ksp: 'Ksp.BaCO3', m: 1, x: 1, prot: ['Ka.H2CO3', 'Ka.HCO3-'] },
    { id: 'MgCO3', name: 'MgCO₃', kind: 'carbonate', ksp: 'Ksp.MgCO3', m: 1, x: 1, prot: ['Ka.H2CO3', 'Ka.HCO3-'] },
    { id: 'PbCO3', name: 'PbCO₃', kind: 'carbonate', ksp: 'Ksp.PbCO3', m: 1, x: 1, prot: ['Ka.H2CO3', 'Ka.HCO3-'] },
    { id: 'Ag2CO3', name: 'Ag₂CO₃', kind: 'carbonate', ksp: 'Ksp.Ag2CO3', m: 2, x: 1, prot: ['Ka.H2CO3', 'Ka.HCO3-'] },
    { id: 'FeS', name: 'FeS', kind: 'sulfide', ksp: 'Ksp.FeS', m: 1, x: 1, prot: ['Ka.H2S', 'Ka.HS-'] },
    { id: 'MnS', name: 'MnS', kind: 'sulfide', ksp: 'Ksp.MnS', m: 1, x: 1, prot: ['Ka.H2S', 'Ka.HS-'] },
    { id: 'ZnS', name: 'ZnS', kind: 'sulfide', ksp: 'Ksp.ZnS', m: 1, x: 1, prot: ['Ka.H2S', 'Ka.HS-'] },
    { id: 'CdS', name: 'CdS', kind: 'sulfide', ksp: 'Ksp.CdS', m: 1, x: 1, prot: ['Ka.H2S', 'Ka.HS-'] },
    { id: 'PbS', name: 'PbS', kind: 'sulfide', ksp: 'Ksp.PbS', m: 1, x: 1, prot: ['Ka.H2S', 'Ka.HS-'] },
    { id: 'CuS', name: 'CuS', kind: 'sulfide', ksp: 'Ksp.CuS', m: 1, x: 1, prot: ['Ka.H2S', 'Ka.HS-'] },
    { id: 'Ag2S', name: 'Ag₂S', kind: 'sulfide', ksp: 'Ksp.Ag2S', m: 2, x: 1, prot: ['Ka.H2S', 'Ka.HS-'] },
    { id: 'Ca3(PO4)2', name: 'Ca₃(PO₄)₂', kind: 'phosphate', ksp: 'Ksp.Ca3(PO4)2', m: 3, x: 2, prot: ['Ka.H3PO4', 'Ka.H2PO4-', 'Ka.HPO42-'] },
    { id: 'Ag3PO4', name: 'Ag₃PO₄', kind: 'phosphate', ksp: 'Ksp.Ag3PO4', m: 3, x: 1, prot: ['Ka.H3PO4', 'Ka.H2PO4-', 'Ka.HPO42-'] },
    { id: 'CaC2O4', name: 'CaC₂O₄', kind: 'oxalate', ksp: 'Ksp.CaC2O4', m: 1, x: 1, prot: ['Ka.H2C2O4', 'Ka.HC2O4-'] },
    { id: 'BaC2O4', name: 'BaC₂O₄', kind: 'oxalate', ksp: 'Ksp.BaC2O4', m: 1, x: 1, prot: ['Ka.H2C2O4', 'Ka.HC2O4-'] },
    { id: 'CaF2', name: 'CaF₂', kind: 'fluoride', ksp: 'Ksp.CaF2', m: 1, x: 2, prot: ['Ka.HF'] },
    { id: 'BaF2', name: 'BaF₂', kind: 'fluoride', ksp: 'Ksp.BaF2', m: 1, x: 2, prot: ['Ka.HF'] }
  ];
  function salt(id) { for (var i = 0; i < SALTS.length; i++) if (SALTS[i].id === id) return SALTS[i]; return null; }
  function salts() { return SALTS.filter(function (s) { return ref.values[s.ksp]; }); }
  // доля полностью депротонированного аниона
  function alpha(prot, h) {
    var K = prot.map(V), n = K.length, D = Math.pow(h, n), term = 1;
    for (var j = 1; j <= n; j++) { term *= K[j - 1]; D += term * Math.pow(h, n - j); }
    return term / D;
  }
  // S — растворимость в моль формульных единиц на литр; pH задан (буфер). Возвращает {S, parts:[{label, c}]}
  function solubilityPH(id, pH) {
    var s = salt(id), h = Math.pow(10, -pH), oh = Kw() / h, Ksp = V(s.ksp), parts = [], S;
    if (s.kind === 'hydroxide') {
      var free = Ksp / Math.pow(oh, s.x); parts.push({ label: 'Mⁿ⁺ (свободный)', c: free }); S = free;
      (s.hyd || []).forEach(function (hc) {
        var c;
        if (hc.ks) c = V(hc.ks) * oh;              // M(OH)n(тв) + OH⁻ ⇄ комплекс
        else c = free * Math.pow(oh, hc.q) / V(hc.f.slice(0, -1)); // [M(OH)q] = [M][OH]^q / Kнест
        parts.push({ label: hc.label, c: c }); S += c;
      });
      return { S: S, parts: parts, free: free };
    }
    var a = alpha(s.prot, h), m = s.m, x = s.x;
    // Ksp = [M]^m [X]^x = (mS)^m (xS·α)^x
    var lg = (Math.log10(Ksp) - m * Math.log10(m) - x * Math.log10(x) - x * Math.log10(a)) / (m + x);
    S = Math.pow(10, lg);
    parts.push({ label: 'катион (весь растворённый)', c: m * S });
    return { S: S, parts: parts, alpha: a };
  }
  function curveA(id) { var pts = [], min = { pH: 0, S: Infinity }; for (var i = 0; i <= 280; i++) { var pH = 14 * i / 280, S = solubilityPH(id, pH).S; pts.push({ x: pH, y: Math.log10(S) }); if (S < min.S) min = { pH: pH, S: S }; } return { pts: pts, min: min }; }
  // растворимость в чистой воде: pH не задан — решаем совместно; для солей слабых кислот приближение без гидролиза катиона:
  // для гидроксида M(OH)n: S = [M] при [OH] = n·S (без комплексов); для солей — pH из гидролиза аниона приближённо не учитываем, берём pH 7? Нет: решаем баланс.
  function solubilityWater(id) {
    var s = salt(id);
    if (s.kind === 'hydroxide') {
      // та же модель, что и кривая: зарядный баланс n[M] + [H] = [OH] + сумма |z|*[гидроксокомплекс]
      var fh = function (p) {
        var r = solubilityPH(id, p), h = Math.pow(10, -p), q = s.n * r.free + h - Kw() / h;
        r.parts.slice(1).forEach(function (pt) { q -= (pt.label.indexOf('²⁻') >= 0 ? 2 : 1) * pt.c; });
        return q;
      };
      var ph = bisect(fh, -2, 16);
      return { S: solubilityPH(id, ph).S, pH: ph };
    }
    // соль слабой кислоты: заряд/масса; решаем по S: для M_m X_x, анион гидролизуется. Используем условие: S по уравнению с [H] из баланса протонов.
    // Приближение: pH раствора насыщенной соли определяется гидролизом; решаем бисекцией по pH условие электронейтральности совместно.
    var Ksp = V(s.ksp), m = s.m, x = s.x;
    function at(pH) { return solubilityPH(id, pH); }
    // электронейтральность: m·nкат·? упрощаем: для 1:1 и 2:1 считаем [H] из гидролиза X²⁻ (Kb=Kw/Ka2) итеративно
    var pH = 7, S = at(7).S, it;
    for (it = 0; it < 60; it++) {
      var res = at(pH); S = res.S;
      var h = Math.pow(10, -pH), oh = Kw() / h;
      // баланс заряда: суммарный заряд катионов металла + H = анионы + OH; катион металла: заряд z_m
      var zm = anionCharge(s) * x / m; // заряд катиона
      var CT = x * S, K = s.prot.map(V), nn = K.length;
      // средний отрицательный заряд анионных форм
      var D = Math.pow(h, nn), term = 1, neg = 0, j;
      var terms = [D];
      for (j = 1; j <= nn; j++) { term *= K[j - 1]; terms.push(term * Math.pow(h, nn - j)); D += terms[j]; }
      for (j = 0; j <= nn; j++) neg += j * terms[j] / D;
      var q = zm * m * S + h - neg * CT - oh;
      // q>0 — раствор слишком кислый? подберём pH бисекцией отдельно
      break;
    }
    var f = function (p) {
      var r = at(p), Sv = r.S, hh = Math.pow(10, -p), ohh = Kw() / hh, CTv = x * Sv, KK = s.prot.map(V), n2 = KK.length;
      var DD = Math.pow(hh, n2), tm = 1, tms = [DD], jj;
      for (jj = 1; jj <= n2; jj++) { tm *= KK[jj - 1]; tms.push(tm * Math.pow(hh, n2 - jj)); DD += tms[jj]; }
      var ng = 0; for (jj = 0; jj <= n2; jj++) ng += jj * tms[jj] / DD;
      var zcat = anionCharge(s) * x / m;
      return zcat * m * Sv + hh - ng * CTv - ohh;
    };
    var p = bisect(f, 0, 14.5);
    return { S: at(p).S, pH: p };
  }
  function anionCharge(s) { return { carbonate: 2, sulfide: 2, phosphate: 3, oxalate: 2, fluoride: 1 }[s.kind]; }

  // ---------- режим B: избыток лиганда ----------
  // Системы: осадок AgX + лиганд L. ligand: Cl (общий ион = лиганд), NH3, S2O3
  var SYSTEMS_B = [
    { id: 'AgCl-Cl', name: 'AgCl в избытке Cl⁻', salt: 'Ksp.AgCl', lig: 'Cl', complexes: [{ n: 2, k: 'Kinst.AgCl2-=', label: 'AgCl₂⁻' }] },
    { id: 'AgBr-Br', name: 'AgBr в избытке Br⁻', salt: 'Ksp.AgBr', lig: 'Br', complexes: [{ n: 2, k: 'Kinst.AgBr2-=', label: 'AgBr₂⁻' }] },
    { id: 'AgCl-NH3', name: 'AgCl в NH₃', salt: 'Ksp.AgCl', lig: 'NH3', beta: ['Kstab.Ag-NH3.1', 'Kstab.Ag-NH3.2'] },
    { id: 'AgBr-NH3', name: 'AgBr в NH₃', salt: 'Ksp.AgBr', lig: 'NH3', beta: ['Kstab.Ag-NH3.1', 'Kstab.Ag-NH3.2'] },
    { id: 'AgI-NH3', name: 'AgI в NH₃', salt: 'Ksp.AgI', lig: 'NH3', beta: ['Kstab.Ag-NH3.1', 'Kstab.Ag-NH3.2'] },
    { id: 'AgBr-S2O3', name: 'AgBr в S₂O₃²⁻', salt: 'Ksp.AgBr', lig: 'S2O3', complexes: [{ n: 2, k: 'Kinst.Ag(S2O3)23-=', label: 'Ag(S₂O₃)₂³⁻' }] },
    { id: 'AgCl-S2O3', name: 'AgCl в S₂O₃²⁻', salt: 'Ksp.AgCl', lig: 'S2O3', complexes: [{ n: 2, k: 'Kinst.Ag(S2O3)23-=', label: 'Ag(S₂O₃)₂³⁻' }] }
  ];
  function systemsB() { return SYSTEMS_B.filter(function (s) { return ref.values[s.salt] && (s.complexes ? s.complexes.every(function (c) { return ref.values[c.k.slice(0, -1)]; }) : s.beta.every(function (k) { return ref.values[k]; })); }); }
  // C — общая концентрация добавленного лиганда (для галогенида — избыток общего иона), моль/л. Возвращает S (весь растворённый Ag).
  function solubilityLigand(id, C) {
    var sys = SYSTEMS_B.filter(function (s) { return s.id === id; })[0], Ksp = V(sys.salt);
    if (sys.lig === 'Cl' || sys.lig === 'Br') {
      var Ki = V(sys.complexes[0].k.slice(0, -1));
      // свободный [X] = L; S = [Ag] + [AgX2] = Ksp/L + Ksp·L/Ki ; баланс X: L + 2[AgX2] = C + S  (X из растворённого осадка)
      var f = function (lL) { var L = Math.pow(10, lL), ag = Ksp / L, cx = Ksp * L / Ki; return L + 2 * cx - C - (ag + cx); };
      var L = Math.pow(10, bisect(f, -14, 2));
      var ag2 = Ksp / L, cx2 = Ksp * L / Ki;
      return { S: ag2 + cx2, L: L, parts: [{ label: 'Ag⁺', c: ag2 }, { label: sys.complexes[0].label, c: cx2 }] };
    }
    // NH3 или S2O3: S = [Ag+]·(1 + Σ βi [L]^i); [Ag+] = Ksp/[X], [X] = S (анион осадка весь в растворе)
    // => S² = Ksp·(1 + Σ βi [L]^i)
    var betas = [];
    if (sys.beta) { var b = 1; sys.beta.forEach(function (k) { b *= V(k); betas.push(b); }); }
    else betas = [0, V(sys.complexes[0].k.slice(0, -1)) > 0 ? 1 / V(sys.complexes[0].k.slice(0, -1)) : 0];
    // баланс лиганда: C = [L] + Σ i·[AgLi]; [AgLi] = βi [Ag][L]^i, [Ag] = Ksp/S? [X]=S => [Ag]=Ksp/S
    var g = function (lL) {
      var L = Math.pow(10, lL), sum = 1, bnd = 0;
      betas.forEach(function (bb, i) { sum += bb * Math.pow(L, i + 1); });
      var S = Math.sqrt(Ksp * sum), ag = Ksp / S;
      betas.forEach(function (bb, i) { bnd += (i + 1) * bb * ag * Math.pow(L, i + 1); });
      return L + bnd - C;
    };
    if (C <= 0) { var S0 = Math.sqrt(Ksp); return { S: S0, L: 0, parts: [] }; }
    var L2 = Math.pow(10, bisect(g, -16, 2)), sum2 = 1, parts = [];
    betas.forEach(function (bb, i) { sum2 += bb * Math.pow(L2, i + 1); });
    var S2 = Math.sqrt(Ksp * sum2), ag3 = Ksp / S2;
    parts.push({ label: 'Ag⁺', c: ag3 });
    betas.forEach(function (bb, i) { parts.push({ label: 'комплекс с ' + (i + 1) + ' ' + (sys.lig === 'NH3' ? 'NH₃' : 'S₂O₃²⁻'), c: bb * ag3 * Math.pow(L2, i + 1) }); });
    return { S: S2, L: L2, parts: parts };
  }

  // ---------- режим C: дробное осаждение ----------
  // ions: [{name, C, ksp, m, x, type}] реагент R: Ag+ для галогенидов; для гидроксидов — pH; для сульфидов — pH при заданной [H2S]
  function fracHalides(ions, reagent) {
    // начало осаждения: [Ag] = Ksp / [X]; чем меньше [Ag], тем раньше
    var rows = ions.map(function (io) { var K = V(io.ksp); return { name: io.name, C: io.C, Ksp: K, start: K / io.C }; });
    rows.sort(function (a, b) { return a.start - b.start; });
    var crit = V('sol.sep.crit');
    for (var i = 0; i < rows.length - 1; i++) {
      var left = rows[i].Ksp / rows[i + 1].start / rows[i].C * 100;
      rows[i].leftAtNext = left; rows[i].separated = left <= crit;
    }
    return rows;
  }
  function hydroxideStart(kspKey, n, C) { // pH начала осаждения M(OH)n
    var oh = Math.pow(V(kspKey) / C, 1 / n); return 14 + Math.log10(oh);
  }
  function sulfideStart(kspKey, C, h2s, pH) { // проверка: осаждается ли при данном pH; возвращает pH начала
    // [S2-] = [H2S]·Ka1·Ka2 / ([H]² + Ka1[H] + Ka1 Ka2); осадок если [M][S2-] >= Ksp
    var K = V(kspKey), need = K / C;
    var f = function (p) { var h = Math.pow(10, -p), K1 = V('Ka.H2S'), K2 = V('Ka.HS-'); return h2s * K1 * K2 / (h * h + K1 * h + K1 * K2) - need; };
    if (f(14) < 0) return null;
    if (f(0) >= 0) return 0;
    return bisect(f, 0, 14);
  }

  var api = { setRef: setRef, V: V, bisect: bisect, salts: salts, salt: salt, alpha: alpha, solubilityPH: solubilityPH, curveA: curveA, solubilityWater: solubilityWater, systemsB: systemsB, solubilityLigand: solubilityLigand, fracHalides: fracHalides, hydroxideStart: hydroxideStart, sulfideStart: sulfideStart };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.OlSol = api;
})(typeof window !== 'undefined' ? window : this);
var root0 = (typeof module !== 'undefined' && module.exports) ? module.exports : window.OlSol;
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
  var S = root0, chart = null, mode = 'A', tap = null, cur = null;
  function $(id) { return document.getElementById(id); }
  function num(id) { var x = parseFloat(String($(id).value).replace(',', '.')); return isFinite(x) ? x : NaN; }
  function f(x, d) { if (x == null || !isFinite(x)) return '—'; return x.toFixed(d == null ? 2 : d).replace('.', ',').replace('-', '−'); }
  function sci(x) { if (!isFinite(x)) return '—'; if (x === 0) return '0'; var e = Math.floor(Math.log10(Math.abs(x))), m = x / Math.pow(10, e); if (e >= -3 && e < 4) return f(x, x >= 1 ? 3 : 5); return f(m, 2) + '·10' + sup(e); }
  function sup(n) { return String(n).replace(/\d/g, function (c) { return '⁰¹²³⁴⁵⁶⁷⁸⁹'[+c]; }).replace('-', '⁻'); }
  var SUBS = { 'Mg(OH)2': 'Mg(OH)₂' };

  function setMode(m) {
    mode = m; tap = null;
    ['A', 'B', 'C'].forEach(function (k) { $('pan-' + k).hidden = k !== m; });
    [].forEach.call($('modes').children, function (b) { b.classList.toggle('on', b.dataset.m === m); });
    compute();
  }
  function compute() {
    if (mode === 'A') drawA(); else if (mode === 'B') drawB(); else drawC();
  }
  function mkChart(cfg, plugins) { if (chart) chart.destroy(); chart = new Chart($('chart'), Object.assign(cfg, { plugins: plugins || [] })); }

  // ---------- A ----------
  function drawA() {
    var id = $('salt').value, c = S.curveA(id), s = S.salt(id);
    cur = { c: c, id: id };
    var ds = [{ label: 'lg S', data: c.pts, borderColor: '#1f4fa8', borderWidth: 2, pointRadius: 0 }];
    mkChart({ type: 'line', data: { datasets: ds }, options: { responsive: true, maintainAspectRatio: false, animation: false, parsing: false,
      onClick: function (ev, els, ch) { var x = ch.scales.x.getValueForPixel(ev.x); if (x >= 0 && x <= 14) { tap = x; infoA(); markA(); } },
      scales: { x: { type: 'linear', min: 0, max: 14, title: { display: true, text: 'pH' } }, y: { title: { display: true, text: 'lg S (S в моль/л)' } } }, plugins: { legend: { display: false } } } }, [minPlugin]);
    infoA();
  }
  var minPlugin = { id: 'minp', afterDatasetsDraw: function (ch) {
    if (mode !== 'A' || !cur) return;
    var g = ch.ctx, xa = ch.scales.x, ya = ch.scales.y, m = cur.c.min;
    if (m.pH > 0.05 && m.pH < 13.95) { g.save(); g.fillStyle = '#c0392b'; g.beginPath(); g.arc(xa.getPixelForValue(m.pH), ya.getPixelForValue(Math.log10(m.S)), 5, 0, 7); g.fill(); g.font = '11px system-ui,sans-serif'; g.fillText('минимум', xa.getPixelForValue(m.pH) + 7, ya.getPixelForValue(Math.log10(m.S)) - 6); g.restore(); }
    if (tap != null) { var x = xa.getPixelForValue(tap); g.save(); g.strokeStyle = '#1a8a4a'; g.setLineDash([4, 3]); g.beginPath(); g.moveTo(x, ya.top); g.lineTo(x, ya.bottom); g.stroke(); g.restore(); }
  } };
  function markA() { if (chart) chart.update('none'); }
  function infoA() {
    var id = cur.id, s = S.salt(id), m = cur.c.min, h = '';
    var w = S.solubilityWater(id), Sw = typeof w === 'number' ? w : w.S;
    h += '<p><b>' + s.name + '</b>: Ksp = ' + sci(S.V(s.ksp)) + '. Растворимость в чистой воде S = ' + sci(Sw) + ' моль/л' + (typeof w === 'object' ? ' (pH насыщенного раствора ≈ ' + f(w.pH, 2) + ')' : '') + '.</p>';
    if (m.pH > 0.05 && m.pH < 13.95) h += '<p>Минимум растворимости: pH ≈ <b>' + f(m.pH, 2) + '</b>, S = ' + sci(m.S) + ' моль/л.</p>';
    if (s.kind === 'hydroxide' && !(s.hyd && s.hyd.length)) h += '<p class="hint">Гидроксокомплексы не учтены: в памятке для этого металла нет Kнест, поэтому в щелочной области кривая только падает.</p>';
    if (tap != null) {
      var r = S.solubilityPH(id, tap), parts = r.parts.slice().sort(function (a, b) { return b.c - a.c; });
      h += '<div class="tap"><b>pH = ' + f(tap, 2) + '</b>: S = ' + sci(r.S) + ' моль/л, lg S = ' + f(Math.log10(r.S), 2) + '.<br>Преобладает: <b>' + parts[0].label.replace('Mⁿ⁺ (свободный)', 'свободный катион') + '</b>.';
      h += '<ul>' + r.parts.map(function (p) { return '<li>' + p.label.replace('Mⁿ⁺ (свободный)', 'свободный катион') + ': ' + sci(p.c) + ' моль/л (' + f(100 * p.c / (s.kind === 'hydroxide' ? r.S : p.c), 1) + ' %)</li>'; }).join('') + '</ul>';
      h += '<div class="steps">' + formulaA(s, tap, r) + '</div></div>';
    } else h += '<p class="hint">Коснитесь графика — покажем состав раствора и расчёт в этой точке.</p>';
    $('res').innerHTML = h;
  }
  function formulaA(s, pH, r) {
    var K = sci(S.V(s.ksp));
    if (s.kind === 'hydroxide') {
      var t = 'S = [Mⁿ⁺] + Σ[гидроксокомплексы]; [Mⁿ⁺] = Ksp / [OH⁻]' + sup(s.x) + ', [OH⁻] = Kw / [H⁺].';
      (s.hyd || []).forEach(function (hc) { t += hc.ks ? ' [' + hc.label + '] = Ks·[OH⁻], Ks = ' + sci(S.V(hc.ks)) + '.' : ' [' + hc.label + '] = [Mⁿ⁺]·[OH⁻]' + sup(hc.q) + ' / Kнест.'; });
      return t;
    }
    return 'Ksp = [M]' + sup(s.m) + '·[X]' + sup(s.x) + '; [X] = α·(весь растворённый анион), α — доля депротонированного аниона при данном pH (α = ' + sci(r.alpha) + '). S = ' + sci(r.S) + ' моль/л. Чем кислее раствор, тем меньше α и тем больше S.';
  }

  // ---------- B ----------
  function drawB() {
    var id = $('sysB').value, pts = [], i;
    for (i = 0; i <= 120; i++) { var lC = -6 + 7 * i / 120, C = Math.pow(10, lC); pts.push({ x: C, y: S.solubilityLigand(id, C).S }); }
    cur = { id: id, pts: pts };
    mkChart({ type: 'line', data: { datasets: [{ label: 'S', data: pts, borderColor: '#1f4fa8', borderWidth: 2, pointRadius: 0 }] }, options: { responsive: true, maintainAspectRatio: false, animation: false, parsing: false,
      onClick: function (ev, els, ch) { var x = ch.scales.x.getValueForPixel(ev.x); if (x > 0) { tap = x; infoB(); ch.update('none'); } },
      scales: { x: { type: 'logarithmic', ticks: { callback: function (v) { var l = Math.log10(v); return Math.abs(l - Math.round(l)) < 1e-6 ? (Math.abs(l) < 3 && l >= 0 ? String(v) : '10' + String(Math.round(l)).replace(/-/g, '⁻').replace(/[0-9]/g, function (d) { return '⁰¹²³⁴⁵⁶⁷⁸⁹'[+d]; })) : '' } }, title: { display: true, text: 'C лиганда (общая), моль/л' } }, y: { type: 'logarithmic', ticks: { callback: function (v) { var l = Math.log10(v); return Math.abs(l - Math.round(l)) < 1e-6 ? (Math.abs(l) < 3 && l >= 0 ? String(v) : '10' + String(Math.round(l)).replace(/-/g, '⁻').replace(/[0-9]/g, function (d) { return '⁰¹²³⁴⁵⁶⁷⁸⁹'[+d]; })) : '' } }, title: { display: true, text: 'S, моль/л' } } }, plugins: { legend: { display: false } } } }, [tapB]);
    infoB();
  }
  var tapB = { id: 'tapb', afterDatasetsDraw: function (ch) { if (mode !== 'B' || tap == null) return; var g = ch.ctx, x = ch.scales.x.getPixelForValue(tap); g.save(); g.strokeStyle = '#1a8a4a'; g.setLineDash([4, 3]); g.beginPath(); g.moveTo(x, ch.scales.y.top); g.lineTo(x, ch.scales.y.bottom); g.stroke(); g.restore(); } };
  function infoB() {
    var id = cur.id, sys = S.systemsB().filter(function (x) { return x.id === id; })[0];
    var best = cur.pts.reduce(function (a, b) { return b.y < a.y ? b : a; });
    var h = '<p><b>' + sys.name + '</b>: Ksp = ' + sci(S.V(sys.salt)) + '. Минимум растворимости при C ≈ ' + sci(best.x) + ' моль/л: S = ' + sci(best.y) + ' моль/л.</p>';
    if (sys.lig === 'Cl' || sys.lig === 'Br') h += '<p>Сначала избыток общего иона уменьшает S, затем образование комплекса снова увеличивает её.</p>'; else h += '<p>Лиганд связывает Ag⁺ в комплекс, поэтому растворимость растёт. Считаем, что лиганд не протонируется (для NH₃ это верно в щелочной среде).</p>';
    if (id === 'AgI-NH3' || /AgI/.test(id)) h += '<p class="hint">В памятке Ksp(AgI) = 1,5·10⁻⁶ — значение выглядит ошибочным, результаты для AgI условны.</p>';
    if (tap != null) {
      var r = S.solubilityLigand(id, tap);
      h += '<div class="tap"><b>C = ' + sci(tap) + ' моль/л</b>: S = ' + sci(r.S) + ' моль/л, свободный лиганд ' + sci(r.L) + ' моль/л.<ul>' + r.parts.map(function (p) { return '<li>' + p.label + ': ' + sci(p.c) + ' моль/л</li>'; }).join('') + '</ul>';
      h += '<div class="steps">S = Σ всех растворённых форм серебра; [Ag⁺] = Ksp / [анион осадка]; комплексы — через Kнест или ступенчатые K устойчивости; баланс лиганда: C = [L] + Σ i·[комплекс].</div></div>';
    } else h += '<p class="hint">Коснитесь графика — покажем расчёт в этой точке.</p>';
    $('res').innerHTML = h;
  }

  // ---------- C ----------
  var HALS = { Cl: { name: 'Cl⁻', k: 'Ksp.AgCl' }, Br: { name: 'Br⁻', k: 'Ksp.AgBr' }, I: { name: 'I⁻', k: 'Ksp.AgI' } };
  var HYDR = [['Fe(OH)3', 'Fe(OH)₃', 3], ['Al(OH)3', 'Al(OH)₃', 3], ['Cr(OH)3', 'Cr(OH)₃', 3], ['Cu(OH)2', 'Cu(OH)₂', 2], ['Zn(OH)2', 'Zn(OH)₂', 2], ['Ni(OH)2', 'Ni(OH)₂', 2], ['Fe(OH)2', 'Fe(OH)₂', 2], ['Mg(OH)2', 'Mg(OH)₂', 2], ['Mn(OH)2', 'Mn(OH)₂', 2]];
  var SULF = [['CuS', 'Cu²⁺ (CuS)'], ['PbS', 'Pb²⁺ (PbS)'], ['CdS', 'Cd²⁺ (CdS)'], ['ZnS', 'Zn²⁺ (ZnS)'], ['NiS', 'Ni²⁺ (NiS)'], ['CoS', 'Co²⁺ (CoS)'], ['FeS', 'Fe²⁺ (FeS)'], ['MnS', 'Mn²⁺ (MnS)']];
  function drawC() {
    var kind = $('cKind').value, h = '';
    $('cHal').hidden = kind !== 'hal'; $('cHyd').hidden = kind === 'hal';
    if (kind === 'hal') {
      var ions = [];
      ['Cl', 'Br', 'I'].forEach(function (k) { if ($('h' + k).checked) { var c = num('c' + k); if (c > 0) ions.push({ name: HALS[k].name, C: c, ksp: HALS[k].k }); } });
      if (ions.length < 2) { $('res').innerHTML = '<p>Выберите хотя бы два галогенида.</p>'; mkChart({ type: 'bar', data: { labels: [], datasets: [] } }); return; }
      var rows = S.fracHalides(ions);
      mkChart({ type: 'bar', data: { labels: rows.map(function (r) { return r.name; }), datasets: [{ label: '[Ag⁺] начала осаждения, моль/л', data: rows.map(function (r) { return r.start; }), backgroundColor: '#1f4fa8' }] }, options: { responsive: true, maintainAspectRatio: false, animation: false, scales: { y: { type: 'logarithmic', ticks: { callback: function (v) { var l = Math.log10(v); return Math.abs(l - Math.round(l)) < 1e-6 ? (Math.abs(l) < 3 && l >= 0 ? String(v) : '10' + String(Math.round(l)).replace(/-/g, '⁻').replace(/[0-9]/g, function (d) { return '⁰¹²³⁴⁵⁶⁷⁸⁹'[+d]; })) : '' } }, title: { display: true, text: '[Ag⁺] начала осаждения' } } } } });
      h = '<p>Порядок осаждения (раньше — тот, кому нужно меньше Ag⁺): <b>' + rows.map(function (r) { return r.name; }).join(' → ') + '</b>.</p><div class="tw"><table class="dt"><tr><th>Ион</th><th>C, моль/л</th><th>[Ag⁺] начала, моль/л</th><th>Осталось к началу следующего</th></tr>';
      rows.forEach(function (r, i) { h += '<tr><td>' + r.name + '</td><td>' + sci(r.C) + '</td><td>' + sci(r.start) + '</td><td>' + (r.leftAtNext != null ? f(r.leftAtNext, 3) + ' % — ' + (r.separated ? '<b class="ok">отделяется</b>' : '<b class="no">не отделяется</b>') : '—') + '</td></tr>'; });
      h += '</table></div><p class="hint">[Ag⁺] начала = Ksp / C. Доля первого иона, оставшаяся к началу осаждения второго: Ksp₁ / [Ag⁺]₂ / C₁. Критерий разделения: осталось ≤ ' + f(S.V('sol.sep.crit'), 1) + ' % (осаждено ≥ 99,9 %).</p>';
      if (ions.some(function (x) { return x.name === 'I⁻'; })) h += '<p class="hint">В памятке Ksp(AgI) = 1,5·10⁻⁶ — похоже на ошибку, поэтому I⁻ здесь осаждается последним.</p>';
    } else {
      var C = num('cM'), h2s = num('cH2S'), rows2 = [], chk;
      if (kind === 'hyd') HYDR.forEach(function (x) { if ((chk = document.querySelector('.mchk[value="' + x[0] + '"]')) && chk.checked) rows2.push({ name: x[1], pH: S.hydroxideStart('Ksp.' + x[0], x[2], C) }); });
      else SULF.forEach(function (x) { if ((chk = document.querySelector('.mchk[value="' + x[0] + '"]')) && chk.checked && S.V('Ksp.' + x[0]) != null) rows2.push({ name: x[1], pH: S.sulfideStart('Ksp.' + x[0], C, h2s) }); });
      rows2 = rows2.filter(function (r) { return r.pH != null; });
      rows2.sort(function (a, b) { return a.pH - b.pH; });
      mkChart({ type: 'bar', data: { labels: rows2.map(function (r) { return r.name; }), datasets: [{ label: 'pH начала осаждения', data: rows2.map(function (r) { return r.pH; }), backgroundColor: '#1a8a4a' }] }, options: { indexAxis: 'y', responsive: true, maintainAspectRatio: false, animation: false, scales: { x: { min: 0, max: 14, title: { display: true, text: 'pH начала осаждения' } } } } });
      h = '<p>C каждого иона = ' + sci(C) + ' моль/л' + (kind === 'sulf' ? ', [H₂S] = ' + sci(h2s) + ' моль/л' : '') + '. Порядок осаждения при повышении pH: <b>' + rows2.map(function (r) { return r.name; }).join(' → ') + '</b>.</p><div class="tw"><table class="dt"><tr><th>Осадок / ион</th><th>pH начала</th></tr>' + rows2.map(function (r) { return '<tr><td>' + r.name + '</td><td>' + f(r.pH, 2) + '</td></tr>'; }).join('') + '</table></div>';
      h += kind === 'hyd' ? '<p class="hint">[OH⁻] начала = (Ksp / C)^(1/n); pH = 14 + lg[OH⁻]. Гидроксокомплексы на начало осаждения не влияют.</p>' : '<p class="hint">Осадок появляется, когда [S²⁻] = Ksp / C; [S²⁻] растёт с pH: [S²⁻] = [H₂S]·Ka1·Ka2 / ([H⁺]² + Ka1[H⁺] + Ka1·Ka2).</p>';
    }
    $('res').innerHTML = h;
  }

  function init(ref) {
    S.setRef(ref);
    $('salt').innerHTML = S.salts().map(function (s) { return '<option value="' + s.id + '"' + (s.id === 'Al(OH)3' ? ' selected' : '') + '>' + s.name + '</option>'; }).join('');
    $('sysB').innerHTML = S.systemsB().map(function (s) { return '<option value="' + s.id + '">' + s.name + '</option>'; }).join('');
    var mh = HYDR.map(function (x) { return '<label><input type="checkbox" class="mchk" value="' + x[0] + '"' + (['Fe(OH)3', 'Ni(OH)2', 'Mg(OH)2'].indexOf(x[0]) >= 0 ? ' checked' : '') + '> ' + x[1] + '</label>'; }).join('');
    var ms = SULF.filter(function (x) { try { S.V('Ksp.' + x[0]); return true; } catch (e) { return false; } }).map(function (x) { return '<label><input type="checkbox" class="mchk" value="' + x[0] + '"' + (['CuS', 'ZnS', 'MnS', 'FeS'].indexOf(x[0]) >= 0 ? ' checked' : '') + '> ' + x[1] + '</label>'; }).join('');
    $('cHyd').dataset.hyd = mh; $('cHyd').dataset.sulf = ms;
    function updC() { var k = $('cKind').value; $('cHydList').innerHTML = k === 'sulf' ? ms : mh; $('h2sWrap').hidden = k !== 'sulf'; }
    updC();
    $('modes').onclick = function (e) { var b = e.target.closest('button'); if (b) setMode(b.dataset.m); };
    $('cKind').onchange = function () { updC(); compute(); };
    document.querySelectorAll('main input, main select').forEach(function (el) { el.addEventListener('input', function () { tap = null; compute(); }); el.addEventListener('change', function () { tap = null; compute(); }); });
    setMode('A');
    fetch('content/solubility-theory.md' + (window.SITE && SITE.ver ? '?v=' + SITE.ver : '')).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.text(); }).then(function (t) { $('theoryBody').innerHTML = mdToHtml(t); }).catch(function () { $('theoryBody').innerHTML = '<p class="hint">Не удалось загрузить теорию.</p>'; });
  }
  SITE.json('data/reference.json').then(init).catch(function (e) { document.querySelector('main').insertAdjacentHTML('afterbegin', '<p class="warn">Ошибка загрузки данных: ' + e.message + '</p>'); });
  // T-24: перерисовка при смене темы
  if (typeof document !== 'undefined') document.addEventListener('themechange', function () { if (cur) setMode(mode); });
})();
  if (typeof Chart !== 'undefined' && (window.SITE && SITE.isDark ? SITE.isDark() : typeof window !== 'undefined' && window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches)) { Chart.defaults.color = '#c9d2e3'; Chart.defaults.borderColor = 'rgba(201,210,227,0.25)'; }
