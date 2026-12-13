#!/usr/bin/env node
// Вносит в data/reference.json числа для просмотрщика орбиталей (ключи orb.*, hyb.*, mo.*, huckel.*, cf.*).
// Остальные ключи не трогает. Запуск: node tools/gen-orbital-data.mjs
// verified:true только у значений, которые совпали с памятками (S-memo); остальное — для сверки коллегами.
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
const file = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'data', 'reference.json');
const ref = JSON.parse(fs.readFileSync(file, 'utf8'));
const PRE = ['orb.', 'hyb.', 'mo.', 'huckel.', 'cf.'];
for (const k of Object.keys(ref.values)) if (PRE.some(p => k.startsWith(p))) delete ref.values[k];
const add = (id, name, value, unit, source, note = '', verified = false) => { ref.values[id] = { name, value, unit, source, ...(note ? { note } : {}), verified }; };
ref.sources['S-codata'] = { cite: 'CODATA 2018: боровский радиус a0 = 0,529177210903 Å', url: 'https://physics.nist.gov/cgi-bin/cuu/Value?bohrrada0', license: 'открытые данные NIST' };
ref.sources['S-miessler'] = { cite: 'Miessler G.L., Fischer P.J., Tarr D.A. Inorganic Chemistry, 5th ed. — энергии потенциала орбиталей (табл. 5.2), диаграммы МО гомо- и гетероядерных двухатомных молекул, ЯТ-эффект', url: '', license: 'опубликованные данные; значения внесены по памяти, сверить' };
ref.sources['S-slater'] = { cite: 'Эффективные заряды ядра по правилам Слейтера (Slater J.C. Phys. Rev. 36 (1930) 57)', url: 'https://doi.org/10.1103/PhysRev.36.57', license: 'опубликованные данные' };
ref.sources['S-cccbdb'] = { cite: 'Равновесные длины связей: NIST CCCBDB / Huber K.P., Herzberg G. Constants of Diatomic Molecules; органика: Lide D.R. (ред.) CRC Handbook', url: 'https://cccbdb.nist.gov/', license: 'открытые данные NIST' };
ref.sources['S-pes'] = { cite: 'Энергии орбиталей HF и CO — вертикальные потенциалы ионизации из фотоэлектронных спектров (Turner D.W. et al. Molecular Photoelectron Spectroscopy, 1970), теорема Купманса', url: '', license: 'опубликованные данные; значения по памяти, сверить' };
ref.sources['S-figgis'] = { cite: 'Теория кристаллического поля: Figgis B.N., Hitchman M.A. Ligand Field Theory and Its Applications (2000); расщепление d-уровней в долях Δo', url: '', license: 'опубликованные данные; значения по памяти, сверить' };
ref.sources['S-illustr'] = { cite: 'Иллюстративные параметры, выбранные для наглядности рисунка (не расчёт и не справочная величина): схематические высоты уровней, коэффициенты ЛКАО, доля искажения', url: '', license: 'авторские параметры сайта' };
ref.sources['S-geom'] = { cite: 'Геометрические величины (углы, доли s/p/d), следуют из определения гибридизации', url: '', license: 'математика' };

add('orb.a0_A', 'Боровский радиус', 0.529177210903, 'Å', 'S-codata', 'пересчёт Å → a0 в МО: делим на это число');
// гибриды
const hyb = { sp: [[180], 50, 50, 0], sp2: [[120], 33.33, 66.67, 0], sp3: [[109.4712], 25, 75, 0], sp3d: [[90, 120], 20, 60, 20], sp3d2: [[90, 180], 16.67, 50, 33.33] };
for (const [k, [angs, s, p, d]] of Object.entries(hyb)) {
  angs.forEach((a, i) => add('hyb.' + k + '.angle' + (i + 1), 'Угол между гибридными орбиталями ' + k + (angs.length > 1 ? ' (' + (i + 1) + ')' : ''), a, '°', 'S-geom'));
  add('hyb.' + k + '.s', 'Доля s-характера в ' + k, s, '%', 'S-geom'); add('hyb.' + k + '.p', 'Доля p-характера в ' + k, p, '%', 'S-geom'); add('hyb.' + k + '.d', 'Доля d-характера в ' + k, d, '%', 'S-geom');
}
// расщепление d-уровней (в долях Δo; для тетраэдра в долях Δt)
add('cf.Dt_over_Do', 'Δt / Δo', 4 / 9, '', 'S-memo', 'Δt ≈ 4/9 Δo — совпадает с памяткой', true);
add('cf.oh.t2g', 'Октаэдр: энергия t2g', -0.4, 'Δo', 'S-figgis', 'относительно барицентра');
add('cf.oh.eg', 'Октаэдр: энергия eg', 0.6, 'Δo', 'S-figgis', 'относительно барицентра');
add('cf.td.e', 'Тетраэдр: энергия e', -0.6, 'Δt', 'S-figgis');
add('cf.td.t2', 'Тетраэдр: энергия t2', 0.4, 'Δt', 'S-figgis');
add('cf.sq.dsq', 'Квадрат: расстояние dx²−y² − dxy (Δsq)', 1.3, 'Δo', 'S-memo', 'в памятке Δsq ≈ 1,3Δo; в простой модели точечных зарядов получается около 1,0Δo — взято значение памятки', true);
const SQN = 'значение Figgis (dxy +0,228; dz² −0,428; xz,yz −0,514; x²−y² +1,228) сдвинуто на −0,06Δo, чтобы после замены расстояния x²−y²…xy на 1,3Δo (памятка) барицентр остался в нуле';
add('cf.sq.dxy', 'Квадрат: энергия dxy', 0.168, 'Δo', 'S-figgis', SQN);
add('cf.sq.dz2', 'Квадрат: энергия dz²', -0.488, 'Δo', 'S-figgis', SQN);
add('cf.sq.dxzyz', 'Квадрат: энергия dxz, dyz', -0.574, 'Δo', 'S-figgis', SQN);
add('cf.tet.d1max', 'Тетрагональное искажение: расщепление eg при максимальном искажении (δ1)', 0.4, 'Δo', 'S-illustr', 'ползунок 0…1 масштабирует эту величину');
add('cf.tet.d2_over_d1', 'Тетрагональное искажение: δ2 / δ1 (расщепление t2g к eg)', 0.25, '', 'S-illustr');
add('cf.tet.zlig', 'Тетрагональное искажение: смещение лигандов по оси z при максимуме', 0.2, 'доли длины связи', 'S-illustr', 'только для рисунка');
add('cf.bond_A', 'Длина связи металл–лиганд на рисунке', 2.0, 'Å', 'S-illustr');
// Хюккель
add('huckel.alpha_eV', 'α (кулоновский интеграл 2p C)', -10.66, 'эВ', 'S-miessler', 'энергия потенциала орбитали C 2p');
add('huckel.beta_eV', 'β (резонансный интеграл C–C)', -2.4, 'эВ', 'S-miessler', 'типичное «спектроскопическое» значение; термохимическое — около −0,8 эВ (−75 кДж/моль)');
[['ethylene', 'этилен', 1.339], ['allyl', 'аллил', 1.38], ['butadiene12', 'бутадиен C1=C2', 1.34], ['butadiene23', 'бутадиен C2–C3', 1.46], ['benzene', 'бензол', 1.397]].forEach(([k, n, v]) => add('huckel.dCC.' + k, 'Длина связи C–C: ' + n, v, 'Å', 'S-cccbdb'));
// двухатомные
const bl = { H2: 0.741, He2: 1.5, Li2: 2.673, Be2: 2.45, B2: 1.59, C2: 1.243, N2: 1.098, O2: 1.208, F2: 1.412, HF: 0.917, CO: 1.128 };
for (const [k, v] of Object.entries(bl)) add('mo.d.' + k, 'Длина связи ' + k, v, 'Å', k === 'He2' ? 'S-illustr' : 'S-cccbdb', k === 'He2' ? 'He₂ в основном состоянии не связан; расстояние взято только для рисунка' : '');
const ze = { H: 1.0, He: 1.7, Li: 1.3, Be: 1.95, B: 2.6, C: 3.25, N: 3.9, O: 4.55, F: 5.2 };
for (const [k, v] of Object.entries(ze)) add('mo.zeff.' + k, 'Эффективный заряд ядра по Слейтеру для валентных АО ' + k, v, '', 'S-slater');
const voie = { H: [-13.61], C: [-19.43, -10.66], N: [-25.56, -13.18], O: [-32.38, -15.85], F: [-40.17, -18.65] };
for (const [k, v] of Object.entries(voie)) { add('mo.ao.' + k + '.1s_or_2s', 'Энергия потенциала орбитали ' + k + (k === 'H' ? ' 1s' : ' 2s'), v[0], 'эВ', 'S-miessler'); if (v[1]) add('mo.ao.' + k + '.2p', 'Энергия потенциала орбитали ' + k + ' 2p', v[1], 'эВ', 'S-miessler'); }
add('mo.mix.lambda', 'Доля s–p смешивания в σ-МО', 0.25, '', 'S-illustr', 'амплитуда смешивания для рисунка');
add('mo.ext.k', 'Размер области расчёта МО (в единицах n/Zeff)', 6, '', 'S-illustr');
add('mo.iso.frac', 'Уровень изоповерхности МО (доля максимума |ψ|)', 0.12, '', 'S-illustr');
// схематические уровни гомоядерных
const L = (set, k, v) => add('mo.lev.' + set + '.' + k, 'Схематический уровень ' + k + (set === 'mix' ? ' (с s–p смешиванием)' : set === 'nomix' ? ' (без смешивания)' : ''), v, 'усл. ед.', 'S-illustr', 'высота на схеме; не расчёт');
L('1s', 'sigma1s', 2.0); L('1s', 'sigma1sstar', 7.0);
Object.entries({ sigma2s: 1.0, sigma2sstar: 3.0, pi2p: 5.0, sigma2p: 4.2, pi2pstar: 6.6, sigma2pstar: 8.0 }).forEach(([k, v]) => L('nomix', k, v));
Object.entries({ sigma2s: 1.0, sigma2sstar: 3.0, pi2p: 4.2, sigma2p: 5.0, pi2pstar: 6.6, sigma2pstar: 8.0 }).forEach(([k, v]) => L('mix', k, v));
L('ao', '1s', 4.5); L('ao', '2s', 2.0); L('ao', '2p', 5.8);
// HF и CO: энергии (эВ) и коэффициенты ЛКАО (иллюстративные). Атом 1 — тяжёлый, на z<0, водород/второй атом — на z>0
const lev = (m, k, E, src, note) => add('mo.' + m + '.E.' + k, m + ': энергия МО ' + k, E, 'эВ', src, note);
lev('HF', '1sigma', -39.6, 'S-pes'); lev('HF', '2sigma', -19.9, 'S-pes'); lev('HF', '1pi', -16.1, 'S-pes'); lev('HF', '3sigmastar', -4.0, 'S-illustr', 'вакантная МО — схематически');
lev('CO', '3sigma', -38.3, 'S-pes'); lev('CO', '4sigma', -19.7, 'S-pes'); lev('CO', '1pi', -16.9, 'S-pes'); lev('CO', '5sigma', -14.0, 'S-pes'); lev('CO', '2pistar', -5.0, 'S-illustr', 'вакантная МО — схематически'); lev('CO', '6sigmastar', 0.0, 'S-illustr', 'вакантная МО — схематически');
const C = (m, mo, ao, v) => add('mo.' + m + '.c.' + mo + '.' + ao, m + ': коэффициент ' + ao + ' в МО ' + mo, v, '', 'S-illustr', 'ЛКАО-коэффициент для рисунка');
// HF: F (2s, 2pz, 2px, 2py) и H (1s)
C('HF', '1sigma', 'F2s', 0.95); C('HF', '1sigma', 'F2pz', 0.2); C('HF', '1sigma', 'H1s', 0.1);
C('HF', '2sigma', 'F2s', -0.25); C('HF', '2sigma', 'F2pz', 0.75); C('HF', '2sigma', 'H1s', 0.45);
C('HF', '1pi', 'F2px', 1.0);
C('HF', '3sigmastar', 'F2s', 0.2); C('HF', '3sigmastar', 'F2pz', -0.6); C('HF', '3sigmastar', 'H1s', 0.95);
// CO: C (атом 1, z<0) и O (атом 2, z>0)
C('CO', '3sigma', 'C2s', 0.35); C('CO', '3sigma', 'O2s', 0.85); C('CO', '3sigma', 'O2pz', -0.15);
C('CO', '4sigma', 'C2s', 0.75); C('CO', '4sigma', 'O2s', -0.5); C('CO', '4sigma', 'C2pz', 0.25); C('CO', '4sigma', 'O2pz', 0.2);
C('CO', '1pi', 'C2px', 0.55); C('CO', '1pi', 'O2px', 0.8);
C('CO', '5sigma', 'C2s', 0.55); C('CO', '5sigma', 'C2pz', -0.55); C('CO', '5sigma', 'O2s', 0.25); C('CO', '5sigma', 'O2pz', 0.2);
C('CO', '2pistar', 'C2px', 0.85); C('CO', '2pistar', 'O2px', -0.65);
C('CO', '6sigmastar', 'C2s', 0.6); C('CO', '6sigmastar', 'C2pz', 0.55); C('CO', '6sigmastar', 'O2s', -0.5); C('CO', '6sigmastar', 'O2pz', -0.4);
const one = o => '{' + Object.keys(o).map(k => JSON.stringify(k) + ':' + JSON.stringify(o[k])).join(',') + '}';
const block = o => '{\n' + Object.keys(o).map(k => ' ' + JSON.stringify(k) + ': ' + one(o[k])).join(',\n') + '\n}';
fs.writeFileSync(file, '{\n"_format": ' + JSON.stringify(ref._format) + ',\n"sources": ' + block(ref.sources) + ',\n"values": ' + block(ref.values) + '\n}\n');
console.log('значений: ' + Object.keys(ref.values).length + ', orbitals-ключей: ' + Object.keys(ref.values).filter(k => PRE.some(p => k.startsWith(p))).length);
