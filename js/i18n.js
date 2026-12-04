/* kleverkuche.com: the words the scripts write on the page, in the page's language. An English page: as written.
   An Amharic page loads js/am.js first (window.KK_AM = { "English": "Amharic" }). A pattern fills its {names}:
   T('{n} cabinets', { n: 3 }). A word not in the dictionary stays English (tools/build_site.py lists them). */
(function () {
  'use strict';
  var D = window.KK_AM || null;
  window.T = function (s, v) {
    var o = (D && Object.prototype.hasOwnProperty.call(D, s) && D[s]) || s;
    if (v) { Object.keys(v).forEach(function (k) { o = o.split('{' + k + '}').join(String(v[k])); }); }
    return o;
  };
  window.KK_LANG = D ? 'am' : 'en';
})();
