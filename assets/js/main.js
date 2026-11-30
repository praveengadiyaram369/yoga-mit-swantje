/* Yoga mit Swantje – kleine, abhängigkeitsfreie Interaktionen */
(function () {
  'use strict';
  var root = document.documentElement;
  root.classList.remove('no-js');
  root.classList.add('js');

  /* --- Navigation: Hintergrund beim Scrollen --- */
  var nav = document.getElementById('nav');
  function onScroll() { if (nav) nav.classList.toggle('scrolled', window.scrollY > 10); }
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  /* --- Mobiles Menü --- */
  var burger = document.getElementById('burger');
  var menu = document.getElementById('menu');
  if (burger && menu) {
    var setMenu = function (open) {
      menu.classList.toggle('open', open);
      document.body.classList.toggle('menu-open', open);
      burger.setAttribute('aria-expanded', String(open));
      burger.setAttribute('aria-label', open ? 'Menü schließen' : 'Menü öffnen');
    };
    burger.addEventListener('click', function () { setMenu(!menu.classList.contains('open')); });
    menu.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setMenu(false); });
  }

  /* --- Aktiver Menüpunkt --- */
  var links = document.querySelectorAll('.nav-links a[href^="#"]:not(.btn)');
  if ('IntersectionObserver' in window && links.length) {
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        links.forEach(function (a) { a.classList.toggle('active', a.getAttribute('href') === '#' + en.target.id); });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    links.forEach(function (a) { var s = document.querySelector(a.getAttribute('href')); if (s) spy.observe(s); });
  }

  /* --- Einblenden beim Scrollen (.reveal / .reveal-stagger) --- */
  var revealEls = document.querySelectorAll('.reveal, .reveal-stagger');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        en.target.classList.add('in');
        io.unobserve(en.target);
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    revealEls.forEach(function (el) { io.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add('in'); });
  }

  /* --- E-Mail-Links (Spam-Schutz): Die Adresse steht nicht im HTML, sondern wird hier aus
         data-u (Name) + data-d (Domain) zusammengesetzt. Optional: data-subject = Betreff. --- */
  document.querySelectorAll('.js-mail').forEach(function (el) {
    var addr = el.getAttribute('data-u') + '@' + el.getAttribute('data-d');
    var subj = el.getAttribute('data-subject');
    el.href = 'mailto:' + addr + (subj ? '?subject=' + encodeURIComponent(subj) : '');
    if (el.textContent.indexOf('[at]') !== -1) el.textContent = addr;
  });

  /* --- Bearbeitungsmodus für Swantje: nur mit ?bearbeiten in der Adresse.
         Lädt bearbeiten.css + bearbeiten.js nach; normale Besucher laden davon nichts. --- */
  if (/[?&]bearbeiten(=|&|$)/.test(location.search)) {
    var me = document.currentScript || document.querySelector('script[src*="main.js"]');
    var base = me ? me.src.replace(/js\/main\.js.*$/, '') : 'assets/';
    var ver = me && me.src.indexOf('?') > -1 ? me.src.slice(me.src.indexOf('?')) : '';
    var css = document.createElement('link');
    css.rel = 'stylesheet'; css.href = base + 'css/bearbeiten.css' + ver;
    document.head.appendChild(css);
    var js = document.createElement('script');
    js.src = base + 'js/bearbeiten.js' + ver;
    document.body.appendChild(js);
    var robots = document.createElement('meta');
    robots.name = 'robots'; robots.content = 'noindex';
    document.head.appendChild(robots);
  }

  var y = document.getElementById('year');
  if (y) y.textContent = new Date().getFullYear();
})();
