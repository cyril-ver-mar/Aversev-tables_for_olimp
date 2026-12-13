/* Общий тренажёр для страниц справочника (по образцу тренажёра в titration.html).
   OlTrainer.create({ mount, title, gen, rng }) — вставляет карточку: условие, поле ответа, «Проверить», «Показать решение», «Следующая задача».
   gen(rng) возвращает задачу:
     { text: HTML условия,
       fields: [{ label, answer, tol | rel, abs, unit, digits }]   — числовые ответы,
       choices: { label, options: [..], answer: индекс }           — или выбор варианта,
       solution: HTML решения }
   Проверка: |ответ − точный| ≤ tol (или rel·|точный| + abs). Ядро без DOM доступно в node: rng, parseNum, judge, checkTask. */
(function (root) {
  'use strict';
  function mulberry32(seed) {
    var a = seed >>> 0;
    return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  }
  function helpers(rng) {
    return {
      random: rng,
      int: function (a, b) { return a + Math.floor(rng() * (b - a + 1)); },
      pick: function (arr) { return arr[Math.floor(rng() * arr.length)]; },
      step: function (a, b, s) { var n = Math.round((b - a) / s); return +(a + s * Math.floor(rng() * (n + 1))).toFixed(6); }
    };
  }
  function parseNum(s) {
    s = String(s == null ? '' : s).trim().replace(/[\s\u00a0]/g, '').replace(/[−–—]/g, '-').replace(/,/g, '.').replace(/[·x×*]10\^?/i, 'e').replace(/10\^/i, 'e');
    s = s.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁻⁺]/g, function (c) { return '⁰¹²³⁴⁵⁶⁷⁸⁹⁻⁺'.indexOf(c) < 10 ? String('⁰¹²³⁴⁵⁶⁷⁸⁹⁻⁺'.indexOf(c)) : (c === '⁻' ? '-' : ''); });
    if (!/^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i.test(s)) return NaN;
    return parseFloat(s);
  }
  function tolOf(f) { return f.tol != null ? f.tol : (f.rel || 0) * Math.abs(f.answer) + (f.abs || 0); }
  function judge(field, value) {
    if (field.answer == null || !isFinite(field.answer)) return false;
    var a = typeof value === 'number' ? value : parseNum(value);
    return isFinite(a) && Math.abs(a - field.answer) <= tolOf(field) + 1e-12;
  }
  // values: массив строк/чисел (по полям) или индекс варианта
  function checkTask(task, values) {
    if (task.choices) return Number(values) === task.choices.answer;
    return task.fields.every(function (f, i) { return judge(f, values[i]); });
  }
  function solvable(task) {
    if (!task || !task.text || !task.solution) return false;
    if (task.choices) return task.choices.answer >= 0 && task.choices.answer < task.choices.options.length;
    return task.fields && task.fields.length > 0 && task.fields.every(function (f) { return isFinite(f.answer) && tolOf(f) > 0; });
  }
  function sciFmt(x) { var ex = Math.floor(Math.log10(Math.abs(x))), m = x / Math.pow(10, ex); return fnum(m, 3) + '·10' + String(ex).replace('-', '−').replace(/\d/g, function (d) { return '⁰¹²³⁴⁵⁶⁷⁸⁹'[+d]; }); }
  function fnum(x, d) { if (x == null || !isFinite(x)) return '—'; return x.toFixed(d == null ? 2 : d).replace('.', ',').replace('-', '−'); }

  function create(opt) {
    var doc = document, seed = new URLSearchParams(location.search).get('seed');
    var rng = helpers(seed != null && seed !== '' ? mulberry32(+seed || 1) : mulberry32((Math.random() * 4294967296) >>> 0));
    var mount = typeof opt.mount === 'string' ? doc.querySelector(opt.mount) : opt.mount;
    var sec = doc.createElement('section'); sec.className = 'card2 trainer'; sec.id = 'trainer';
    sec.innerHTML = '<h2>' + (opt.title || 'Тренажёр') + '</h2><div class="trtask" id="trTask"></div><div id="trFields"></div>' +
      '<div class="actions"><button type="button" class="btn" id="trCheck">Проверить</button><button type="button" class="btn alt" id="trSol">Показать решение</button><button type="button" class="btn alt" id="trNext">Следующая задача</button></div>' +
      '<p id="trRes" role="status"></p><div id="trSolution" class="trsol" hidden></div>';
    if (opt.before) opt.before.insertAdjacentElement('beforebegin', sec); else mount.appendChild(sec);
    var task = null, n = 0;
    function $(id) { return sec.querySelector('#' + id); }
    function next() {
      task = opt.gen(rng); n++;
      $('trTask').innerHTML = '<p class="hint">Задача ' + n + '</p>' + task.text;
      var h = '';
      if (task.choices) {
        h = '<fieldset class="trch"><legend>' + (task.choices.label || 'Выберите ответ') + '</legend>' + task.choices.options.map(function (o, i) { return '<label><input type="radio" name="trch" value="' + i + '"> ' + o + '</label>'; }).join('') + '</fieldset>';
      } else {
        h = task.fields.map(function (f, i) { return '<div class="kf"><label for="trAns' + i + '">' + f.label + (f.unit ? ', ' + f.unit : '') + '</label><input id="trAns' + i + '" class="trans" type="text" inputmode="decimal" autocomplete="off"></div>'; }).join('');
      }
      $('trFields').innerHTML = h;
      $('trRes').textContent = ''; $('trSolution').hidden = true;
    }
    function values() {
      if (task.choices) { var c = sec.querySelector('input[name=trch]:checked'); return c ? +c.value : -1; }
      return task.fields.map(function (f, i) { return $('trAns' + i).value; });
    }
    function showSol() { $('trSolution').innerHTML = task.solution; $('trSolution').hidden = false; }
    function check() {
      var v = values(), ok;
      if (task.choices) { if (v < 0) { $('trRes').textContent = 'Выберите вариант.'; return; } ok = checkTask(task, v); }
      else {
        var bad = task.fields.some(function (f, i) { return !isFinite(parseNum(v[i])); });
        if (bad) { $('trRes').textContent = 'Введите число (можно с запятой или в виде 1,2e-3).'; return; }
        ok = checkTask(task, v);
      }
      var right = task.choices ? task.choices.options[task.choices.answer] : task.fields.map(function (f) { return (task.fields.length > 1 ? f.label + ': ' : '') + (f.sci && (Math.abs(f.answer) < 1e-3 || Math.abs(f.answer) >= 1e4) ? sciFmt(f.answer) : fnum(f.answer, f.digits)) + (f.unit ? ' ' + f.unit : ''); }).join('; ');
      $('trRes').innerHTML = ok ? '<b class="ok">Верно!</b> Ответ: ' + right + '.' : '<b class="no">Пока неверно.</b> Правильный ответ: ' + right + '.';
      showSol();
    }
    $('trCheck').onclick = check; $('trSol').onclick = showSol; $('trNext').onclick = next;
    sec.addEventListener('keydown', function (e) { if (e.key === 'Enter' && e.target.classList.contains('trans')) { e.preventDefault(); check(); } });
    next();
    return { current: function () { return task; }, next: next, check: check };
  }
  var api = { create: create, mulberry32: mulberry32, helpers: helpers, parseNum: parseNum, judge: judge, checkTask: checkTask, solvable: solvable, fnum: fnum };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.OlTrainer = api;
})(typeof window !== 'undefined' ? window : this);
