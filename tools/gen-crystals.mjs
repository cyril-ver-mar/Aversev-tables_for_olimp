#!/usr/bin/env node
// Собирает data/crystals.json из компактного описания (базис + центрировка) и data/reference.json.
// Так видно, откуда взялись 8 атомов алмаза или 4 + 4 атома NaCl: кто проверяет данные, смотрит сюда
// и в data/reference.json (параметры ячейки, радиусы, источники).
// Запуск: node tools/gen-crystals.mjs
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ref = JSON.parse(fs.readFileSync(path.join(root, 'data/reference.json'), 'utf8'));
const V = id => { const v = ref.values[id]; if (!v) throw new Error('нет в reference.json: ' + id); return v.value; };

const CENT = {
  P: [[0, 0, 0]],
  I: [[0, 0, 0], [.5, .5, .5]],
  F: [[0, 0, 0], [0, .5, .5], [.5, 0, .5], [.5, .5, 0]]
};
const R3 = x => Math.round(x * 1e6) / 1e6;
function expand(basis, cent) {
  const out = [];
  for (const b of basis) for (const t of CENT[cent]) {
    const f = [0, 1, 2].map(i => { let x = (b.f[i] + t[i]) % 1; if (x < 0) x += 1; if (Math.abs(x - 1) < 1e-9) x = 0; return R3(x); });
    if (!out.some(o => o.sp === b.sp && o.f.every((x, i) => Math.abs(x - f[i]) < 1e-6))) out.push({ sp: b.sp, f });
  }
  return out;
}
const h = 1 / 3, t2 = 2 / 3, q = .25;
const S = [
  { id: 'nacl', name: 'Поваренная соль (галит)', formula: 'NaCl', kind: 'ионный', sg: 'Fm-3m (№ 225)', cent: 'F',
    basis: [{ sp: 'Na', f: [0, 0, 0] }, { sp: 'Cl', f: [.5, .5, .5] }],
    species: { Na: { label: 'Na⁺', color: '#ab5cf2', r: 'r.Na+.VI' }, Cl: { label: 'Cl⁻', color: '#1ff01f', r: 'r.Cl-.VI' } },
    bonds: [['Na', 'Cl', 3.0]], cn: '6 : 6 (октаэдр)', desc: 'Гранецентрированная кубическая упаковка анионов Cl⁻, катионы Na⁺ занимают все октаэдрические пустоты. Две взаимопроникающие ГЦК-решётки.' },
  { id: 'cscl', name: 'Хлорид цезия', formula: 'CsCl', kind: 'ионный', sg: 'Pm-3m (№ 221)', cent: 'P',
    basis: [{ sp: 'Cs', f: [0, 0, 0] }, { sp: 'Cl', f: [.5, .5, .5] }],
    species: { Cs: { label: 'Cs⁺', color: '#57178f', r: 'r.Cs+.VIII' }, Cl: { label: 'Cl⁻', color: '#1ff01f', r: 'r.Cl-.VI' } },
    bonds: [['Cs', 'Cl', 3.7]], cn: '8 : 8 (куб)', desc: 'Примитивная кубическая решётка: ион в центре куба из ионов противоположного знака. Не ОЦК: в узлах и в центре разные ионы.' },
  { id: 'zns-sph', name: 'Сфалерит (цинковая обманка)', formula: 'ZnS', kind: 'ионно-ковалентный', sg: 'F-43m (№ 216)', cent: 'F',
    basis: [{ sp: 'Zn', f: [0, 0, 0] }, { sp: 'S', f: [q, q, q] }],
    species: { Zn: { label: 'Zn²⁺', color: '#7d80b0', r: 'r.Zn2+.IV' }, S: { label: 'S²⁻', color: '#ffff30', r: 'r.S2-.VI' } },
    bonds: [['Zn', 'S', 2.5]], cn: '4 : 4 (тетраэдр)', desc: 'ГЦК-упаковка S²⁻, Zn²⁺ в половине тетраэдрических пустот. Структура алмаза с двумя сортами атомов.' },
  { id: 'zns-wz', name: 'Вюрцит', formula: 'ZnS', kind: 'ионно-ковалентный', sg: 'P6₃mc (№ 186)', cent: 'P', params: ['cryst.zns-wz.u'],
    basis: [{ sp: 'Zn', f: [h, t2, 0] }, { sp: 'Zn', f: [t2, h, .5] }, { sp: 'S', f: [h, t2, V('cryst.zns-wz.u')] }, { sp: 'S', f: [t2, h, V('cryst.zns-wz.u') + .5] }],
    species: { Zn: { label: 'Zn²⁺', color: '#7d80b0', r: 'r.Zn2+.IV' }, S: { label: 'S²⁻', color: '#ffff30', r: 'r.S2-.VI' } },
    bonds: [['Zn', 'S', 2.5]], cn: '4 : 4 (тетраэдр)', desc: 'Гексагональная плотнейшая упаковка S²⁻ (ABAB), Zn²⁺ в половине тетраэдрических пустот. Полиморф сфалерита.' },
  { id: 'caf2', name: 'Флюорит', formula: 'CaF₂', kind: 'ионный', sg: 'Fm-3m (№ 225)', cent: 'F',
    basis: [{ sp: 'Ca', f: [0, 0, 0] }, { sp: 'F', f: [q, q, q] }, { sp: 'F', f: [.75, .75, .75] }],
    species: { Ca: { label: 'Ca²⁺', color: '#3dff00', r: 'r.Ca2+.VIII' }, F: { label: 'F⁻', color: '#90e050', r: 'r.F-.IV' } },
    bonds: [['Ca', 'F', 2.5]], cn: 'Ca: 8 (куб), F: 4 (тетраэдр)', desc: 'ГЦК-упаковка Ca²⁺, ионы F⁻ занимают все тетраэдрические пустоты. Антифлюорит (Li₂O, Na₂O) — наоборот.' },
  { id: 'srtio3', name: 'Перовскит (идеальный кубический)', formula: 'SrTiO₃', kind: 'ионный', sg: 'Pm-3m (№ 221)', cent: 'P',
    basis: [{ sp: 'Sr', f: [0, 0, 0] }, { sp: 'Ti', f: [.5, .5, .5] }, { sp: 'O', f: [.5, .5, 0] }, { sp: 'O', f: [.5, 0, .5] }, { sp: 'O', f: [0, .5, .5] }],
    species: { Sr: { label: 'Sr²⁺', color: '#00ff00', r: 'r.Sr2+.XII' }, Ti: { label: 'Ti⁴⁺', color: '#bfc2c7', r: 'r.Ti4+.VI' }, O: { label: 'O²⁻', color: '#ff0d0d', r: 'r.O2-.VI' } },
    bonds: [['Ti', 'O', 2.1]], cn: 'Ti: 6 (октаэдр), Sr: 12', desc: 'Ti⁴⁺ в центре октаэдра TiO₆, Sr²⁺ в кубооктаэдрической пустоте между октаэдрами. Прототип многих сегнетоэлектриков.' },
  { id: 'rutile', name: 'Рутил', formula: 'TiO₂', kind: 'ионно-ковалентный', sg: 'P4₂/mnm (№ 136)', cent: 'P', params: ['cryst.rutile.x'],
    basis: [{ sp: 'Ti', f: [0, 0, 0] }, { sp: 'Ti', f: [.5, .5, .5] }, { sp: 'O', f: [V('cryst.rutile.x'), V('cryst.rutile.x'), 0] }, { sp: 'O', f: [-V('cryst.rutile.x'), -V('cryst.rutile.x'), 0] }, { sp: 'O', f: [.5 + V('cryst.rutile.x'), .5 - V('cryst.rutile.x'), .5] }, { sp: 'O', f: [.5 - V('cryst.rutile.x'), .5 + V('cryst.rutile.x'), .5] }],
    species: { Ti: { label: 'Ti⁴⁺', color: '#bfc2c7', r: 'r.Ti4+.VI' }, O: { label: 'O²⁻', color: '#ff0d0d', r: 'r.O2-.VI' } },
    bonds: [['Ti', 'O', 2.1]], cn: 'Ti: 6, O: 3', desc: 'Цепочки октаэдров TiO₆, соединённых рёбрами вдоль оси c. Две вершины октаэдра длиннее остальных.' },
  { id: 'diamond', name: 'Алмаз', formula: 'C', kind: 'ковалентный', sg: 'Fd-3m (№ 227)', cent: 'F',
    basis: [{ sp: 'C', f: [0, 0, 0] }, { sp: 'C', f: [q, q, q] }],
    species: { C: { label: 'C (sp³)', color: '#909090', r: 'r.C.sp3' } },
    bonds: [['C', 'C', 1.7]], cn: '4 (тетраэдр)', desc: 'Каждый атом углерода в sp³-состоянии, угол C–C–C 109,5°. ГЦК-решётка с базисом из двух атомов.' },
  { id: 'graphite', name: 'Графит', formula: 'C', kind: 'ковалентный, слоистый', sg: 'P6₃/mmc (№ 194)', cent: 'P',
    basis: [{ sp: 'C', f: [0, 0, .25] }, { sp: 'C', f: [0, 0, .75] }, { sp: 'C', f: [h, t2, .25] }, { sp: 'C', f: [t2, h, .75] }],
    species: { C: { label: 'C (sp²)', color: '#909090', r: 'r.C.sp2' } },
    bonds: [['C', 'C', 1.6]], cn: '3 в слое', desc: 'Плоские слои из шестиугольников (sp²), слои чередуются ABAB и связаны слабыми силами (3,35 Å).' },
  { id: 'cu', name: 'Медь (ГЦК)', formula: 'Cu', kind: 'металлический', sg: 'Fm-3m (№ 225)', cent: 'F',
    basis: [{ sp: 'Cu', f: [0, 0, 0] }],
    species: { Cu: { label: 'Cu', color: '#c88033', r: 'r.Cu.met12' } },
    bonds: [['Cu', 'Cu', 2.7]], cn: '12', desc: 'Кубическая плотнейшая упаковка (ABC), 74 % объёма занято атомами. Так же устроены Al, Ag, Au, Ni.' },
  { id: 'fe', name: 'α-Железо (ОЦК)', formula: 'Fe', kind: 'металлический', sg: 'Im-3m (№ 229)', cent: 'I',
    basis: [{ sp: 'Fe', f: [0, 0, 0] }],
    species: { Fe: { label: 'Fe', color: '#e06633', r: 'r.Fe.met8' } },
    bonds: [['Fe', 'Fe', 2.6]], cn: '8 (+6 чуть дальше)', desc: 'Объёмноцентрированная кубическая решётка, 68 % объёма. Так же устроены щелочные металлы, Cr, W.' },
  { id: 'mg', name: 'Магний (ГПУ)', formula: 'Mg', kind: 'металлический', sg: 'P6₃/mmc (№ 194)', cent: 'P',
    basis: [{ sp: 'Mg', f: [h, t2, .25] }, { sp: 'Mg', f: [t2, h, .75] }],
    species: { Mg: { label: 'Mg', color: '#8aff00', r: 'r.Mg.met12' } },
    bonds: [['Mg', 'Mg', 3.3]], cn: '12', desc: 'Гексагональная плотнейшая упаковка (ABAB), 74 % объёма. Так же устроены Zn, Ti, Co.' }
];
const out = { _doc: 'Создано tools/gen-crystals.mjs из data/reference.json. Не править вручную: правьте reference.json или генератор.', structures: [] };
for (const s of S) {
  const hex = ['zns-wz', 'graphite', 'mg'].includes(s.id), tet = ['rutile'].includes(s.id);
  const k = 'cryst.' + s.id;
  const cell = { a: k + '.a', b: '=a', c: (hex || tet) ? k + '.c' : '=a', alpha: 90, beta: 90, gamma: hex ? 120 : 90 };
  out.structures.push({ id: s.id, name: s.name, formula: s.formula, kind: s.kind, spaceGroup: s.sg, cell, params: s.params || [],
    atoms: expand(s.basis, s.cent), species: s.species, bonds: s.bonds.map(([a, b, max]) => ({ a, b, max })), cn: s.cn, description: s.desc,
    source: ref.values[k + '.a'].source });
}
fs.writeFileSync(path.join(root, 'data/crystals.json'), JSON.stringify(out));
console.log('кристаллов: ' + out.structures.length + ', атомов в ячейках: ' + out.structures.map(s => s.id + '=' + s.atoms.length).join(' '));
