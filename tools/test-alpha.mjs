#!/usr/bin/env node
// Проверка ядра α-долей: node tools/test-alpha.mjs
import { createRequire } from 'module';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const A = createRequire(import.meta.url)(path.join(root, 'assets/alpha.js'));
const ref = JSON.parse(fs.readFileSync(path.join(root, 'data/reference.json'), 'utf8')); A.setRef(ref);
let bad = 0;
const ok = (n, c, x = '') => { if (!c) bad++; console.log((c ? 'ok   ' : 'FAIL ') + n + (x !== '' ? ': ' + x : '')); };
const subs = A.substances(ref);
console.log(subs.map(s => s.name + '[' + s.K.length + '] ' + s.forms.join('/')).join(' | '));
ok('веществ: кислоты + 3 основания', subs.length >= 20, subs.length);
const ph = subs.filter(s => s.name === 'H₃PO₄')[0];
ok('H₃PO₄ трёхступенчатая', ph && ph.K.length === 3 && ph.forms.join(' ') === 'H₃PO₄ H₂PO₄⁻ HPO₄²⁻ PO₄³⁻', ph && ph.forms.join(' '));
let worst = 0;
subs.forEach(s => { for (let p = 0; p <= 14; p += 0.1) { const a = A.alphas(s.K, Math.pow(10, -p)); worst = Math.max(worst, Math.abs(a.reduce((x, y) => x + y, 0) - 1)); if (a.some(x => x < 0 || x > 1)) worst = 9; } });
ok('сумма долей = 1 для всех веществ, pH 0…14', worst < 1e-12, worst);
const K1 = [1.8e-5]; let a = A.alphas(K1, 1.8e-5); ok('одноосновная при pH = pKa: 0,5/0,5', Math.abs(a[0] - 0.5) < 1e-12);
a = A.alphas(ph.K, Math.pow(10, -Math.log10(1 / ph.K[0]))); ok('H₃PO₄ при pH = pKa1: α0 = α1', Math.abs(a[0] - a[1]) < 1e-9, a.map(x => x.toFixed(4)).join(' '));
console.log(bad ? 'ОШИБОК: ' + bad : 'всё в порядке'); process.exit(bad ? 1 : 0);
