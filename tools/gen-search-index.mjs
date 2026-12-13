#!/usr/bin/env node
// Поисковый индекс «вещество/элемент → страницы»: content/search-index.json.
// Источники: data/reference.json, data/crystals.json и списки систем в assets/*.js. Запуск: node tools/gen-search-index.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const rd = f => fs.readFileSync(path.join(root, f), 'utf8');
const ref = JSON.parse(rd('data/reference.json')), V = ref.values;
const rq = createRequire(import.meta.url);

const SUB = { '₀': '0', '₁': '1', '₂': '2', '₃': '3', '₄': '4', '₅': '5', '₆': '6', '₇': '7', '₈': '8', '₉': '9' };
export function norm(s) {
  return String(s).replace(/[₀-₉]/g, c => SUB[c]).replace(/[⁺⁻()\[\]\s·*]/g, '').replace(/−/g, '').replace(/\(.*?\)/g, '').toLowerCase();
}
const EL = /\b([A-Z][a-z]?)/g;
function elements(formula) {
  const f = String(formula).replace(/[₀-₉]/g, c => SUB[c]);
  const out = new Set(); let m;
  while ((m = EL.exec(f))) out.add(m[1]);
  return [...out];
}
const items = new Map(); // key -> {n: label, k: [ключи поиска], p: [{h, t}]}
function add(label, pages, extraKeys = []) {
  const key = norm(label); if (!key) return;
  const it = items.get(key) || { n: label, k: new Set([key]), p: [] };
  extraKeys.forEach(x => it.k.add(norm(x)));
  pages.forEach(pg => { if (!it.p.some(x => x.h === pg.h)) it.p.push(pg); });
  items.set(key, it);
}
const P = (h, t) => ({ h, t });

// --- кислоты и основания: α-доли, титрование, буферы
Object.keys(V).filter(k => k.startsWith('Ka.')).forEach(k => {
  const f = k.slice(3), pages = [P('alpha.html?s=' + encodeURIComponent(k), 'α-доли'), P('titration.html', 'Кривые титрования')];
  if (['CH3COOH', 'HCOOH', 'HF', 'HNO2', 'HCN', 'H3PO4', 'H2PO4-', 'HPO42-', 'H2CO3', 'HCO3-'].includes(f)) pages.push(P('buffer.html', 'Буферные растворы'));
  add(f, pages);
});
Object.keys(V).filter(k => k.startsWith('Kb.')).forEach(k => {
  const f = k.slice(3), pages = [P('alpha.html?s=' + encodeURIComponent(k), 'α-доли'), P('titration.html', 'Кривые титрования')];
  if (f === 'NH3') pages.push(P('buffer.html', 'Буферные растворы'));
  add(f, pages);
});
// --- ПР: растворимость
const Sol = rq('../assets/solubility.js'); Sol.setRef(ref);
Sol.salts().forEach(s => {
  const pages = [P('solubility.html', 'Растворимость')];
  if (/^Ag[23]?(Cl|Br|I)$/.test(s.id)) pages.push(P('titration.html', 'Осадительное титрование'));
  add(s.id, pages);
});
['AgCl', 'AgBr', 'AgI'].forEach(x => { if (!items.has(norm(x))) add(x, [P('titration.html', 'Осадительное титрование'), P('solubility.html', 'Растворимость')]); });
// --- комплексы
const Cx = rq('../assets/complexes.js');
Cx.systems(ref).forEach(s => {
  const pages = [P('complexes.html?s=' + encodeURIComponent(s.id), 'Комплексы')];
  add(s.M + '-' + s.L, pages, [s.M, s.L, s.M + s.L]);
  s.forms.forEach(f => add(f, pages, [s.M]));
});
// --- Пурбе и Латимер
const Pb = rq('../assets/pourbaix.js'), Lt = rq('../assets/latimer.js'); Lt.setRef(ref);
Object.keys(Pb.ELEMENTS).forEach(el => {
  add(el, [P('pourbaix.html', 'Диаграммы Пурбе')], [Pb.ELEMENTS[el].name]);
  Pb.ELEMENTS[el].sp.forEach(s => add(s[0].replace(/\(г\)$/, ''), [P('pourbaix.html', 'Диаграммы Пурбе')], [el]));
});
Lt.elements().forEach(e => {
  const pages = [P('latimer.html', 'Латимер и Фрост')];
  add(e.id, pages, [e.name]);
  ['acid', 'base'].forEach(m => Lt.chain(e.id, m).forEach(c => add(c.id.replace(/\(г\)|\(aq\)|\(ж\)/, ''), pages, [e.id])));
});
// --- гальваника: ряд напряжений и потенциалы памятки
Object.keys(V).filter(k => k.startsWith('Eseries.')).forEach(k => { const el = k.split('.')[1]; add(el, [P('galvanic.html', 'Гальванические элементы')]); });
Object.keys(V).filter(k => k.startsWith('E.')).forEach(k => elements(V[k].name || '').forEach(el => { if (el !== 'E' && el !== 'H') add(el, [P('galvanic.html', 'Гальванические элементы')]); }));
// --- Эллингем
const El = rq('../assets/ellingham.js'); El.setRef && El.setRef(ref);
(El.lines ? El.lines() : []).forEach(l => {
  const pages = [P('ellingham.html', 'Эллингем')];
  const lab = l.label || l.id;
  add(l.id.split('/')[0], pages, [lab]);
});
// --- равновесия / термодинамика
Object.keys(V).filter(k => k.startsWith('eq.') || k.startsWith('thermo.')).forEach(k => {
  add(k.split('.').slice(2).join('.'), [P('equilibrium.html', 'Равновесия (ΔG)')]);
});
// --- кристаллы
JSON.parse(rd('data/crystals.json')).structures.forEach(s => add(s.formula || s.id, [P('crystals.html?s=' + encodeURIComponent(s.id), 'Кристаллы')], [s.name, s.id]));
// --- фазы
['H2O', 'CO2', 'S', 'C', 'I2', 'N2', 'Pb', 'Sn', 'Bi', 'Cd'].forEach(x => add(x, [P('phase.html', 'Фазовые диаграммы')]));
// --- нуклиды
Object.keys(V).filter(k => k.startsWith('nuc.')).forEach(k => { const iso = k.split('.')[1]; add(iso, [P('nuclides.html', 'Нуклиды')], [iso.replace(/\d+$/, '')]); });
// --- орбитали: молекулы МО
Object.keys(V).filter(k => k.startsWith('mo.d.')).forEach(k => add(k.slice(5), [P('orbitals.html', 'Орбитали')]));

// элементы: страница получает элемент, если есть вещество с этим элементом
const els = new Map();
for (const it of items.values()) elements(it.n).forEach(e => { const s = els.get(e) || new Set(); it.p.forEach(pg => s.add(JSON.stringify(pg))); els.set(e, s); });
const out = {
  _doc: 'Создано tools/gen-search-index.mjs. items: n — подпись, k — ключи поиска (нормализованные), p — страницы [{h, t}], e — элементы в формуле.',
  items: [...items.values()].map(it => ({ n: it.n, k: [...it.k], p: it.p, e: elements(it.n) })).filter(it => it.p.length),
  elements: Object.fromEntries([...els.entries()].map(([e, s]) => [e, [...s].map(x => JSON.parse(x))]))
};
fs.writeFileSync(path.join(root, 'content/search-index.json'), JSON.stringify(out) + '\n');
console.log('search-index: веществ', out.items.length, ', элементов', Object.keys(out.elements).length);
