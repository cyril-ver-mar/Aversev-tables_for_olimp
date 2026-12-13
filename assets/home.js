(function () {
  'use strict';
  function el(t, c, h) { var e = document.createElement(t); if (c) e.className = c; if (h != null) e.innerHTML = h; return e; }
  SITE.json('content/sections.json').then(function (d) {
    var ul = document.getElementById('cards');
    ul.innerHTML = '';
    d.sections.forEach(function (s, i) {
      var soon = s.status !== 'ready';
      var li = el('li', 'card' + (soon ? ' soon' : ''));
      li.appendChild(el('h2', '', '<span class="num">' + (i + 1) + '.</span> ' + s.title + (soon ? '<span class="badge">скоро</span>' : '<span class="badge ok">готово</span>')));
      li.appendChild(el('p', '', s.summary));
      if (!soon) {
        var go = el('div', 'go');
        s.links.forEach(function (l) { var a = el('a', 'btn', l.title); a.href = l.href; go.appendChild(a); });
        li.appendChild(go);
      }
      ul.appendChild(li);
    });
  }).catch(function (e) {
    document.getElementById('cards').innerHTML = '<li class="card"><p class="warn">Не удалось загрузить список разделов: ' + e.message + '</p></li>';
  });
})();
