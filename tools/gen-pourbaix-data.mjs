// Генератор данных для диаграмм Пурбе: ΔfG° (кДж/моль) → data/reference.json, ключи pb.G.*
// Запуск: node tools/gen-pourbaix-data.mjs (из корня репозитория)
// Принцип: где в памятке есть E° / ПР / Ka — ΔfG° выводится из них (источник S-memo, пояснение в note);
// остальное — табличные значения (NBS/CRC/Bard–Parsons–Jordan), источник S-pub-thermo, verified:false.
import fs from 'node:fs';
const P = 'data/reference.json';
const txt = fs.readFileSync(P, 'utf8');
const ref = JSON.parse(txt), V = ref.values;
const v = (k) => { if (!(k in V)) throw new Error('нет ' + k); return V[k].value; };

ref.sources['S-pub-thermo'] = { cite: 'Wagman D.D. et al. NBS Tables of Chemical Thermodynamic Properties (1982); CRC Handbook of Chemistry and Physics; Bard A.J., Parsons R., Jordan J. Standard Potentials in Aqueous Solution (1985); Pourbaix M. Atlas of Electrochemical Equilibria (1966)', url: '', license: 'опубликованные научные данные (факты), без копирования таблиц целиком' };
if (!V['const.F']) V['const.F'] = { name: 'Постоянная Фарадея', value: 96485, unit: 'Кл/моль', source: 'S-codata', note: 'CODATA, 96485,33; нужна для E–pH диаграмм', verified: false };

const R = v('const.R') / 1000, T = v('const.T_std'), F = v('const.F') / 1000, RT = R * T, RT10 = RT * Math.LN10;
const GW = v('thermo.G.H2O(ж)');
const GOH = GW + RT10 * -Math.log10(v('const.Kw')); // H2O = H+ + OH-
const E = (k) => v('Eseries.' + k), Eh = (n) => v('E.' + n);
const KSP = (f) => RT * Math.log(v('Ksp.' + f));
const pKa = (k) => -Math.log10(v('Ka.' + k));
const out = {}; // id -> [label, G, source, note]
const memo = (id, label, G, note) => { out[id] = [label, G, 'S-memo', note]; return G; };
const pub = (id, label, G, note) => { out[id] = [label, G, 'S-pub-thermo', note || 'табличное значение'] ; return G; };
const zero = (id, label) => pub(id, label, 0, 'простое вещество, по определению');

// Fe
zero('Fe', 'Fe(тв)');
const Fe2 = memo('Fe2+', 'Fe²⁺', 2 * F * E('Fe.2+'), 'ΔfG = nFE°, E°(Fe²⁺/Fe) из памятки');
const Fe3 = memo('Fe3+', 'Fe³⁺', Fe2 + F * Eh('18'), 'из E°(Fe³⁺/Fe²⁺) памятки и ΔfG(Fe²⁺)');
memo('Fe(OH)2', 'Fe(OH)₂', Fe2 + 2 * GOH + KSP('Fe(OH)2'), 'из ПР памятки: ΔfG = ΔfG(ион) + 2ΔfG(OH⁻) + RT·ln ПР');
memo('Fe(OH)3', 'Fe(OH)₃', Fe3 + 3 * GOH + KSP('Fe(OH)3'), 'из ПР памятки');
pub('Fe2O3', 'Fe₂O₃', -742.2); pub('Fe3O4', 'Fe₃O₄', -1015.4);
pub('HFeO2-', 'HFeO₂⁻', -379.1, 'значение по Пурбе (≈ −90,6 ккал/моль); проверить');
// Mn
zero('Mn', 'Mn(тв)');
const Mn2 = memo('Mn2+', 'Mn²⁺', 2 * F * E('Mn.2+'), 'ΔfG = nFE°, ряд напряжений памятки');
memo('MnO2', 'MnO₂', Mn2 + 2 * GW + 2 * F * Eh('10'), 'из E°(MnO₂/Mn²⁺) памятки');
const MnO4 = memo('MnO4-', 'MnO₄⁻', Mn2 + 4 * GW + 5 * F * Eh('05'), 'из E°(MnO₄⁻/Mn²⁺) памятки');
memo('MnO4 2-', 'MnO₄²⁻', MnO4 - F * Eh('22'), 'из E°(MnO₄⁻/MnO₄²⁻) памятки');
memo('Mn(OH)2', 'Mn(OH)₂', Mn2 + 2 * GOH + KSP('Mn(OH)2'), 'из ПР памятки');
pub('Mn3O4', 'Mn₃O₄', -1283.2); pub('Mn2O3', 'Mn₂O₃', -881.1);
// Cr
zero('Cr', 'Cr(тв)');
memo('Cr2+', 'Cr²⁺', 2 * F * -Math.abs(E('Cr.2+')), 'ΔfG = nFE°; в памятке E°(Cr²⁺/Cr) указан как +0,91 — принят −0,91 (знак, вероятно, опечатка)');
const Cr3 = memo('Cr3+', 'Cr³⁺', 3 * F * E('Cr.3+'), 'ΔfG = nFE°, ряд напряжений памятки');
const CrOH3 = memo('Cr(OH)3', 'Cr(OH)₃', Cr3 + 3 * GOH + KSP('Cr(OH)3'), 'из ПР памятки');
memo('Cr2O7 2-', 'Cr₂O₇²⁻', 2 * Cr3 + 7 * GW + 6 * F * Eh('08'), 'из E°(Cr₂O₇²⁻/Cr³⁺) памятки');
const CrO4 = memo('CrO4 2-', 'CrO₄²⁻', CrOH3 + 5 * GOH - 4 * GW + 3 * F * Eh('38'), 'из E°(CrO₄²⁻/Cr(OH)₃) памятки');
pub('HCrO4-', 'HCrO₄⁻', CrO4 - 37.0, 'CrO₄²⁻ −37,0 кДж/моль (разность табличных значений, pKa2 ≈ 6,5)');
pub('Cr2O3', 'Cr₂O₃', -1058.1);
// Cu
zero('Cu', 'Cu(тв)');
memo('Cu+', 'Cu⁺', F * E('Cu.1+'), 'ΔfG = nFE°, ряд напряжений памятки');
const Cu2 = memo('Cu2+', 'Cu²⁺', 2 * F * E('Cu.2+'), 'ΔfG = nFE°, ряд напряжений памятки');
memo('Cu(OH)2', 'Cu(OH)₂', Cu2 + 2 * GOH + KSP('Cu(OH)2'), 'из ПР памятки');
pub('Cu2O', 'Cu₂O', -146.0); pub('CuO', 'CuO', -129.7);
// Zn
zero('Zn', 'Zn(тв)');
const Zn2 = memo('Zn2+', 'Zn²⁺', 2 * F * E('Zn.2+'), 'ΔfG = nFE°, ряд напряжений памятки');
memo('Zn(OH)2', 'Zn(OH)₂', Zn2 + 2 * GOH + KSP('Zn(OH)2'), 'из ПР памятки');
pub('ZnO', 'ZnO', -320.5); pub('ZnO2 2-', 'ZnO₂²⁻', -389.2, 'цинкат; пара с Zn(OH)₄²⁻ (≈ −858,5) эквивалентна с учётом 2H₂O');
// Al
zero('Al', 'Al(тв)');
const Al3 = memo('Al3+', 'Al³⁺', 3 * F * E('Al.3+'), 'ΔfG = nFE°, ряд напряжений памятки');
memo('Al(OH)3', 'Al(OH)₃', Al3 + 3 * GOH + KSP('Al(OH)3'), 'из ПР памятки (аморфный)');
pub('Al(OH)3.gibbsite', 'Al(OH)₃ (гиббсит)', -1154.9);
pub('Al(OH)4-', 'Al(OH)₄⁻', -1305.8, 'табличное значение; связано с кристаллическим гиббситом');
// Cl
zero('Cl2(г)', 'Cl₂(г)');
const Cl = memo('Cl-', 'Cl⁻', -F * Eh('07'), 'из E°(Cl₂/Cl⁻) памятки');
memo('ClO4-', 'ClO₄⁻', Cl + 4 * GW + 8 * F * Eh('37'), 'из E°(ClO₄⁻/Cl⁻) памятки');
memo('ClO3-', 'ClO₃⁻', Cl + 6 * GOH - 3 * GW + 6 * F * Eh('20'), 'из E°(ClO₃⁻/Cl⁻, щёлочь) памятки');
const ClO = memo('ClO-', 'ClO⁻', Cl + 2 * GOH - GW + 2 * F * Eh('15'), 'из E°(ClO⁻/Cl⁻, щёлочь) памятки');
memo('HClO', 'HClO', ClO - RT10 * pKa('HClO'), 'из pKa памятки');
// N
zero('N2(г)', 'N₂(г)');
const NO3 = pub('NO3-', 'NO₃⁻', -111.3);
const NH4 = memo('NH4+', 'NH₄⁺', NO3 - 3 * GW - 8 * F * Eh('17'), 'из E°(NO₃⁻/NH₄⁺) памятки');
memo('NH3', 'NH₃(р-р)', NH4 + RT10 * 9.25, 'из pKa(NH₄⁺) = 9,25');
const HNO2 = memo('HNO2', 'HNO₂', NO3 - GW - 2 * F * Eh('13'), 'из E°(NO₃⁻/HNO₂) памятки');
memo('NO2-', 'NO₂⁻', HNO2 + RT10 * pKa('HNO2'), 'из pKa памятки');
// S
zero('S', 'S(тв)');
const H2S = memo('H2S', 'H₂S(р-р)', -2 * F * Eh('29'), 'из E°(S/H₂S) памятки');
memo('HS-', 'HS⁻', H2S + RT10 * pKa('H2S'), 'из pKa1 памятки');
const SO4 = memo('SO4 2-', 'SO₄²⁻', H2S + 4 * GW + 8 * F * Eh('27'), 'из E°(SO₄²⁻/H₂S) памятки (E.26 в памятке записана с 8 e⁻ — по заряду должно быть 6 e⁻, не использована)');
memo('HSO4-', 'HSO₄⁻', SO4 - RT10 * pKa('HSO4-'), 'из pKa памятки');
const SO2 = SO4 - 2 * GW - 2 * F * Eh('28');
const H2SO3 = memo('H2SO3', 'H₂SO₃', SO2 + GW, 'из E°(SO₄²⁻/SO₂) памятки, SO₂(р-р) + H₂O');
const HSO3 = memo('HSO3-', 'HSO₃⁻', H2SO3 + RT10 * pKa('H2SO3'), 'из pKa1 памятки');
memo('SO3 2-', 'SO₃²⁻', HSO3 + RT10 * pKa('HSO3-'), 'из pKa2 памятки');

for (const [id, [label, G, source, note]] of Object.entries(out)) {
  V['pb.G.' + id] = { name: 'ΔfG° ' + label, value: Math.round(G * 10) / 10, unit: 'кДж/моль', source, note: note + (source === 'S-memo' ? '; вычислено скриптом tools/gen-pourbaix-data.mjs' : ''), verified: false };
}
const one = o => '{' + Object.keys(o).map(k => JSON.stringify(k) + ':' + JSON.stringify(o[k])).join(',') + '}';
const block = o => '{\n' + Object.keys(o).map(k => ' ' + JSON.stringify(k) + ': ' + one(o[k])).join(',\n') + '\n}';
fs.writeFileSync(P, '{\n"_format": ' + JSON.stringify(ref._format) + ',\n"sources": ' + block(ref.sources) + ',\n"values": ' + block(ref.values) + '\n}\n');
console.log('pb.G.*:', Object.keys(out).length);
