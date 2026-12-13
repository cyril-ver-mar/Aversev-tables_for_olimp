// Генератор data/nuclides.json — карта нуклидов (основные состояния) из IAEA LiveChart (поля ground_states).
// Запуск: node tools/gen-nuclides.mjs [путь_к_csv]
// Если CSV не указан, скрипт скачивает https://nds.iaea.org/relnsd/v1/data?fields=ground_states&nuclides=all
// Источник: IAEA Nuclear Data Section, LiveChart of Nuclides (данные ENSDF/NUBASE); использовать с указанием источника.
import fs from 'node:fs';
const src = process.argv[2];
let text;
if (src) text = fs.readFileSync(src, 'utf8');
else text = await (await fetch('https://nds.iaea.org/relnsd/v1/data?fields=ground_states&nuclides=all')).text();

function parseCSV(t) {
  const rows = []; let row = [], f = '', q = false;
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (q) { if (c === '"') { if (t[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; }
    else if (c === '"') q = true;
    else if (c === ',') { row.push(f); f = ''; }
    else if (c === '\n') { row.push(f); rows.push(row); row = []; f = ''; }
    else if (c !== '\r') f += c;
  }
  if (f || row.length) { row.push(f); rows.push(row); }
  return rows;
}
const rows = parseCSV(text), hdr = rows[0], ix = {};
hdr.forEach((h, i) => { ix[h.trim()] = i; });
const UNIT = { ys: 1e-24, zs: 1e-21, as: 1e-18, ps: 1e-12, ns: 1e-9, us: 1e-6, ms: 1e-3, s: 1, m: 60, h: 3600, d: 86400, y: 31557600, Y: 31557600 };
const num = (s) => { if (s == null) return null; s = String(s).trim(); if (!s) return null; const v = parseFloat(s); return isFinite(v) ? v : null; };
const SYM = {};
const out = [];
let skipped = 0;
for (const r of rows.slice(1)) {
  if (r.length < 5) continue;
  const g = (k) => (r[ix[k]] ?? '').trim();
  const z = parseInt(g('z'), 10), n = parseInt(g('n'), 10), sym = g('symbol');
  if (!isFinite(z) || !isFinite(n) || z + n < 1) continue;
  const hl = g('half_life'), unit = g('unit_hl');
  let sec = num(g('half_life_sec'));
  const stable = /^stable$/i.test(hl) || hl === '';
  // ширина уровня в эВ/кэВ означает нестабильность относительно испускания частиц; пересчёт не делаем — такие нуклиды помечаем как «без периода»
  if (sec == null && hl && UNIT[unit] && num(hl) != null) sec = num(hl) * UNIT[unit];
  const decays = [];
  for (let k = 1; k <= 3; k++) {
    const m = g('decay_' + k); if (!m) continue;
    const p = num(g('decay_' + k + '_%'));
    decays.push([m, p == null ? null : Math.round(p * 1e4) / 1e4]);
  }
  const q = (k) => { const v = num(g(k)); return v == null ? null : Math.round(v); };
  // [Z, N, символ, период полураспада, c (null — стабилен/неизвестен), 1 — стабилен, текст периода, единица, распады, Qa, Qβ−, Q(EC) — кэВ]
  const stableFlag = /^stable$/i.test(hl) ? 1 : 0;
  out.push([z, n, sym, stableFlag ? null : (sec == null ? null : Number(sec.toPrecision(6))), stableFlag, stableFlag ? '' : hl, stableFlag ? '' : unit, decays, q('qa'), q('qbm'), q('qec')]);
}
out.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
const doc = {
  _source: { cite: 'IAEA Nuclear Data Section, LiveChart of Nuclides (https://nds.iaea.org/relnsd/v1/data?fields=ground_states&nuclides=all); данные основаны на ENSDF и NUBASE2020', license: 'данные МАГАТЭ для использования с указанием источника; см. https://nds.iaea.org/relnsd/vcharthtml/guide.html', retrieved: '2026-12-13', note: 'только основные состояния; периоды — в секундах; Q — в кэВ' },
  _fields: ['Z', 'N', 'символ', 'период полураспада, с', 'стабилен (1/0)', 'период как в источнике', 'единица', 'распады [[вид, %], …]', 'Qα, кэВ', 'Qβ−, кэВ', 'Q(EC), кэВ'],
  nuclides: out
};
fs.writeFileSync('data/nuclides.json', JSON.stringify(doc) + '\n');
console.log('нуклидов:', out.length, 'стабильных:', out.filter(o => o[4]).length, 'размер:', fs.statSync('data/nuclides.json').size, 'байт');
