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
})();
