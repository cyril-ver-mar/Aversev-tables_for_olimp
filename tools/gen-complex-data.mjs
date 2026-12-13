#!/usr/bin/env node
// Добавляет в data/reference.json: недостающие ступени диссоциации кислот (Ka.*) и ступенчатые константы устойчивости комплексов (Kstab.*).
// Источники — опубликованные таблицы (CRC / IUPAC, сводки в Википедии); все значения verified:false — сверить. Памятки (S-memo) главнее: их значения не меняются.
// Запуск: node tools/gen-complex-data.mjs (ключи Kstab.* перезаписываются; остальные не трогаются).
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
const file = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'data', 'reference.json');
const ref = JSON.parse(fs.readFileSync(file, 'utf8'));
ref.sources['S-pub-ka'] = { cite: 'Константы диссоциации многоосновных кислот: опубликованные таблицы (CRC Handbook of Chemistry and Physics; сводные таблицы pKa, Википедия со ссылками на первоисточники)', url: 'https://en.wikipedia.org/wiki/Acid_dissociation_constant', license: 'опубликованные данные; внесены по памяти, сверить' };
ref.sources['S-pub-stab'] = { cite: 'Ступенчатые константы устойчивости комплексов: опубликованные таблицы (критические сводки IUPAC / NIST Standard Reference Database 46; CRC Handbook)', url: 'https://en.wikipedia.org/wiki/Stability_constants_of_complexes', license: 'опубликованные данные; внесены по памяти, сверить' };
const p2k = p => +Math.pow(10, -p).toPrecision(4);
const dec = x => String(x).replace('.', ',').replace('-', '−');
const addKa = (id, name, pka, note) => { ref.values[id] = { name, value: p2k(pka), unit: '', source: 'S-pub-ka', note: 'pKa ≈ ' + dec(pka) + (note ? '; ' + note : ''), verified: false }; };
addKa('Ka.HC2O4-', 'Kдисс HC₂O₄⁻ → C₂O₄²⁻', 4.27);
addKa('Ka.H3SiO4-', 'Kдисс H₃SiO₄⁻ → H₂SiO₄²⁻', 11.8, 'значения последующих ступеней различаются в источниках');
addKa('Ka.H2SiO42-', 'Kдисс H₂SiO₄²⁻ → HSiO₄³⁻', 12.0, 'значения последующих ступеней различаются в источниках');
addKa('Ka.HSiO43-', 'Kдисс HSiO₄³⁻ → SiO₄⁴⁻', 12.0, 'значения последующих ступеней различаются в источниках');
addKa('Ka.H3Cit', 'Kдисс H₃Cit → H₂Cit⁻ (лимонная кислота)', 3.13);
addKa('Ka.H2Cit-', 'Kдисс H₂Cit⁻ → HCit²⁻ (лимонная кислота)', 4.76);
addKa('Ka.HCit2-', 'Kдисс HCit²⁻ → Cit³⁻ (лимонная кислота)', 6.40);
addKa('Ka.H6Y2+', 'Kдисс H₆Y²⁺ → H₅Y⁺ (ЭДТА)', 0.0, 'протонированная форма; значение приблизительное');
addKa('Ka.H5Y+', 'Kдисс H₅Y⁺ → H₄Y (ЭДТА)', 1.5);
addKa('Ka.H4Y', 'Kдисс H₄Y → H₃Y⁻ (ЭДТА)', 2.00);
addKa('Ka.H3Y-', 'Kдисс H₃Y⁻ → H₂Y²⁻ (ЭДТА)', 2.67);
addKa('Ka.H2Y2-', 'Kдисс H₂Y²⁻ → HY³⁻ (ЭДТА)', 6.16);
addKa('Ka.HY3-', 'Kдисс HY³⁻ → Y⁴⁻ (ЭДТА)', 10.26);
// ступенчатые константы устойчивости K_i = [ML_i]/([ML_(i-1)][L]); Kнест,i = 1/K_i
for (const k of Object.keys(ref.values)) if (k.startsWith('Kstab.')) delete ref.values[k];
const stab = {
  'Ag-NH3': { M: 'Ag⁺', L: 'NH₃', logK: [3.24, 3.81] },
  'Cu-NH3': { M: 'Cu²⁺', L: 'NH₃', logK: [4.31, 3.67, 3.04, 2.30] },
  'Zn-NH3': { M: 'Zn²⁺', L: 'NH₃', logK: [2.37, 2.44, 2.50, 2.15] },
  'Ni-NH3': { M: 'Ni²⁺', L: 'NH₃', logK: [2.80, 2.24, 1.73, 1.19, 0.75, 0.03] },
  'Cd-NH3': { M: 'Cd²⁺', L: 'NH₃', logK: [2.65, 2.10, 1.44, 0.93, -0.32, -1.66] }
};
for (const [sys, s] of Object.entries(stab)) s.logK.forEach((lg, i) => {
  ref.values['Kstab.' + sys + '.' + (i + 1)] = { name: 'Ступенчатая константа устойчивости K' + (i + 1) + ' для ' + s.M + ' – ' + s.L, value: +Math.pow(10, lg).toPrecision(4), unit: '', source: 'S-pub-stab', note: 'lg K' + (i + 1) + ' ≈ ' + dec(lg), verified: false };
});
const one = o => '{' + Object.keys(o).map(k => JSON.stringify(k) + ':' + JSON.stringify(o[k])).join(',') + '}';
const block = o => '{\n' + Object.keys(o).map(k => ' ' + JSON.stringify(k) + ': ' + one(o[k])).join(',\n') + '\n}';
fs.writeFileSync(file, '{\n"_format": ' + JSON.stringify(ref._format) + ',\n"sources": ' + block(ref.sources) + ',\n"values": ' + block(ref.values) + '\n}\n');
console.log('значений: ' + Object.keys(ref.values).length);
