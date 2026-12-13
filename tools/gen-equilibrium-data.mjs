// Генератор термодинамических данных для калькулятора равновесий → data/reference.json (ключи eq.*)
// Запуск: node tools/gen-equilibrium-data.mjs
// Приоритет — памятка (thermo.H.*, thermo.S.*); недостающие вещества — табличные значения (NIST/CRC), S-pub-eq, verified:false.
import fs from 'node:fs';
const P = 'data/reference.json';
const ref = JSON.parse(fs.readFileSync(P, 'utf8')), V = ref.values;
ref.sources['S-pub-eq'] = { cite: 'NIST Chemistry WebBook; CRC Handbook of Chemistry and Physics; стандартные термодинамические величины при 298,15 K', url: 'https://webbook.nist.gov', license: 'опубликованные научные данные (факты)' };
// id, формула, агрегатное состояние, ΔfH° (кДж/моль), S° (Дж/(моль·К)) — публичные значения для веществ, которых нет в памятке
const PUB = {
  'N2O4(г)': ['N₂O₄', 'г', 9.16, 304.29],
  'I2(г)': ['I₂', 'г', 62.44, 260.69],
  'CH3OH(г)': ['CH₃OH', 'г', -201.0, 239.9],
  'CH3COOC2H5(ж)': ['CH₃COOC₂H₅', 'ж', -479.3, 259.4],
  'NOCl(г)': ['NOCl', 'г', 51.71, 261.7],
  'Cl2(г)': ['Cl₂', 'г', 0, 223.08],
  'PCl5(г)': ['PCl₅', 'г', -374.9, 364.6],
  'PCl3(г)': ['PCl₃', 'г', -287.0, 311.8]
};
const memoKey = { H: (id) => 'thermo.H.' + id, S: (id) => 'thermo.S.' + id };
const ids = new Set();
for (const k of Object.keys(V)) if (k.startsWith('thermo.H.')) ids.add(k.slice(9));
for (const k of Object.keys(PUB)) ids.add(k);
let nMemo = 0, nPub = 0;
for (const id of [...ids].sort()) {
  const h = memoKey.H(id), s = memoKey.S(id);
  let H, S, src, note, label;
  if (h in V && s in V) { H = V[h].value; S = V[s].value; src = 'S-memo'; note = 'из памятки (' + h + ', ' + s + ')'; label = V[h].name.replace('ΔfH° ', ''); nMemo++; }
  else if (id in PUB) { const p = PUB[id]; H = p[2]; S = p[3]; src = 'S-pub-eq'; note = 'табличное значение, проверить'; label = p[0] + '(' + p[1] + ')'; nPub++; }
  else continue;
  const m = /\(([^)]*)\)$/.exec(id);
  V['eq.' + id] = { name: 'Термоданные ' + label, H, S, unit: 'H: кДж/моль; S: Дж/(моль·К)', source: src, note, state: m ? m[1] : '', verified: false };
}
const one = o => '{' + Object.keys(o).map(k => JSON.stringify(k) + ':' + JSON.stringify(o[k])).join(',') + '}';
const block = o => '{\n' + Object.keys(o).map(k => ' ' + JSON.stringify(k) + ': ' + one(o[k])).join(',\n') + '\n}';
fs.writeFileSync(P, '{\n"_format": ' + JSON.stringify(ref._format) + ',\n"sources": ' + block(ref.sources) + ',\n"values": ' + block(ref.values) + '\n}\n');
console.log('eq.*: из памятки', nMemo, ', публичных', nPub);
