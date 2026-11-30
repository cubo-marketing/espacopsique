/* Espaço Psique · interações e scroll */
(function () {
  'use strict';

  var WA_NUMBER = '5535998863058';
  var root = document.documentElement;
  var body = document.body;
  root.classList.remove('no-js');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var clamp = function (v, a, b) { return Math.min(b, Math.max(a, v)); };

  /* ---------- WhatsApp: mensagem pronta por botão ---------- */
  $$('[data-wa]').forEach(function (a) {
    a.href = 'https://wa.me/' + WA_NUMBER + '?text=' + encodeURIComponent(a.getAttribute('data-wa'));
  });
  // Conversões: cada clique em WhatsApp é enviado ao GA4 e ao Pixel da Meta (se instalados)
  document.addEventListener('click', function (e) {
    var a = e.target.closest('a[href*="wa.me"]');
    if (!a) return;
    var label = a.getAttribute('data-wa') || a.getAttribute('data-track') || 'whatsapp';
    if (typeof window.gtag === 'function') window.gtag('event', 'whatsapp_click', { event_label: label });
    if (typeof window.fbq === 'function') window.fbq('track', 'Contact', { content_name: label });
  });

  var ano = $('#ano'); if (ano) ano.textContent = new Date().getFullYear();

  /* ---------- Títulos: divide em palavras com máscara ---------- */
  $$('.split').forEach(function (el) {
    var i = 0;
    function build(node, target) {
      Array.prototype.slice.call(node.childNodes).forEach(function (child) {
        if (child.nodeType === 3) {
          child.textContent.split(/(\s+)/).forEach(function (part) {
            if (!part) return;
            if (/^\s+$/.test(part)) { target.appendChild(document.createTextNode(' ')); return; }
            var line = document.createElement('span');
            line.className = 'line';
            var inner = document.createElement('span');
            inner.textContent = part;
            inner.style.setProperty('--i', i++);
            line.appendChild(inner);
            target.appendChild(line);
          });
        } else if (child.nodeType === 1) {
          var clone = child.cloneNode(false);
          build(child, clone);
          target.appendChild(clone);
        }
      });
    }
    var frag = document.createDocumentFragment();
    build(el, frag);
    el.setAttribute('aria-label', el.textContent.replace(/\s+/g, ' ').trim());
    el.textContent = '';
    el.appendChild(frag);
    $$('.line', el).forEach(function (l) { l.setAttribute('aria-hidden', 'true'); });
  });

  /* ---------- Frase do "Sobre": acende palavra por palavra no scroll ---------- */
  var scrub = $('.scrub');
  var scrubWords = [];
  if (scrub) {
    var words = scrub.textContent.trim().split(/\s+/);
    scrub.setAttribute('aria-label', scrub.textContent.trim());
    scrub.innerHTML = words.map(function (w) { return '<span class="w" aria-hidden="true">' + w + '</span>'; }).join(' ');
    scrubWords = $$('.w', scrub);
  }

  /* ---------- Revelações ao entrar na tela ---------- */
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      if (!en.isIntersecting) return;
      var el = en.target;
      if (el._maskChild) { el._maskChild.classList.add('is-in'); io.unobserve(el); return; }
      el.classList.add('is-in');
      if (el.hasAttribute('data-count')) countUp(el);
      io.unobserve(el);
    });
  }, { rootMargin: '0px 0px -10% 0px', threshold: 0.12 });

  function observeAll() {
    $$('.reveal-fade, .reveal-up, .reveal-line, .reveal-mask, .split, [data-count]').forEach(function (el) {
      if (el.closest('.hero')) return; // o topo anima após o preloader
      // elementos com clip-path total não são detectados: observa o pai
      if (el.classList.contains('reveal-mask')) { el.parentNode._maskChild = el; io.observe(el.parentNode); return; }
      io.observe(el);
    });
    // passos: entram em sequência
    var steps = $$('.step');
    var stepsIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        steps.forEach(function (s, k) { setTimeout(function () { s.classList.add('is-in'); }, k * 220); });
        stepsIO.disconnect();
      });
    }, { threshold: 0.3 });
    if (steps[0]) stepsIO.observe(steps[0].parentNode);
    // itens de lista com pequena cascata
    $$('.acc__item, .qa').forEach(function (el, k, arr) {
      el.style.setProperty('--d', (Array.prototype.indexOf.call(el.parentNode.children, el) * 0.07) + 's');
    });
  }

  function countUp(el) {
    var target = parseInt(el.getAttribute('data-count'), 10) || 0;
    var start = null, dur = 1600;
    function tick(t) {
      if (!start) start = t;
      var p = clamp((t - start) / dur, 0, 1);
      var eased = 1 - Math.pow(1 - p, 4);
      el.textContent = Math.round(target * eased);
      if (p < 1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }

  /* ---------- Preloader ---------- */
  var started = false;
  function start() {
    if (started) return; started = true;
    var pre = $('.preloader');
    if (pre) pre.classList.add('is-done');
    body.classList.remove('is-loading');
    root.classList.add('is-ready');
    setTimeout(function () {
      $$('.hero .split, .hero .reveal-fade').forEach(function (el) { el.classList.add('is-in'); });
    }, 350);
    setTimeout(function () {
      var sym = $('.hero__symbol'); if (sym) sym.classList.add('float');
      var wa = $('.wa-float');
      if (wa) {
        wa.classList.add('is-visible');
        setTimeout(function () { wa.classList.add('show-label'); }, 1800);
        setTimeout(function () { wa.classList.remove('show-label'); }, 6500);
      }
      if (pre) pre.remove();
    }, 1400);
    observeAll();
  }
  var minTime = reduce ? 0 : 1500;
  var t0 = Date.now();
  function onLoaded() { setTimeout(start, Math.max(0, minTime - (Date.now() - t0))); }
  if (document.readyState === 'complete') onLoaded(); else window.addEventListener('load', onLoaded);
  setTimeout(start, 4000); // garantia caso algum recurso externo demore

  /* ---------- Scroll suave (Lenis) ---------- */
  var lenis = null;
  if (window.Lenis && !reduce) {
    lenis = new window.Lenis({ duration: 1.25, easing: function (t) { return Math.min(1, 1.001 - Math.pow(2, -10 * t)); }, smoothWheel: true });
    function raf(time) { lenis.raf(time); requestAnimationFrame(raf); }
    requestAnimationFrame(raf);
  } else {
    root.style.scrollBehavior = 'smooth';
  }

  function goTo(hash) {
    var target = hash === '#inicio' ? 0 : $(hash);
    if (target === null) return;
    if (lenis) lenis.scrollTo(target, { offset: target === 0 ? 0 : -60, duration: 1.6 });
    else if (target === 0) window.scrollTo({ top: 0 });
    else window.scrollTo({ top: target.getBoundingClientRect().top + window.pageYOffset - 60 });
  }
  $$('a[href^="#"]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      var h = a.getAttribute('href');
      if (h.length < 2) return;
      e.preventDefault();
      closeMenu();
      goTo(h);
    });
  });

  /* ---------- Menu mobile ---------- */
  var toggle = $('.nav__toggle'), menu = $('.menu');
  function closeMenu() {
    if (!menu || !menu.classList.contains('is-open')) return;
    menu.classList.remove('is-open'); menu.setAttribute('aria-hidden', 'true');
    toggle.setAttribute('aria-expanded', 'false'); toggle.setAttribute('aria-label', 'Abrir menu');
    if (lenis) lenis.start();
  }
  if (toggle) toggle.addEventListener('click', function () {
    var open = !menu.classList.contains('is-open');
    if (!open) return closeMenu();
    menu.classList.add('is-open'); menu.setAttribute('aria-hidden', 'false');
    toggle.setAttribute('aria-expanded', 'true'); toggle.setAttribute('aria-label', 'Fechar menu');
    if (lenis) lenis.stop();
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeMenu(); });

  /* ---------- Acordeão das áreas ---------- */
  $$('.acc__item').forEach(function (item, idx, all) {
    var head = $('.acc__head', item);
    head.addEventListener('click', function () {
      var willOpen = !item.classList.contains('is-open');
      all.forEach(function (o) { o.classList.remove('is-open'); $('.acc__head', o).setAttribute('aria-expanded', 'false'); });
      if (willOpen) { item.classList.add('is-open'); head.setAttribute('aria-expanded', 'true'); }
      if (lenis) setTimeout(function () { lenis.resize(); }, 850);
    });
  });
  var firstAcc = $('.acc__item');
  if (firstAcc) { firstAcc.classList.add('is-open'); $('.acc__head', firstAcc).setAttribute('aria-expanded', 'true'); }

  /* FAQ: apenas uma aberta por vez */
  $$('.qa').forEach(function (d, i, all) {
    d.addEventListener('toggle', function () {
      if (d.open) all.forEach(function (o) { if (o !== d) o.open = false; });
      if (lenis) lenis.resize();
    });
  });

  /* ---------- Efeitos ligados ao scroll ---------- */
  var nav = $('.nav');
  var thread = $('.thread'), threadFill = $('.thread__fill'), threadLabel = $('.thread__label');
  var sections = $$('[data-section]');
  var drawGroups = [
    { el: $('.about'), paths: $$('.about__flow path'), from: 0.15, to: 0.85 },
    { el: $('.movement'), paths: $$('.movement__rings circle, .movement__rings path'), from: 0.05, to: 0.6, stagger: 0.12 },
    { el: $('.steps'), paths: $$('.steps__line path'), from: 0.25, to: 0.6 },
    { el: $('.final'), paths: $$('.final__arch path'), from: 0.1, to: 0.75 }
  ];
  var rings = $('.movement__rings');
  var parallax = $$('[data-parallax]');
  var lastY = window.pageYOffset, ticking = false, currentLabel = '';

  // progresso de 0 (elemento entrando por baixo) a 1 (saindo por cima)
  function progress(el) {
    var r = el.getBoundingClientRect(), vh = window.innerHeight;
    return clamp((vh - r.top) / (vh + r.height), 0, 1);
  }

  function update() {
    ticking = false;
    var y = window.pageYOffset, vh = window.innerHeight;
    var docH = document.documentElement.scrollHeight - vh;

    // nav
    nav.classList.toggle('is-scrolled', y > 40);
    nav.classList.toggle('is-hidden', y > 700 && y > lastY && !(menu && menu.classList.contains('is-open')));
    lastY = y;

    // fio de progresso + numeral da seção
    if (thread) {
      thread.classList.toggle('is-visible', y > vh * 0.6);
      threadFill.style.transform = 'scaleY(' + (docH > 0 ? y / docH : 0) + ')';
      var label = '';
      sections.forEach(function (s) {
        var r = s.getBoundingClientRect();
        if (r.top < vh * 0.5 && r.bottom > vh * 0.5) {
          var p = $('.pill em', s); label = p ? p.textContent : '';
        }
      });
      if (label !== currentLabel) { currentLabel = label; threadLabel.textContent = label; }
    }

    if (reduce) return;

    // traços que se desenham conforme a rolagem
    drawGroups.forEach(function (g) {
      if (!g.el || !g.paths.length) return;
      var p = progress(g.el);
      var base = clamp((p - g.from) / (g.to - g.from), 0, 1);
      g.paths.forEach(function (path, k) {
        var s = g.stagger || 0;
        var local = clamp((base - k * s) / (1 - s * (g.paths.length - 1) || 1), 0, 1);
        path.style.strokeDashoffset = (1 - local).toFixed(4);
      });
    });
    if (rings) rings.style.transform = 'rotate(' + (progress(rings) * 40 - 20).toFixed(2) + 'deg)';

    // parallax suave
    parallax.forEach(function (el) {
      var f = parseFloat(el.getAttribute('data-parallax')) || 0;
      var r = el.getBoundingClientRect();
      var c = r.top + r.height / 2 - vh / 2;
      el.style.transform = 'translate3d(0,' + (c * f).toFixed(1) + 'px,0)';
    });

    // frase que acende palavra por palavra
    if (scrubWords.length) {
      var rr = scrub.getBoundingClientRect();
      var sp = clamp((vh * 0.85 - rr.top) / (rr.height + vh * 0.35), 0, 1);
      var n = Math.round(sp * scrubWords.length);
      scrubWords.forEach(function (w, k) { w.classList.toggle('on', k < n); });
    }
  }

  function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(update); } }
  if (lenis) lenis.on('scroll', onScroll);
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  update();

  if (reduce) {
    $$('.about__flow path, .movement__rings circle, .movement__rings path, .steps__line path, .final__arch path').forEach(function (p) { p.style.strokeDashoffset = 0; });
    scrubWords.forEach(function (w) { w.classList.add('on'); });
  }
})();
