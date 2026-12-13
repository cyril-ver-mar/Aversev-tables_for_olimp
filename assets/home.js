(function () {
  'use strict';
  var GROUPS = [
    ['structure', 'Строение вещества', '⬡', ['3d']],
    ['thermo', 'Термодинамика и равновесия', '♨', ['gibbs', 'phase', 'ellingham', 'kinetics']],
    ['solutions', 'Растворы', '⚗', ['alpha', 'buffer', 'titration', 'solubility', 'complex']],
    ['electro', 'Электрохимия', '⚡', ['pourbaix', 'latimer', 'galvanic']],
    ['nuclear', 'Ядерная химия', '☢', ['isotopes']],
    ['stats', 'Статистика', '📊', ['stats']]
  ];
  function el(t, c, h) { var e = document.createElement(t); if (c) e.className = c; if (h != null) e.innerHTML = h; return e; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function short(s) { s = String(s || ''); return s.length > 150 ? s.slice(0, 147).replace(/\s+\S*$/, '') + '…' : s; }

  function cards(d) {
    var box = document.getElementById('cards'), byId = {}, used = {};
    d.sections.forEach(function (s) { byId[s.id] = s; });
    box.innerHTML = '';
    function group(gid, title, icon, list) {
      if (!list.length) return;
      var sec = el('section', 'hgroup g-' + gid);
      sec.appendChild(el('h2', 'hgt', '<span class="gicon" aria-hidden="true">' + icon + '</span> ' + title));
      var ul = el('ul', 'cards');
      list.forEach(function (s) {
        used[s.id] = 1;
        var soon = s.status !== 'ready';
        var li = el('li', 'card hc' + (soon ? ' soon' : ''));
        var links = s.links.map(function (l) { return '<a class="hlink" href="' + esc(l.href) + '">' + esc(s.links.length > 1 ? l.title : s.title) + '</a>'; }).join('');
        li.innerHTML = '<div class="hicon" aria-hidden="true">' + icon + '</div><div class="hbody"><h3>' + links + (soon ? ' <span class="badge">скоро</span>' : '') + '</h3><p>' + esc(short(s.summary)) + '</p></div>';
        ul.appendChild(li);
      });
      sec.appendChild(ul); box.appendChild(sec);
    }
    GROUPS.forEach(function (g) { group(g[0], g[1], g[2], g[3].map(function (id) { return byId[id]; }).filter(Boolean)); });
    group('other', 'Другое', '•', d.sections.filter(function (s) { return !used[s.id] && !GROUPS.some(function (g) { return g[3].indexOf(s.id) >= 0; }); }));
  }

  // ---------- поиск ----------
  var SUB = { '₀': '0', '₁': '1', '₂': '2', '₃': '3', '₄': '4', '₅': '5', '₆': '6', '₇': '7', '₈': '8', '₉': '9' };
  function norm(s) { return String(s).replace(/[₀-₉]/g, function (c) { return SUB[c]; }).replace(/[⁺⁻()\[\]\s·*−]/g, '').toLowerCase(); }
  function search(idx, q) {
    var n = norm(q); if (!n) return null;
    var elSym = /^[A-Z][a-z]?$/.test(String(q).trim().replace(/[₀-₉]/g, '')) ? String(q).trim() : null;
    var exact = [], part = [], byEl = [];
    idx.items.forEach(function (it) {
      if (it.k.indexOf(n) >= 0 || norm(it.n) === n) exact.push(it);
      else if (it.k.some(function (k) { return k.indexOf(n) === 0; })) part.push(it);
      else if (elSym && it.e.indexOf(elSym) >= 0) byEl.push(it);
    });
    return { exact: exact, part: part, byEl: byEl, el: elSym };
  }
  window.OlSearch = { norm: norm, search: search };

  function renderResults(idx, q) {
    var out = document.getElementById('sres'), r = search(idx, q);
    if (!r) { out.innerHTML = ''; return; }
    function pagesOf(list) {
      var m = [], seen = {};
      list.forEach(function (it) {
        it.p.forEach(function (p) {
          var base = p.h.split('?')[0], key = base + '|' + p.t, x = seen[key];
          if (!x) { x = seen[key] = { h: p.h, t: p.t, names: [], exactLink: norm(decodeURIComponent(p.h)) .indexOf(norm(it.n)) >= 0 }; m.push(x); }
          if (x.names.indexOf(it.n) < 0 && x.names.length < 6) x.names.push(it.n);
        });
      });
      return m;
    }
    var h = '';
    var main = r.exact.length ? r.exact : [];
    if (main.length) {
      h += '<p class="srch-h">«' + esc(q) + '» встречается:</p><ul class="srlist">' + pagesOf(main).map(function (p) { return '<li><a href="' + esc(p.h) + '">' + esc(p.t) + '</a> <span class="srn">' + esc(p.names.join(', ')) + '</span></li>'; }).join('') + '</ul>';
    }
    if (r.el && idx.elements[r.el]) {
      var pg = idx.elements[r.el], seen = {};
      h += '<p class="srch-h">Элемент ' + esc(r.el) + ' — страницы, где встречаются его соединения:</p><ul class="srlist">' + pg.filter(function (p) { var k = p.h.split('?')[0] + p.t; if (seen[k]) return false; seen[k] = 1; return true; }).map(function (p) { return '<li><a href="' + esc(p.h) + '">' + esc(p.t) + '</a></li>'; }).join('') + '</ul>';
    }
    if (r.part.length) {
      h += '<p class="srch-h">' + (main.length ? 'Похожие' : 'Начинаются с «' + esc(q) + '»') + ':</p><ul class="srlist">' + r.part.slice(0, 30).map(function (it) { return '<li><b>' + esc(it.n) + '</b> — ' + it.p.map(function (p) { return '<a href="' + esc(p.h) + '">' + esc(p.t) + '</a>'; }).join(', ') + '</li>'; }).join('') + '</ul>';
    }
    if (r.byEl.length && !r.el) {}
    if (!h) h = '<p class="hint">Ничего не найдено. Попробуйте формулу, например Fe, NH3, AgCl.</p>';
    out.innerHTML = h;
  }
  function initSearch() {
    var inp = document.getElementById('sq'); if (!inp) return;
    SITE.json('content/search-index.json').then(function (idx) {
      inp.addEventListener('input', function () { renderResults(idx, inp.value); });
      var q = new URLSearchParams(location.search).get('q');
      if (q) { inp.value = q; renderResults(idx, q); document.getElementById('search').scrollIntoView(); }
    }).catch(function () { document.getElementById('sres').innerHTML = '<p class="warn">Поиск недоступен.</p>'; });
  }
  function start() {
    SITE.json('content/sections.json').then(cards).catch(function (e) { document.getElementById('cards').innerHTML = '<p class="warn">Не удалось загрузить список разделов: ' + esc(e.message) + '</p>'; });
    initSearch();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
