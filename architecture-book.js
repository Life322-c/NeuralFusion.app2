/* The Architecture of Human Thinking: landing page behaviour (/architecture-of-human-thinking).
   External file so the site's Content-Security-Policy needs no inline scripts. No dependencies.

   ===========================  CONFIGURATION  ===========================
   PAPERBACK_URL is the ONLY value to change when the paperback goes on sale.
   Paste the full https:// purchase link between the quotes and redeploy.
   While it is empty, the page shows a tidy "coming soon" state and no link.
   ====================================================================== */
(function () {
  'use strict';

  var PAPERBACK_URL = '';

  var doc = document;
  var layer = window.dataLayer = window.dataLayer || [];

  /* ---------- paperback: coming soon <-> live, driven by the single value above ---------- */
  function applyPaperback() {
    var url = (PAPERBACK_URL || '').replace(/^\s+|\s+$/g, '');
    var live = /^https:\/\/[^\s]+$/i.test(url);
    if (!live) return;
    var soon = doc.querySelectorAll('[data-pb="soon"]');
    var on = doc.querySelectorAll('[data-pb="live"]');
    var i;
    for (i = 0; i < soon.length; i++) soon[i].hidden = true;
    for (i = 0; i < on.length; i++) {
      on[i].hidden = false;
      if (on[i].tagName === 'A') on[i].setAttribute('href', url);
    }
  }

  /* ---------- analytics: Google Tag Manager data layer ----------
     Consent Mode lives in /gtm-init.js: analytics storage stays denied until the visitor accepts,
     and Do Not Track / Global Privacy Control are honoured there. These pushes carry no personal data.
     Outbound clicks are never prevented or delayed, so the Selar checkout is untouched. */
  function push(obj) { try { layer.push(obj); } catch (e) { /* analytics must never break the page */ } }

  doc.addEventListener('click', function (e) {
    var t = e.target && e.target.closest ? e.target.closest('[data-book-cta]') : null;
    if (!t) return;
    var kind = t.getAttribute('data-book-cta');
    var name = kind === 'ebook' ? 'ebook_cta_click' : kind === 'paperback' ? 'paperback_cta_click' : 'book_explore_click';
    push({
      event: name,
      book_title: 'The Architecture of Human Thinking',
      cta_location: t.getAttribute('data-where') || '',
      link_url: kind === 'explore' ? '' : (t.getAttribute('href') || '')
    });
  }, true);

  /* ---------- reveal on scroll, sticky mobile bar, section engagement ---------- */
  function revealAll() {
    var r = doc.querySelectorAll('.reveal');
    for (var i = 0; i < r.length; i++) r[i].classList.add('in');
  }

  function init() {
    applyPaperback();

    var reduce = false;
    try { reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { /* ignore */ }
    if (!('IntersectionObserver' in window)) { revealAll(); return; }

    try {
      var revealer = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) { en.target.classList.add('in'); revealer.unobserve(en.target); }
        });
      }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
      var els = doc.querySelectorAll('.reveal');
      var vh = window.innerHeight || 800;
      var i;
      /* anything already on screen stays visible; only then is the hidden start state switched on */
      for (i = 0; i < els.length; i++) {
        if (reduce || els[i].getBoundingClientRect().top < vh) els[i].classList.add('in');
      }
      doc.documentElement.classList.add('book-js');
      for (i = 0; i < els.length; i++) {
        if (!els[i].classList.contains('in')) revealer.observe(els[i]);
      }

      /* sticky "Get the ebook" bar on phones: after the hero, hidden while a purchase section is on screen */
      var bar = doc.getElementById('stickybuy');
      var hero = doc.querySelector('.hero');
      var buy = doc.getElementById('buy');
      var fin = doc.querySelector('.final');
      if (bar && hero) {
        doc.body.classList.add('has-sticky');
        var past = false, buying = false;
        var sync = function () { bar.classList.toggle('on', past && !buying); };
        new IntersectionObserver(function (en) { past = !en[0].isIntersecting; sync(); }).observe(hero);
        var seen = new IntersectionObserver(function (en) {
          en.forEach(function (x) { if (x.target === buy || x.target === fin) { x.target.__v = x.isIntersecting; } });
          buying = !!((buy && buy.__v) || (fin && fin.__v));
          sync();
        });
        if (buy) seen.observe(buy);
        if (fin) seen.observe(fin);
      }

      /* one lightweight engagement event per section, first time it is reached */
      var secs = doc.querySelectorAll('main section[id]');
      var sent = {};
      var eng = new IntersectionObserver(function (en) {
        en.forEach(function (x) {
          var id = x.target.id;
          if (x.isIntersecting && !sent[id]) {
            sent[id] = 1;
            push({ event: 'book_section_view', book_title: 'The Architecture of Human Thinking', section_id: id });
            eng.unobserve(x.target);
          }
        });
      }, { threshold: 0.35 });
      for (var j = 0; j < secs.length; j++) eng.observe(secs[j]);
    } catch (err) {
      revealAll();
    }
  }

  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', init); else init();
})();
