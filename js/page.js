/* kleverkuche.com product pages: the menu on a phone, the nav hiding as you scroll down */
(function () {
  'use strict';
  var nav = document.getElementById('nav'), burger = document.querySelector('.burger'), last = 0;
  if (burger) burger.addEventListener('click', function () { var o = !nav.classList.contains('open'); nav.classList.toggle('open', o); burger.setAttribute('aria-expanded', String(o)); });
  addEventListener('scroll', function () { var y = scrollY; nav.classList.toggle('hide', y > last && y > 400 && !nav.classList.contains('open')); last = y; }, { passive: true });
})();
