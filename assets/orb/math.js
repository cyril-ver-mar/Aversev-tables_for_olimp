/* Математика для просмотрщика орбиталей (чистые функции, без DOM и three.js; работает в браузере и в Node).
   Единицы: расстояния в боровских радиусах a0, энергии в единицах, указанных в data/reference.json. */
(function (root) {
  'use strict';
  var PI = Math.PI;

  // ---------- водородоподобные функции ----------
  function fact(n) { var f = 1; for (var i = 2; i <= n; i++) f *= i; return f; }
  function laguerre(k, a, x) { // обобщённый полином Лагерра L_k^a(x)
    if (k === 0) return 1; var l0 = 1, l1 = 1 + a - x;
    for (var i = 2; i <= k; i++) { var l2 = ((2 * i - 1 + a - x) * l1 - (i - 1 + a) * l0) / i; l0 = l1; l1 = l2; }
    return l1;
  }
  // радиальная функция R_nl(r), Z = 1 (атом водорода), r в a0; ∫ R² r² dr = 1
  function radial(n, l, r) {
    var rho = 2 * r / n, N = Math.sqrt(Math.pow(2 / n, 3) * fact(n - l - 1) / (2 * n * fact(n + l)));
    return N * Math.exp(-rho / 2) * Math.pow(rho, l) * laguerre(n - l - 1, 2 * l + 1, rho);
  }
  // радиальный профиль: массив r, P(r) = r² R²; узлы; r(90 %) и r_max(99,5 %)
  function radialInfo(n, l) {
    var rm = 3 * n * n + 12, N = 6000, h = rm / N, r = [], P = [], cum = 0, cdf = [], nodes = [], prev = 0, i;
    for (i = 0; i <= N; i++) { var x = i * h, R = radial(n, l, x); r.push(x); P.push(x * x * R * R); cum += P[i] * h; cdf.push(cum); if (i > 1 && prev * R < 0) nodes.push(x - h * R / (R - prev)); prev = R; }
    var tot = cum, r90 = 0, r995 = 0;
    for (i = 0; i <= N; i++) { if (!r90 && cdf[i] >= 0.9 * tot) r90 = r[i]; if (!r995 && cdf[i] >= 0.995 * tot) { r995 = r[i]; break; } }
    return { r: r, P: P, nodes: nodes, r90: r90, rMax: r995, mean: 0.5 * (3 * n * n - l * (l + 1)), norm: tot };
  }

  // ---------- вещественные сферические гармоники ----------
  var NAMES = {
    0: ['s'], 1: ['z', 'x', 'y'],
    2: ['z²', 'xz', 'yz', 'x²−y²', 'xy'],
    3: ['z³', 'xz²', 'yz²', 'z(x²−y²)', 'xyz', 'x(x²−3y²)', 'y(3x²−y²)'],
    4: ['z⁴', 'xz³', 'yz³', 'z²(x²−y²)', 'xyz²', 'zx(x²−3y²)', 'zy(3x²−y²)', 'x⁴−6x²y²+y⁴', 'xy(x²−y²)']
  };
  function legendre(l, m, x) {
    var pmm = 1, s = Math.sqrt(Math.max(0, 1 - x * x));
    for (var i = 1; i <= m; i++) pmm *= (2 * i - 1) * s;
    if (l === m) return pmm; var p1 = x * (2 * m + 1) * pmm; if (l === m + 1) return p1;
    var p0 = pmm, p2 = 0; for (var ll = m + 2; ll <= l; ll++) { p2 = ((2 * ll - 1) * x * p1 - (ll + m - 1) * p0) / (ll - m); p0 = p1; p1 = p2; }
    return p2;
  }
  // компонента k = 0..2l: 0 → m=0; 2j-1 → cos(jφ); 2j → sin(jφ)
  function compInfo(k) { return k === 0 ? { m: 0, t: 0 } : { m: Math.ceil(k / 2), t: (k % 2 === 1) ? 1 : 2 }; }
  function Ylm(l, k, ct, phi) {
    var c = compInfo(k), m = c.m, N = Math.sqrt((2 * l + 1) / (4 * PI) * fact(l - m) / fact(l + m));
    if (m === 0) return N * legendre(l, 0, ct);
    return Math.SQRT2 * N * legendre(l, m, ct) * (c.t === 1 ? Math.cos(m * phi) : Math.sin(m * phi));
  }
  // угловые функции для гибридов и d-орбиталей (единичный вектор u = (x,y,z))
  var K4 = 1 / Math.sqrt(4 * PI), KP = Math.sqrt(3 / (4 * PI)), KD = Math.sqrt(5 / (16 * PI)), KD2 = Math.sqrt(15 / (16 * PI)), KD3 = Math.sqrt(15 / (4 * PI));
  var ang = {
    s: function () { return K4; },
    px: function (x) { return KP * x; }, py: function (x, y) { return KP * y; }, pz: function (x, y, z) { return KP * z; },
    dz2: function (x, y, z) { return KD * (3 * z * z - 1); },
    dx2y2: function (x, y) { return KD2 * (x * x - y * y); },
    dxy: function (x, y) { return KD3 * x * y; }, dxz: function (x, y, z) { return KD3 * x * z; }, dyz: function (x, y, z) { return KD3 * y * z; }
  };

  // ---------- изоповерхности (маршевые тетраэдры на структурной решётке) ----------
  var TETS = [[0, 5, 1, 6], [0, 1, 2, 6], [0, 2, 3, 6], [0, 3, 7, 6], [0, 7, 4, 6], [0, 4, 5, 6]];
  function marchLattice(ni, nj, nk, pos, val, level) {
    var out = [], idx = [], map = new Map(), nv = ni * nj * nk, si = nj * nk, sj = nk;
    function vert(a, b) {
      var lo = a < b ? a : b, hi = a < b ? b : a, key = lo * nv + hi, id = map.get(key);
      if (id !== undefined) return id;
      var va = val[lo], vb = val[hi], t = (level - va) / (vb - va);
      id = out.length / 3; out.push(pos[3 * lo] + t * (pos[3 * hi] - pos[3 * lo]), pos[3 * lo + 1] + t * (pos[3 * hi + 1] - pos[3 * lo + 1]), pos[3 * lo + 2] + t * (pos[3 * hi + 2] - pos[3 * lo + 2]));
      map.set(key, id); return id;
    }
    function tri(a, b, c, I) { // ориентируем нормаль от «внутренней» части (val > level)
      var ax = out[3 * a], ay = out[3 * a + 1], az = out[3 * a + 2];
      var ux = out[3 * b] - ax, uy = out[3 * b + 1] - ay, uz = out[3 * b + 2] - az, vx = out[3 * c] - ax, vy = out[3 * c + 1] - ay, vz = out[3 * c + 2] - az;
      var nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, cx = 0, cy = 0, cz = 0;
      for (var q = 0; q < I.length; q++) { cx += pos[3 * I[q]]; cy += pos[3 * I[q] + 1]; cz += pos[3 * I[q] + 2]; }
      cx = cx / I.length - ax; cy = cy / I.length - ay; cz = cz / I.length - az;
      if (nx * cx + ny * cy + nz * cz > 0) idx.push(a, c, b); else idx.push(a, b, c);
    }
    var c = new Array(8), i, j, k, t, q, mn, mx;
    for (i = 0; i < ni - 1; i++) for (j = 0; j < nj - 1; j++) for (k = 0; k < nk - 1; k++) {
      var b0 = i * si + j * sj + k;
      c[0] = b0; c[1] = b0 + si; c[2] = b0 + si + sj; c[3] = b0 + sj; c[4] = b0 + 1; c[5] = b0 + si + 1; c[6] = b0 + si + sj + 1; c[7] = b0 + sj + 1;
      mn = Infinity; mx = -Infinity;
      for (q = 0; q < 8; q++) { var v = val[c[q]]; if (v < mn) mn = v; if (v > mx) mx = v; }
      if (mx <= level || mn > level) continue;
      for (t = 0; t < 6; t++) {
        var T = TETS[t], a = c[T[0]], b = c[T[1]], d = c[T[2]], e = c[T[3]], vs = [a, b, d, e], In = [], Ou = [];
        for (q = 0; q < 4; q++) (val[vs[q]] > level ? In : Ou).push(vs[q]);
        if (In.length === 0 || In.length === 4) continue;
        if (In.length === 1) tri(vert(In[0], Ou[0]), vert(In[0], Ou[1]), vert(In[0], Ou[2]), In);
        else if (In.length === 3) tri(vert(Ou[0], In[0]), vert(Ou[0], In[1]), vert(Ou[0], In[2]), In);
        else { var p0 = vert(In[0], Ou[0]), p1 = vert(In[0], Ou[1]), p2 = vert(In[1], Ou[1]), p3 = vert(In[1], Ou[0]); tri(p0, p1, p2, In); tri(p0, p2, p3, In); }
      }
    }
    return { positions: new Float32Array(out), indices: new Uint32Array(idx) };
  }

  // ---------- атомные орбитали n,l,k на сферической решётке ----------
  function atomicOrbital(n, l, k, opt) {
    opt = opt || {}; var Nr = opt.Nr || 56, Nt = opt.Nt || 37, Np = opt.Np || 73, info = radialInfo(n, l), Rmax = (opt.Rmax || info.rMax * 1.12);
    var ni = Nr, nj = Nt, nk = Np, nv = ni * nj * nk, pos = new Float32Array(3 * nv), val = new Float32Array(nv), i, j, p, rr = [], R = [], th = [], ph = [];
    for (i = 0; i < Nr; i++) { var u = i / (Nr - 1); rr.push(Rmax * u * u); R.push(radial(n, l, rr[i])); }
    var Th = [], Ph = [], ct, st;
    for (j = 0; j < Nt; j++) { th.push(PI * j / (Nt - 1)); }
    for (p = 0; p < Np; p++) ph.push(2 * PI * p / (Np - 1));
    var c = compInfo(k), m = c.m, Nn = Math.sqrt((2 * l + 1) / (4 * PI) * fact(l - m) / fact(l + m)) * (m ? Math.SQRT2 : 1);
    for (j = 0; j < Nt; j++) Th.push(Nn * legendre(l, m, Math.cos(th[j])));
    for (p = 0; p < Np; p++) Ph.push(m === 0 ? 1 : (c.t === 1 ? Math.cos(m * ph[p]) : Math.sin(m * ph[p])));
    var wsum = 0, hist = new Float64Array(600), maxlog = -2, minlog = -18, tot = 0, dth = PI / (Nt - 1), dph = 2 * PI / (Np - 1);
    var idx = 0;
    for (i = 0; i < Nr; i++) {
      var dr = i === 0 ? rr[1] - rr[0] : i === Nr - 1 ? rr[i] - rr[i - 1] : (rr[i + 1] - rr[i - 1]) / 2;
      for (j = 0; j < Nt; j++) {
        ct = Math.cos(th[j]); st = Math.sin(th[j]); var w = rr[i] * rr[i] * st * dr * dth * dph;
        for (p = 0; p < Np; p++, idx++) {
          var v = R[i] * Th[j] * Ph[p]; val[idx] = v;
          pos[3 * idx] = rr[i] * st * Math.cos(ph[p]); pos[3 * idx + 1] = rr[i] * st * Math.sin(ph[p]); pos[3 * idx + 2] = rr[i] * ct;
          var pr = v * v; if (pr > 0) { var b = Math.floor((Math.log10(pr) - minlog) / (maxlog - minlog) * 599); if (b < 0) b = 0; if (b > 599) b = 599; hist[b] += pr * w; } tot += pr * w;
        }
      }
    }
    // порог: поверхность охватывает 90 % вероятности
    var acc = 0, bi = 0; for (bi = 599; bi >= 0; bi--) { acc += hist[bi]; if (acc >= 0.9 * tot) break; }
    var level = Math.sqrt(Math.pow(10, minlog + (Math.max(bi, 0) + 0.5) / 599 * (maxlog - minlog)));
    var neg = new Float32Array(nv); for (i = 0; i < nv; i++) neg[i] = -val[i];
    return { info: info, level: level, Rmax: Rmax, pos: marchLattice(ni, nj, nk, pos, val, level), neg: marchLattice(ni, nj, nk, pos, neg, level) };
  }

  // ---------- полярные поверхности r = |f(θ,φ)| ----------
  function polarSurface(fn, nth, nph, scale) {
    nth = nth || 56; nph = nph || 96; var P = [], C = [], I = [], i, j;
    for (i = 0; i <= nth; i++) {
      var th = PI * i / nth, ct = Math.cos(th), st = Math.sin(th);
      for (j = 0; j <= nph; j++) {
        var ph = 2 * PI * j / nph, x = st * Math.cos(ph), y = st * Math.sin(ph), f = fn(x, y, ct), r = Math.abs(f) * scale;
        P.push(x * r, y * r, ct * r); C.push(f >= 0 ? 1 : 0);
      }
    }
    for (i = 0; i < nth; i++) for (j = 0; j < nph; j++) { var a = i * (nph + 1) + j, b = a + 1, c = a + nph + 1, d = c + 1; I.push(a, c, b, b, c, d); }
    return { positions: new Float32Array(P), sign: new Float32Array(C), indices: new Uint32Array(I) };
  }

  // ---------- АО типа Слейтера для МО ----------
  function sto(n, zeta) { var e = 2 * zeta / n; return Math.sqrt(Math.pow(e, 2 * n + 1) / fact(2 * n)); }
  // АО: type 's'|'px'|'py'|'pz', главное квантовое число n, центр (cx,cy,cz). Возвращает функцию (x,y,z)
  function makeAO(type, n, zeta, c) {
    var N = sto(n, zeta), ex = zeta / n, K = type === 's' ? K4 : KP;
    return function (x, y, z) {
      x -= c[0]; y -= c[1]; z -= c[2]; var r = Math.sqrt(x * x + y * y + z * z); if (r < 1e-9) return type === 's' ? N * K * (n === 1 ? 1 : 0) : 0;
      var R = N * Math.pow(r, n - 1) * Math.exp(-ex * r);
      if (type === 's') return R * K;
      return R * K * (type === 'px' ? x : type === 'py' ? y : z) / r;
    };
  }
  // поле МО на декартовой решётке: terms = [{ao, c}]
  function cartLattice(box, nmax, fn) { // box: [[x0,x1],[y0,y1],[z0,z1]]
    var ext = [box[0][1] - box[0][0], box[1][1] - box[1][0], box[2][1] - box[2][0]], h = Math.max(ext[0], ext[1], ext[2]) / (nmax - 1);
    var dims = ext.map(function (e) { return Math.max(3, Math.round(e / h) + 1); }), ni = dims[0], nj = dims[1], nk = dims[2], pos = new Float32Array(3 * ni * nj * nk), val = new Float32Array(ni * nj * nk), id = 0, mx = 0, i, j, k;
    for (i = 0; i < ni; i++) for (j = 0; j < nj; j++) for (k = 0; k < nk; k++, id++) {
      var x = box[0][0] + ext[0] * i / (ni - 1), y = box[1][0] + ext[1] * j / (nj - 1), z = box[2][0] + ext[2] * k / (nk - 1);
      pos[3 * id] = x; pos[3 * id + 1] = y; pos[3 * id + 2] = z; var v = fn(x, y, z); val[id] = v; if (Math.abs(v) > mx) mx = Math.abs(v);
    }
    return { ni: ni, nj: nj, nk: nk, pos: pos, val: val, max: mx };
  }
  function isoBoth(lat, frac) {
    var level = lat.max * frac, neg = new Float32Array(lat.val.length), i; for (i = 0; i < neg.length; i++) neg[i] = -lat.val[i];
    return { level: level, pos: marchLattice(lat.ni, lat.nj, lat.nk, lat.pos, lat.val, level), neg: marchLattice(lat.ni, lat.nj, lat.nk, lat.pos, neg, level) };
  }

  // ---------- гибридные орбитали: изоповерхность ψ = Σ c·R_nl(r)·Y(θ,φ) ----------
  // Водородоподобные радиальные функции (ρ = Zr/a0), с нормировкой: для sp, sp², sp³ — 2s и 2p; для sp³d и sp³d² — 3s, 3p и 3d (одна оболочка n = 3).
  // Большая доля (ψ > 0) и малая противоположная (ψ < 0) строятся на ОДНОМ абсолютном уровне frac·ψmax, поэтому малая доля действительно меньше.
  var HRAD = {
    2: { s: [-0.3535534, function (q) { return (2 - q) * Math.exp(-q / 2); }], p: [0.2041241, function (q) { return q * Math.exp(-q / 2); }] },
    3: { s: [0.0142560, function (q) { return (27 - 18 * q + 2 * q * q) * Math.exp(-q / 3); }], p: [0.020160, function (q) { return q * (6 - q) * Math.exp(-q / 3); }], d: [0.0090218, function (q) { return q * q * Math.exp(-q / 3); }] }
  };
  function hybridField(terms, n) {
    var A = ang, nt = terms.length, H = HRAD[n === 3 ? 3 : 2], hasD = false, i;
    for (i = 0; i < nt; i++) if (terms[i][1].charAt(0) === 'd') hasD = true;
    if (hasD) H = HRAD[3];
    return function (x, y, z) {
      var r = Math.sqrt(x * x + y * y + z * z), s = 0, i, t, R;
      if (r < 1e-9) { for (i = 0; i < nt; i++) if (terms[i][1] === 's') s += terms[i][0] * H.s[0] * H.s[1](0) * A.s();
        return s; }
      var u = x / r, v = y / r, w = z / r;
      for (i = 0; i < nt; i++) { t = terms[i][1]; R = H[t.charAt(0) === 's' ? 's' : t.charAt(0) === 'p' ? 'p' : 'd']; s += terms[i][0] * R[0] * R[1](r) * A[t](u, v, w); }
      return s;
    };
  }
  function hybridIso(terms, opt) {
    opt = opt || {}; var frac = opt.frac || 0.05, fn = hybridField(terms, opt.n), N = opt.N || 72;
    var R = opt.R || (opt.n === 3 ? 26 : 16), lat = cartLattice([[-R, R], [-R, R], [-R, R]], N, fn), i, mp = 0, mn = 0;
    for (i = 0; i < lat.val.length; i++) { if (lat.val[i] > mp) mp = lat.val[i]; if (-lat.val[i] > mn) mn = -lat.val[i]; }
    var ref = Math.max(mp, mn), level = frac * ref, empty = { positions: new Float32Array(0), indices: new Uint32Array(0) };
    var neg = new Float32Array(lat.val.length); for (i = 0; i < neg.length; i++) neg[i] = -lat.val[i];
    var iso = { level: level, pos: mp > level ? marchLattice(lat.ni, lat.nj, lat.nk, lat.pos, lat.val, level) : empty, neg: mn > level ? marchLattice(lat.ni, lat.nj, lat.nk, lat.pos, neg, level) : empty };
    iso.R = R; iso.maxPos = mp; iso.maxNeg = mn; iso.fn = fn; return iso;
  }


  // ---------- «учебная капля»: схематичный меш (поверхность вращения) ----------
  // Острый конец в ядре, вытянутая большая доля вдоль оси dir, маленькая задняя доля в противоположную сторону.
  // Профиль доли: радиус(t) = w·t·(1 − t)^0.45, t ∈ [0, 1] — конус у ядра, скруглённый дальний конец.
  var DROP = { len: 4.0, wid: 2.2, backLen: 1.3, backWid: 0.85 };
  function dropLobe(dir, len, wid, sign) {
    var NU = 36, NP = 40, pos = [], idx = [], i, j;
    var d = dir.slice(), dl = Math.sqrt(d[0] * d[0] + d[1] * d[1] + d[2] * d[2]); d = [d[0] / dl * sign, d[1] / dl * sign, d[2] / dl * sign];
    var up = Math.abs(d[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0];
    var u = [up[1] * d[2] - up[2] * d[1], up[2] * d[0] - up[0] * d[2], up[0] * d[1] - up[1] * d[0]], ul = Math.sqrt(u[0] * u[0] + u[1] * u[1] + u[2] * u[2]); u = [u[0] / ul, u[1] / ul, u[2] / ul];
    var v = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]];
    for (i = 0; i <= NU; i++) {
      var t = i / NU, z = len * t, rr = wid / 2 * (t * Math.pow(1 - t, 0.45)) / 0.4073447;
      for (j = 0; j <= NP; j++) {
        var ph = 2 * Math.PI * j / NP, c = Math.cos(ph) * rr, s2 = Math.sin(ph) * rr;
        pos.push(d[0] * z + u[0] * c + v[0] * s2, d[1] * z + u[1] * c + v[1] * s2, d[2] * z + u[2] * c + v[2] * s2);
      }
    }
    for (i = 0; i < NU; i++) for (j = 0; j < NP; j++) {
      var a = i * (NP + 1) + j, b = a + NP + 1;
      idx.push(a, b, a + 1, b, b + 1, a + 1);
    }
    return { positions: new Float32Array(pos), indices: new Uint32Array(idx) };
  }
  // возвращает { pos, neg } — большая доля и маленькая задняя доля одной гибридной орбитали с осью dir
  function dropScheme(dir) {
    return { pos: dropLobe(dir, DROP.len, DROP.wid, 1), neg: dropLobe(dir, DROP.backLen, DROP.backWid, -1), ratio: DROP.len / DROP.wid };
  }

  // поворот меша так, чтобы ось +z перешла в направление dir (поворот Родрига); исходный меш не меняется
  function orientMesh(mesh, dir) {
    var l = Math.sqrt(dir[0] * dir[0] + dir[1] * dir[1] + dir[2] * dir[2]), d = [dir[0] / l, dir[1] / l, dir[2] / l];
    var c = d[2], ax = [-d[1], d[0], 0], sn = Math.sqrt(ax[0] * ax[0] + ax[1] * ax[1]), P = mesh.positions, out = new Float32Array(P.length), i;
    if (sn < 1e-9) { for (i = 0; i < P.length; i += 3) { out[i] = P[i]; out[i + 1] = c > 0 ? P[i + 1] : -P[i + 1]; out[i + 2] = c > 0 ? P[i + 2] : -P[i + 2]; } return { positions: out, indices: mesh.indices }; }
    var k = [ax[0] / sn, ax[1] / sn, 0], k1 = 1 - c;
    for (i = 0; i < P.length; i += 3) {
      var x = P[i], y = P[i + 1], z = P[i + 2], kx = k[1] * z, ky = -k[0] * z, kz = k[0] * y - k[1] * x, kd = k[0] * x + k[1] * y;
      out[i] = x * c + kx * sn + k[0] * kd * k1; out[i + 1] = y * c + ky * sn + k[1] * kd * k1; out[i + 2] = z * c + kz * sn;
    }
    return { positions: out, indices: mesh.indices };
  }

  // ---------- Хюккель ----------
  function jacobi(A) { // симметричная матрица → { vals, vecs[i] = i-й собственный вектор }
    var n = A.length, a = A.map(function (r) { return r.slice(); }), V = []; for (var i = 0; i < n; i++) { V.push(new Array(n).fill(0)); V[i][i] = 1; }
    for (var sweep = 0; sweep < 60; sweep++) {
      var off = 0; for (i = 0; i < n; i++) for (var j = i + 1; j < n; j++) off += a[i][j] * a[i][j]; if (off < 1e-24) break;
      for (var p = 0; p < n - 1; p++) for (var q = p + 1; q < n; q++) {
        if (Math.abs(a[p][q]) < 1e-14) continue;
        var th = (a[q][q] - a[p][p]) / (2 * a[p][q]), t = Math.sign(th || 1) / (Math.abs(th) + Math.sqrt(th * th + 1)), c = 1 / Math.sqrt(t * t + 1), s = t * c;
        for (var k = 0; k < n; k++) { var akp = a[k][p], akq = a[k][q]; a[k][p] = c * akp - s * akq; a[k][q] = s * akp + c * akq; }
        for (k = 0; k < n; k++) { var apk = a[p][k], aqk = a[q][k]; a[p][k] = c * apk - s * aqk; a[q][k] = s * apk + c * aqk; }
        for (k = 0; k < n; k++) { var vkp = V[k][p], vkq = V[k][q]; V[k][p] = c * vkp - s * vkq; V[k][q] = s * vkp + c * vkq; }
      }
    }
    var order = []; for (i = 0; i < n; i++) order.push(i);
    order.sort(function (x, y) { return a[y][y] - a[x][x]; });
    return { vals: order.map(function (i) { return a[i][i]; }), vecs: order.map(function (i) { return V.map(function (r) { return r[i]; }); }) };
  }
  // x-корни матрицы смежности: E = α + xβ (β < 0, поэтому большие x — ниже по энергии)
  function huckel(adj) { return jacobi(adj); }

  // ---------- заполнение d-уровней ----------
  // orbs: [{E, set}] (E — энергия, set — номер группы близких уровней). Возвращает [{up, dn}] для каждой орбитали
  // диаграмма π-МО Хюккеля: E = α + xβ, β < 0, поэтому уровни с большим x лежат ниже по энергии и ниже на экране
  function huckelY(x, mx, H, pad) { return H / 2 + (H / 2 - pad) * x / mx; }
  // уровень с энергией E на диаграмме высотой H: меньшая энергия — ниже на экране (y больше)
  function levelY(E, lo, hi, H, pad) { return H - pad - (H - 2 * pad) * (E - lo) / ((hi - lo) || 1); }
  function fillD(orbs, nel, high) {
    var occ = orbs.map(function () { return { up: 0, dn: 0 }; }), sets = {}, i;
    orbs.forEach(function (o, i) { (sets[o.set] = sets[o.set] || []).push(i); });
    var setIds = Object.keys(sets).sort(function (a, b) { return mean(sets[a]) - mean(sets[b]); });
    function mean(ix) { var s = 0; ix.forEach(function (i) { s += orbs[i].E; }); return s / ix.length; }
    function byE(ix) { return ix.slice().sort(function (a, b) { return orbs[a].E - orbs[b].E; }); }
    var left = nel;
    function fillSet(ix) { // внутри группы: по правилу Хунда, затем спаривание с нижних
      var s = byE(ix), t; for (t = 0; t < s.length && left > 0; t++) { occ[s[t]].up = 1; left--; }
      for (t = 0; t < s.length && left > 0; t++) { occ[s[t]].dn = 1; left--; }
    }
    if (high) { // высокий спин: сначала по одному электрону на все орбитали, потом спаривание с самой низкой
      var all = byE(orbs.map(function (o, i) { return i; })), t2;
      for (t2 = 0; t2 < all.length && left > 0; t2++) { occ[all[t2]].up = 1; left--; }
      for (t2 = 0; t2 < all.length && left > 0; t2++) { occ[all[t2]].dn = 1; left--; }
    } else setIds.forEach(function (id) { fillSet(sets[id]); });
    return occ;
  }

  var api = { fact: fact, laguerre: laguerre, radial: radial, radialInfo: radialInfo, NAMES: NAMES, legendre: legendre, Ylm: Ylm, compInfo: compInfo, ang: ang,
    marchLattice: marchLattice, atomicOrbital: atomicOrbital, polarSurface: polarSurface, makeAO: makeAO, cartLattice: cartLattice, isoBoth: isoBoth, hybridField: hybridField, hybridIso: hybridIso, dropScheme: dropScheme, orientMesh: orientMesh, jacobi: jacobi, huckel: huckel, fillD: fillD, huckelY: huckelY, levelY: levelY };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.OrbMath = api;
})(typeof window !== 'undefined' ? window : this);
