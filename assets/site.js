/* Общие мелочи: версия ресурсов (чтобы телефон не держал старые данные) и загрузка JSON. */
(function () {
  'use strict';
  var s = document.currentScript, m = s && s.src.match(/[?&]v=([^&#]+)/);
  window.SITE = {
    ver: m ? m[1] : '',
    json: function (p) {
      var u = p + (this.ver ? '?v=' + this.ver : '');
      return fetch(u).then(function (r) { if (!r.ok) throw new Error(p + ': HTTP ' + r.status); return r.json(); });
    }
  };

  // Общая навигация: кнопка «Разделы» в шапке, список из content/sections.json, поиск.
  var GROUPS = [
    ['structure', 'Строение вещества', ['3d']],
    ['thermo', 'Термодинамика и равновесия', ['gibbs', 'phase', 'ellingham', 'kinetics']],
    ['solutions', 'Растворы', ['alpha', 'buffer', 'titration', 'solubility', 'complex']],
    ['electro', 'Электрохимия', ['pourbaix', 'latimer', 'galvanic']],
    ['nuclear', 'Ядерная химия', ['isotopes']],
    ['stats', 'Статистика', ['stats']]
  ];
  function page() { var f = location.pathname.split('/').pop(); return f || 'index.html'; }
  function buildNav(top, d) {
    var home = page() === 'index.html';
    var btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'navbtn'; btn.setAttribute('aria-expanded', 'false'); btn.setAttribute('aria-controls', 'sitenav');
    btn.innerHTML = '<span aria-hidden="true">☰</span> <span class="navtxt">Разделы</span>'; btn.setAttribute('aria-label', 'Разделы');
    top.appendChild(btn);
    var nav = document.createElement('nav');
    nav.id = 'sitenav'; nav.className = 'sitenav'; nav.hidden = true; nav.setAttribute('aria-label', 'Разделы справочника');
    var byId = {}; d.sections.forEach(function (s) { byId[s.id] = s; });
    var used = {};
    var h = '<div class="navsearch"><label for="navq" class="vh">Поиск по веществу или элементу</label><input id="navq" type="search" placeholder="Поиск: Fe, NH3, AgCl…" autocomplete="off"></div>';
    h += '<a class="navhome" href="./">⌂ Главная страница</a>';
    GROUPS.forEach(function (g) {
      var ss = g[2].map(function (id) { return byId[id]; }).filter(Boolean);
      if (!ss.length) return;
      h += '<div class="navgrp g-' + g[0] + '"><div class="navgt">' + g[1] + '</div>';
      ss.forEach(function (s) { used[s.id] = 1; s.links.forEach(function (l) { h += '<a href="' + l.href + '"' + (l.href === page() ? ' aria-current="page"' : '') + '>' + (s.links.length > 1 ? l.title : s.title) + (s.links.length > 1 ? '' : '') + '</a>'; }); });
      h += '</div>';
    });
    var rest = d.sections.filter(function (s) { return !used[s.id]; });
    if (rest.length) { h += '<div class="navgrp"><div class="navgt">Другое</div>' + rest.map(function (s) { return s.links.map(function (l) { return '<a href="' + l.href + '">' + l.title + '</a>'; }).join(''); }).join('') + '</div>'; }
    nav.innerHTML = h;
    top.insertAdjacentElement('afterend', nav);
    function setOpen(o) { nav.hidden = !o; btn.setAttribute('aria-expanded', o ? 'true' : 'false'); if (o) nav.querySelector('#navq').focus(); }
    btn.onclick = function () { setOpen(nav.hidden); };
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !nav.hidden) { setOpen(false); btn.focus(); } });
    nav.querySelector('#navq').addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && this.value.trim()) location.href = './?q=' + encodeURIComponent(this.value.trim()) + '#search';
    });
    void home;
  }
  document.addEventListener('DOMContentLoaded', function () {
    var top = document.querySelector('header.top'); if (!top) return;
    window.SITE.json('content/sections.json').then(function (d) { buildNav(top, d); window.SITE.sections = d; document.dispatchEvent(new CustomEvent('sections-ready')); }).catch(function () {});
  });
})();
