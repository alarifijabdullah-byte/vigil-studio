/* Vigil · page behaviour. Everything here works with touch and keyboard; the mouse only adds to it. */
(function () {
  'use strict';
  window.VIGIL_APP = true;
  var d = document, root = d.documentElement, V = window.VIGIL = window.VIGIL || {};
  var $ = function (s, p) { return (p || d).querySelector(s); }, $$ = function (s, p) { return [].slice.call((p || d).querySelectorAll(s)); };
  var motion = root.classList.contains('motion');
  var fine = matchMedia('(hover:hover) and (pointer:fine)').matches, narrow = matchMedia('(max-width:899px)');

  /* ---- menu ---- */
  var mb = $('.menu-btn'), menu = $('#menu');
  function setMenu(open) {
    menu.hidden = !open; mb.setAttribute('aria-expanded', open ? 'true' : 'false'); mb.setAttribute('aria-label', open ? mb.dataset.close : mb.dataset.open);
    d.body.style.overflow = open ? 'hidden' : '';
  }
  if (mb) {
    mb.addEventListener('click', function () { setMenu(menu.hidden); });
    menu.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
    d.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !menu.hidden) { setMenu(false); mb.focus(); } });
    matchMedia('(min-width:1100px)').addEventListener('change', function (e) { if (e.matches) setMenu(false); });
  }

  /* ---- services: rows open one at a time; over closed rows a picture follows the pointer ---- */
  var rows = $$('.svc'), peek = $('#svc-peek'), peekImgs = peek ? $$('img', peek) : [];
  function select(i, user) {
    var btn = i >= 0 ? $('.svc-btn', rows[i]) : null, y0 = btn ? btn.getBoundingClientRect().top : 0;
    rows.forEach(function (r, n) { var on = n === i; r.classList.toggle('open', on); $('.svc-btn', r).setAttribute('aria-expanded', on ? 'true' : 'false'); });
    V.active = i; if (peek) peek.classList.remove('on');
    if (!user) return;
    var refresh = function () { if (window.ScrollTrigger) window.ScrollTrigger.refresh(); };
    if (!btn) { setTimeout(refresh, 640); return; }
    /* while the panels change height the chosen row stays under the finger; if it sat under the header or low on the screen it glides to a clear place */
    var target = (y0 < 92 || y0 > innerHeight * .5) ? 104 : y0, t0 = performance.now(), dur = motion ? 620 : 0;
    (function hold(now) {
      var k = dur ? Math.min(1, Math.max(0, (now - t0) / dur)) : 1, want = y0 + (target - y0) * (1 - Math.pow(1 - k, 3)), dy = btn.getBoundingClientRect().top - want;
      if (Math.abs(dy) > .5) scrollTo({ top: scrollY + dy, behavior: 'instant' });
      if (k < 1) requestAnimationFrame(hold); else refresh();
    })(t0);
  }
  if (rows.length) {
    rows.forEach(function (r, i) { $('.svc-btn', r).addEventListener('click', function () { select(r.classList.contains('open') ? -1 : i, true); }); });
    select(0);
    if (peek && fine) {
      var px = 0, py = 0, tx = 0, ty = 0, raf = 0, shown = -1;
      var tick = function () { px += (tx - px) * .16; py += (ty - py) * .16; peek.style.transform = 'translate(' + px.toFixed(1) + 'px,' + py.toFixed(1) + 'px) rotate(' + ((tx - px) * .03).toFixed(2) + 'deg)'; raf = Math.abs(tx - px) + Math.abs(ty - py) > .3 ? requestAnimationFrame(tick) : 0; };
      rows.forEach(function (r, i) {
        var b = $('.svc-btn', r);
        b.addEventListener('pointermove', function (e) {
          if (narrow.matches || r.classList.contains('open')) { peek.classList.remove('on'); return; }
          var w = peek.offsetWidth, h = peek.offsetHeight;
          tx = Math.max(12, Math.min(innerWidth - w - 12, e.clientX - w / 2 + (root.dir === 'rtl' ? -1 : 1) * 190)); ty = Math.max(12, Math.min(innerHeight - h - 12, e.clientY - h / 2));
          if (shown !== i) { shown = i; peekImgs.forEach(function (im, n) { if (n === i && !im.src) im.src = im.dataset.src; im.classList.toggle('on', n === i); }); }
          if (!peek.classList.contains('on')) { px = tx; py = ty; peek.classList.add('on'); }
          if (!raf) raf = requestAnimationFrame(tick);
        });
        b.addEventListener('pointerleave', function () { peek.classList.remove('on'); });
      });
      addEventListener('scroll', function () { peek.classList.remove('on'); }, { passive: true });
    }
  }

  /* ---- work details ---- */
  $$('[data-dialog]').forEach(function (b) {
    var dlg = d.getElementById(b.dataset.dialog); if (!dlg || !dlg.showModal) return;
    b.addEventListener('click', function () { dlg.showModal(); dlg.scrollTop = 0; });
    dlg.addEventListener('close', function () { b.focus({ preventScroll: true }); });   /* focus goes back to the tile that opened it */
  });
  $$('dialog').forEach(function (dlg) {
    $$('[data-close]', dlg).forEach(function (x) { x.addEventListener('click', function () { dlg.close(); }); });
    dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
  });

  /* ---- reveals: lines rise out of their masks, then stay ---- */
  var hero = $('.hero'), top = $('#header'), wordsEl = $$('.state .w');
  if (hero && 'IntersectionObserver' in window) new IntersectionObserver(function (e) { top.classList.toggle('past', !e[0].isIntersecting); }, { rootMargin: '-35% 0px 0px 0px' }).observe(hero);
  else if (top) top.classList.add('past');
  if (hero) requestAnimationFrame(function () { requestAnimationFrame(function () { hero.classList.add('in'); }); });
  if (motion && 'IntersectionObserver' in window) {
    $$('.traits li,.steps li,.sec-sub,.con-sub,.contact .acts,.foot-tag,.svc').forEach(function (el, i) { el.classList.add('rv'); el.style.transitionDelay = (i % 4) * 80 + 'ms'; });
    var io = new IntersectionObserver(function (es) { es.forEach(function (x) { if (x.isIntersecting) { x.target.classList.add('in'); io.unobserve(x.target); } }); }, { rootMargin: '0px 0px -10% 0px', threshold: .1 });
    $$('.sec-head h2,.contact h2,.tile,.rv').forEach(function (el) { io.observe(el); });
  }

  /* ---- scroll-linked motion (GSAP): the opening hands over to the page; the statement lights up word by word ---- */
  function scrollFx() {
    var G = window.gsap, ST = window.ScrollTrigger;
    if (!motion || !G || !ST) { wordsEl.forEach(function (w) { w.classList.add('on'); }); return; }
    G.registerPlugin(ST);
    if (hero) {
      ST.create({ trigger: hero, start: 'top top', end: 'bottom top', onUpdate: function (s) { dispatchEvent(new CustomEvent('vigil:hero', { detail: s.progress })); } });
      G.to('.hero-copy', { yPercent: -22, opacity: 0, ease: 'none', scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom 40%', scrub: .4 } });
    }
    if (wordsEl.length) ST.create({ trigger: '.state', start: 'top 82%', end: 'bottom 48%', onUpdate: function (s) { var n = Math.round(s.progress * wordsEl.length); wordsEl.forEach(function (w, i) { w.classList.toggle('on', i < n); }); } });
    $$('.tile-img img').forEach(function (img) { G.fromTo(img, { yPercent: -5, scale: 1.1 }, { yPercent: 5, scale: 1.1, ease: 'none', scrollTrigger: { trigger: img.parentNode, start: 'top bottom', end: 'bottom top', scrub: .5 } }); });
    $$('.step-n').forEach(function (n, i) { G.fromTo(n, { yPercent: 28 }, { yPercent: 0, ease: 'none', scrollTrigger: { trigger: n, start: 'top 96%', end: 'top 55%', scrub: .5 + i * .1 } }); });
    addEventListener('load', function () { ST.refresh(); });
  }
  scrollFx();

  /* ---- the closing mark: letters give way to the pointer or a tap, the dot hops, everything springs back ---- */
  var sign = $('#sign');
  if (sign && motion && 'IntersectionObserver' in window) {
    var svg = $('svg', sign), sx = -999, sy = -999, sraf = 0, slast = 0, soff = 0;
    var parts = $$('.sg', sign).map(function (el, i) { var b = el.getBBox(), dot = el.classList.contains('sg-dot'); return { el: el, cx: b.x + b.width / 2, cy: b.y + b.height / 2, x: 0, y: dot ? -170 : 46 + i * 16, vx: 0, vy: 0, dot: dot }; });
    var place = function (p) { p.el.style.transform = 'translate(' + p.x.toFixed(2) + 'px,' + p.y.toFixed(2) + 'px) rotate(' + (p.dot ? 0 : p.x * .1).toFixed(2) + 'deg)'; };
    var at = function (e) { var r = svg.getBoundingClientRect(), vb = svg.viewBox.baseVal; sx = vb.x + (e.clientX - r.left) / r.width * vb.width; sy = vb.y + (e.clientY - r.top) / r.height * vb.height; };
    var tick = function (now) {
      var dt = Math.min(.033, (now - slast) / 1000 || .016), live = false; slast = now;
      parts.forEach(function (p) {
        var dx = p.cx + p.x - sx, dy = p.cy + p.y - sy, d = Math.sqrt(dx * dx + dy * dy), reach = 92, tx = 0, ty = 0;
        if (d < reach && d > .01) { var f = (1 - d / reach) * (p.dot ? 30 : 20); tx = dx / d * f; ty = dy / d * f; }
        var k = p.dot ? 170 : 130, c = p.dot ? 8.5 : 15;
        p.vx += ((tx - p.x) * k - p.vx * c) * dt; p.vy += ((ty - p.y) * k - p.vy * c) * dt; p.x += p.vx * dt; p.y += p.vy * dt; place(p);
        if (Math.abs(p.vx) + Math.abs(p.vy) > .4 || Math.abs(p.x - tx) + Math.abs(p.y - ty) > .08) live = true;
      });
      sraf = live ? requestAnimationFrame(tick) : 0;
    };
    var wake = function () { if (!sraf) { slast = performance.now(); sraf = requestAnimationFrame(tick); } };
    parts.forEach(place);
    var sio = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { sign.classList.add('in'); wake(); sio.disconnect(); } }, { threshold: .35 });
    sio.observe(sign);
    sign.addEventListener('pointermove', function (e) { if (e.pointerType === 'mouse') { at(e); wake(); } }, { passive: true });
    sign.addEventListener('pointerleave', function () { sx = sy = -999; wake(); });
    sign.addEventListener('pointerdown', function (e) {
      at(e);
      parts.forEach(function (p) { var dx = p.cx + p.x - sx, dy = p.cy + p.y - sy, d = Math.sqrt(dx * dx + dy * dy) || 1; if (p.dot) p.vy -= 520; else if (d < 150) { p.vx += dx / d * 360 * (1 - d / 150); p.vy += dy / d * 360 * (1 - d / 150); } });
      if (e.pointerType !== 'mouse') { clearTimeout(soff); soff = setTimeout(function () { sx = sy = -999; wake(); }, 240); }
      wake();
    }, { passive: true });
  }

  /* ---- nav: mark the section in view ---- */
  var links = $$('.nav a');
  if (links.length && 'IntersectionObserver' in window) {
    var so = new IntersectionObserver(function (es) { es.forEach(function (x) { var a = links.filter(function (l) { return l.getAttribute('href') === '#' + x.target.id; })[0]; if (!a) return; if (x.isIntersecting) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); }); }, { rootMargin: '-45% 0px -50% 0px' });
    ['work', 'services', 'process', 'contact'].forEach(function (id) { var s = d.getElementById(id); if (s) so.observe(s); });
  }
})();
