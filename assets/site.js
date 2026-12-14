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


  // Тема оформления: «как в системе» (без атрибута) → светлая → тёмная. Атрибут data-theme на <html>
  // ставит заранее маленький inline-скрипт в <head> страницы (без мигания), здесь — кнопка и событие themechange.
  var TKEY = 'olymp-theme', TM = ['auto', 'light', 'dark'];
  var TICON = { auto: '◐', light: '☀', dark: '☾' };
  var TNAME = { auto: 'как в системе', light: 'светлая', dark: 'тёмная' };
  var mqD = window.matchMedia ? matchMedia('(prefers-color-scheme: dark)') : null;
  function tmode() { var t = null; try { t = localStorage.getItem(TKEY); } catch (e) {} return t === 'light' || t === 'dark' ? t : 'auto'; }
  function isDark() { var m = tmode(); return m === 'dark' || (m === 'auto' && !!(mqD && mqD.matches)); }
  function applyTheme(fire) {
    var m = tmode(), h = document.documentElement;
    if (m === 'auto') h.removeAttribute('data-theme'); else h.setAttribute('data-theme', m);
    var b = document.querySelector('.themebtn');
    if (b) {
      var nx = TM[(TM.indexOf(m) + 1) % 3], lab = 'Тема: ' + TNAME[m] + '. Переключить на «' + TNAME[nx] + '»';
      b.textContent = TICON[m]; b.setAttribute('aria-label', lab); b.title = lab;
    }
    if (fire) document.dispatchEvent(new CustomEvent('themechange', { detail: { mode: m, dark: isDark() } }));
  }
  function setTheme(m) {
    try { if (m === 'auto') localStorage.removeItem(TKEY); else localStorage.setItem(TKEY, m); } catch (e) {}
    applyTheme(true);
  }
  SITE.isDark = isDark;
  SITE.theme = tmode;
  SITE.setTheme = setTheme;
  if (mqD) { var onMq = function () { if (tmode() === 'auto') applyTheme(true); }; if (mqD.addEventListener) mqD.addEventListener('change', onMq); else if (mqD.addListener) mqD.addListener(onMq); }
  window.addEventListener('storage', function (e) { if (e.key === TKEY) applyTheme(true); });
  function buildTheme(top) {
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'themebtn';
    top.appendChild(b);
    b.onclick = function () { setTheme(TM[(TM.indexOf(tmode()) + 1) % 3]); };
    applyTheme(false);
  }

  // Графики Chart.js: цвета осей и подписей, взятые из темы при создании, обновляем при смене темы.
  function syncCharts() {
    if (typeof Chart === 'undefined' || !Chart.instances) return;
    var d = isDark(), brd = d ? 'rgba(201,210,227,0.25)' : 'rgba(0,0,0,0.1)';
    var ink = getComputedStyle(document.body).color;
    Chart.defaults.color = d ? '#c9d2e3' : '#666'; Chart.defaults.borderColor = brd;
    Object.keys(Chart.instances).forEach(function (k) {
      var ch = Chart.instances[k];
      try {
        ch.options.color = ink; ch.options.borderColor = brd;
        var sc = ch.options.scales || {};
        Object.keys(sc).forEach(function (id) {
          var a = sc[id]; if (!a) return;
          if (a.ticks) a.ticks.color = ink;
          if (a.title) a.title.color = ink;
          if (a.grid && typeof a.grid.color === 'string' && /201, ?210, ?227|0, ?0, ?0, ?0\.1/.test(a.grid.color)) a.grid.color = brd;
        });
        if (ch.options.plugins && ch.options.plugins.legend && ch.options.plugins.legend.labels) ch.options.plugins.legend.labels.color = ink;
        ch.update('none');
      } catch (e) { /* график уже уничтожен */ }
    });
  }
  document.addEventListener('themechange', syncCharts);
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
    buildTheme(top);
    window.SITE.json('content/sections.json').then(function (d) { buildNav(top, d); window.SITE.sections = d; document.dispatchEvent(new CustomEvent('sections-ready')); }).catch(function () {});
  });
})();
