#!/usr/bin/env node
// Считает критические значения для статистики (t Стьюдента, Граббс) и вносит их с табличными Q Дина–Дикси
// в data/reference.json (ключи stat.*). Остальные ключи не трогает.
// Формулы: t — обратная функция распределения Стьюдента (неполная бета-функция, бисекция);
// Граббс (двусторонний): G = (n-1)/sqrt(n) * sqrt(t^2 / (n-2+t^2)), t = t(alpha/(2n), n-2).
// Запуск: node tools/gen-stat-tables.mjs
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
const file = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'data', 'reference.json');
const ref = JSON.parse(fs.readFileSync(file, 'utf8'));

function lgamma(x) { const c = [76.18009172947146, -86.50532032941677, 24.01409824083091, -1.231739572450155, 0.1208650973866179e-2, -0.5395239384953e-5]; let y = x, t = x + 5.5; t -= (x + 0.5) * Math.log(t); let s = 1.000000000190015; for (const k of c) s += k / ++y; return -t + Math.log(2.5066282746310005 * s / x); }
function betacf(a, b, x) { const EPS = 3e-16, FP = 1e-300; let qab = a + b, qap = a + 1, qam = a - 1, c = 1, d = 1 - qab * x / qap; if (Math.abs(d) < FP) d = FP; d = 1 / d; let h = d; for (let m = 1; m <= 500; m++) { const m2 = 2 * m; let aa = m * (b - m) * x / ((qam + m2) * (a + m2)); d = 1 + aa * d; if (Math.abs(d) < FP) d = FP; c = 1 + aa / c; if (Math.abs(c) < FP) c = FP; d = 1 / d; h *= d * c; aa = -(a + m) * (qab + m) * x / ((a + m2) * (qap + m2)); d = 1 + aa * d; if (Math.abs(d) < FP) d = FP; c = 1 + aa / c; if (Math.abs(c) < FP) c = FP; d = 1 / d; const del = d * c; h *= del; if (Math.abs(del - 1) < EPS) break; } return h; }
function ibeta(a, b, x) { if (x <= 0) return 0; if (x >= 1) return 1; const bt = Math.exp(lgamma(a + b) - lgamma(a) - lgamma(b) + a * Math.log(x) + b * Math.log(1 - x)); return x < (a + 1) / (a + b + 2) ? bt * betacf(a, b, x) / a : 1 - bt * betacf(b, a, 1 - x) / b; }
// хвост P(T > t) для t >= 0
function tail(t, df) { return 0.5 * ibeta(df / 2, 0.5, df / (df + t * t)); }
function tq(p, df) { let lo = 0, hi = 1e4; for (let i = 0; i < 200; i++) { const m = (lo + hi) / 2; if (tail(m, df) > p) lo = m; else hi = m; } return (lo + hi) / 2; }
const r3 = x => Math.round(x * 1000) / 1000, r4 = x => Math.round(x * 10000) / 10000;

for (const k of Object.keys(ref.values)) if (k.startsWith('stat.')) delete ref.values[k];
const add = (id, name, value, unit, note) => { ref.values[id] = { name, value, unit, source: 'S-stat', note, verified: false }; };
const dfs = []; for (let i = 1; i <= 30; i++) dfs.push(i); dfs.push(40, 60, 120, 1e7);
for (const P of [90, 95, 99]) for (const df of dfs) {
  const v = tq((1 - P / 100) / 2, df), tag = df === 1e7 ? 'inf' : String(df);
  add('stat.t.p' + P + '.df' + tag, 't Стьюдента, двусторонний, P = ' + P + ' %, f = ' + (df === 1e7 ? '∞' : df), r3(v), '', 'рассчитано tools/gen-stat-tables.mjs; сверить с таблицей');
}
const Q = { 90: [0.941, 0.765, 0.642, 0.560, 0.507, 0.468, 0.437, 0.412], 95: [0.970, 0.829, 0.710, 0.625, 0.568, 0.526, 0.493, 0.466], 99: [0.994, 0.926, 0.821, 0.740, 0.680, 0.634, 0.598, 0.568] };
for (const P of [90, 95, 99]) Q[P].forEach((v, i) => add('stat.q.p' + P + '.n' + (i + 3), 'Q-критерий Дина–Дикси, P = ' + P + ' %, n = ' + (i + 3), v, '', 'табличное значение (r10), ввести вручную, сверить'));
for (const P of [95, 99]) for (let n = 3; n <= 15; n++) {
  const a = 1 - P / 100, t = tq(a / (2 * n), n - 2), G = (n - 1) / Math.sqrt(n) * Math.sqrt(t * t / (n - 2 + t * t));
  add('stat.g.p' + P + '.n' + n, 'Критерий Граббса (двусторонний), P = ' + P + ' %, n = ' + n, r4(G), '', 'рассчитано tools/gen-stat-tables.mjs; сверить с таблицей');
}
ref.sources['S-stat'] = { cite: 'Критические значения: t Стьюдента и Граббс — расчёт по определению (tools/gen-stat-tables.mjs); Q Дина–Дикси — стандартная таблица (Dean R.B., Dixon W.J. Anal. Chem. 23 (1951) 636; Rorabacher D.B. Anal. Chem. 63 (1991) 139). Памятки авторов этих таблиц не содержат', url: 'https://doi.org/10.1021/ac60052a025', license: 'математические величины / опубликованные таблицы' };
// формат: одна запись — одна строка (удобно сверять и смотреть изменения в git)
const one = o => '{' + Object.keys(o).map(k => JSON.stringify(k) + ':' + JSON.stringify(o[k])).join(',') + '}';
const block = o => '{\n' + Object.keys(o).map(k => ' ' + JSON.stringify(k) + ': ' + one(o[k])).join(',\n') + '\n}';
const head = { _format: ref._format };
fs.writeFileSync(file, '{\n"_format": ' + JSON.stringify(ref._format) + ',\n"sources": ' + block(ref.sources) + ',\n"values": ' + block(ref.values) + '\n}\n');
const g = id => ref.values[id].value;
console.log('t95 df5', g('stat.t.p95.df5'), '(2.571); t95 df10', g('stat.t.p95.df10'), '(2.228); t99 df3', g('stat.t.p99.df3'), '(5.841); G95 n10', g('stat.g.p95.n10'), '(2.2904); G95 n5', g('stat.g.p95.n5'), '(1.7150)');
