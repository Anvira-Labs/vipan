// Progressive enhancement only. With JS off, all content is visible and the OS theme applies.
(function () {
  var root = document.documentElement;

  // Older shared links pointed at sections that have since moved. Send them to the new home.
  if (document.getElementById('services')) {
    var moved = {
      consultant: '#services', outsourcing: '#engagement',
      'path-leader': 'experience.html', 'path-builder': 'experience.html',
      career: 'experience.html#career', skills: 'experience.html#skills', industries: 'experience.html#industries',
      education: 'experience.html#education', references: 'experience.html#references'
    };
    var dest = moved[location.hash.slice(1)];
    if (dest) location.replace(dest);
  }

  // Mobile menu. With JS off, the links simply stay visible in the header.
  (function () {
    var toggle = document.querySelector('.nav-toggle');
    var menu = document.getElementById('site-nav');
    if (!toggle || !menu) return;
    function setOpen(open) {
      menu.classList.toggle('open', open);
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      toggle.textContent = open ? 'Close' : 'Menu';
    }
    toggle.addEventListener('click', function () { setOpen(!menu.classList.contains('open')); });
    menu.addEventListener('click', function (e) { if (e.target.closest('a')) setOpen(false); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && menu.classList.contains('open')) { setOpen(false); toggle.focus(); }
    });
    document.addEventListener('click', function (e) {
      if (menu.classList.contains('open') && !e.target.closest('.site-head')) setOpen(false);
    });
  })();

  // Contact form, delivered by Web3Forms. Without JS it still posts as a normal HTML form.
  // Success is only shown once the service confirms delivery. On failure the visitor's text stays in the form.
  (function () {
    var form = document.getElementById('contact-form');
    if (!form) return;
    var status = form.querySelector('.form-status');
    var submit = form.querySelector('button[type="submit"]');
    var topic = form.elements.topic;

    // "Discuss This Service" links arrive with the matching topic already chosen.
    Array.prototype.forEach.call(document.querySelectorAll('[data-topic]'), function (a) {
      a.addEventListener('click', function () { topic.value = a.getAttribute('data-topic'); });
    });

    function show(text, sent) {
      status.hidden = false;
      status.classList.toggle('is-success', !!sent);
      status.textContent = text;
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!form.reportValidity()) return;
      var label = submit.textContent;
      var company = form.elements.company.value.trim();
      form.elements.subject.value = 'Consulting enquiry: ' + topic.value + (company ? ' (' + company + ')' : '');
      var failed = 'Your message could not be sent. Please email ' + form.getAttribute('data-fallback') + ' instead. Your text is still in the form so you can copy it.';

      submit.disabled = true;
      submit.textContent = 'Sending...';
      status.hidden = true;

      fetch(form.action, { method: 'POST', headers: { Accept: 'application/json' }, body: new FormData(form) })
        .then(function (res) {
          return res.json().then(function (data) { return res.ok && data.success === true; });
        })
        .then(function (sent) {
          if (sent) {
            form.reset();
            show('Thanks, your message has been sent. I will reply by email.', true);
          } else {
            show(failed);
          }
        })
        .catch(function () { show(failed); })
        .then(function () {
          submit.disabled = false;
          submit.textContent = label;
        });
    });
  })();

  // Career timeline. The HTML is a plain list (newest first) for JS-off visitors and crawlers.
  // Here it becomes a sideways carousel, oldest to newest, with the active role always centred.
  (function () {
    var sec = document.getElementById('career');
    var ol = sec && sec.querySelector('ol');
    if (!ol || !ol.children.length) return;
    var calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var roles = Array.prototype.slice.call(ol.children).reverse();

    function el(tag, cls, html) {
      var n = document.createElement(tag);
      if (cls) n.className = cls;
      if (html != null) n.innerHTML = html;
      return n;
    }

    var tl = el('div', 'tl');
    tl.setAttribute('role', 'region');
    tl.setAttribute('aria-roledescription', 'carousel');
    tl.setAttribute('aria-label', 'Career timeline. Swipe or scroll sideways, or use the arrow keys.');

    var head = el('div', 'tl-head');
    var yearEl = el('div', 'tl-year');
    var subEl = el('p', 'tl-sub');
    subEl.setAttribute('aria-live', 'polite');
    head.appendChild(yearEl);
    head.appendChild(subEl);

    var view = el('div', 'tl-view');
    var prev = el('button', 'tl-nav tl-prev', '<span aria-hidden="true">&#8592;</span>');
    prev.type = 'button';
    prev.setAttribute('aria-label', 'Earlier role');
    var next = el('button', 'tl-nav tl-next', '<span aria-hidden="true">&#8594;</span>');
    next.type = 'button';
    next.setAttribute('aria-label', 'Later role');
    var track = el('div', 'tl-track');
    track.tabIndex = 0;

    var cards = [], dots = [], years = [];
    var dotRow = el('div', 'tl-dots');

    roles.forEach(function (li, i) {
      var when = (li.querySelector('.role-when') || {}).textContent || '';
      var body = li.children[1];
      var h3 = body.querySelector('h3');
      var org = (body.querySelector('.org') || {}).textContent || '';
      var ys = when.match(/\d{4}/g) || [''];
      var startYear = ys[0];
      years.push({ start: startYear, when: when, org: org, title: h3 ? h3.textContent : '' });

      var card = el('div', 'tl-card');
      card.setAttribute('role', 'group');
      card.setAttribute('aria-roledescription', 'slide');
      card.setAttribute('aria-label', (i + 1) + ' of ' + roles.length + ': ' + org);
      var pin = el('div', 'tl-pin', '<span class="tl-pinyear">' + startYear + '</span><i class="tl-node"></i>');
      pin.setAttribute('aria-hidden', 'true');
      var panel = el('div', 'tl-body');
      panel.appendChild(el('p', 'tl-when', when));
      panel.appendChild(body);
      var tr = panel.querySelector('.track');
      if (tr) tr.classList.add('in');
      card.appendChild(pin);
      card.appendChild(panel);
      track.appendChild(card);
      cards.push(card);

      var d = el('button', 'tl-dot');
      d.type = 'button';
      d.setAttribute('aria-label', startYear + ', ' + org);
      d.innerHTML = '<i></i><span>' + startYear + '</span>';
      d.addEventListener('click', function () { go(i); });
      dotRow.appendChild(d);
      dots.push(d);

      card.addEventListener('click', function (e) {
        if (i !== active && !e.target.closest('a')) go(i);
      });
    });

    cards[0].classList.add('is-first');
    cards[cards.length - 1].classList.add('is-last');
    var capL = el('div', 'tl-cap', '<span>Where it started</span><b>' + years[0].start + '</b>');
    var capR = el('div', 'tl-cap', '<span>Where it is now</span><b>Today</b>');
    capL.setAttribute('aria-hidden', 'true');
    capR.setAttribute('aria-hidden', 'true');
    track.insertBefore(capL, track.firstChild);
    track.appendChild(capR);
    view.appendChild(prev);
    view.appendChild(track);
    view.appendChild(next);
    tl.appendChild(head);
    tl.appendChild(view);
    tl.appendChild(dotRow);
    tl.appendChild(el('p', 'tl-hint', 'Swipe, drag or use the arrows to move through time.'));

    var axis = sec.querySelector('.axis');
    if (axis) axis.parentNode.removeChild(axis);
    ol.parentNode.replaceChild(tl, ol);
    var lead = sec.querySelector('.section-head p');
    if (lead) lead.textContent = 'Every role, oldest to newest. Swipe or scroll sideways. Each bar is drawn to scale on the same 2011–2026 axis.';

    var active = -1;
    function paint(i) {
      if (i === active) return;
      active = i;
      cards.forEach(function (c, k) {
        c.classList.toggle('is-active', k === i);
        c.classList.toggle('is-near', Math.abs(k - i) === 1);
      });
      dots.forEach(function (d, k) {
        if (k === i) d.setAttribute('aria-current', 'true'); else d.removeAttribute('aria-current');
        d.classList.toggle('on', k === i);
      });
      var y = years[i];
      yearEl.textContent = y.start;
      subEl.innerHTML = '<b></b><span></span>';
      subEl.firstChild.textContent = y.org;
      subEl.lastChild.textContent = y.when;
      prev.disabled = i === 0;
      next.disabled = i === cards.length - 1;
      var dot = dots[i];
      if (dotRow.scrollWidth > dotRow.clientWidth) {
        dotRow.scrollLeft = dot.offsetLeft - dotRow.clientWidth / 2 + dot.offsetWidth / 2;
      }
    }

    function target(i) {
      var c = cards[i];
      return c.offsetLeft + c.offsetWidth / 2 - track.clientWidth / 2;
    }
    function go(i, instant) {
      i = Math.max(0, Math.min(cards.length - 1, i));
      track.scrollTo({ left: target(i), behavior: (calm || instant) ? 'auto' : 'smooth' });
      paint(i);
    }
    function nearest() {
      var mid = track.scrollLeft + track.clientWidth / 2, best = 0, bd = Infinity;
      cards.forEach(function (c, k) {
        var d = Math.abs(c.offsetLeft + c.offsetWidth / 2 - mid);
        if (d < bd) { bd = d; best = k; }
      });
      return best;
    }

    var ticking = false;
    track.addEventListener('scroll', function () {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(function () { ticking = false; paint(nearest()); });
    }, { passive: true });
    prev.addEventListener('click', function () { go(active - 1); });
    next.addEventListener('click', function () { go(active + 1); });
    track.addEventListener('keydown', function (e) {
      if (e.target !== track) return;
      if (e.key === 'ArrowRight') { e.preventDefault(); go(active + 1); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); go(active - 1); }
      else if (e.key === 'Home') { e.preventDefault(); go(0); }
      else if (e.key === 'End') { e.preventDefault(); go(cards.length - 1); }
    });

    // Mouse drag. Touch and trackpads already scroll and snap natively.
    var drag = null;
    track.addEventListener('pointerdown', function (e) {
      if (e.pointerType !== 'mouse' || e.button !== 0 || e.target.closest('a,button')) return;
      drag = { x: e.clientX, left: track.scrollLeft, moved: false };
    });
    window.addEventListener('pointermove', function (e) {
      if (!drag) return;
      var dx = e.clientX - drag.x;
      if (!drag.moved && Math.abs(dx) < 4) return;
      if (!drag.moved) { drag.moved = true; track.classList.add('is-drag'); }
      track.scrollLeft = drag.left - dx;
    });
    window.addEventListener('pointerup', function () {
      if (!drag) return;
      var moved = drag.moved;
      drag = null;
      track.classList.remove('is-drag');
      if (moved) go(nearest());
    });

    var resizeTimer;
    window.addEventListener('resize', function () {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(function () { go(active, true); }, 120);
    });

    // Start on the newest role, once layout and fonts have settled.
    paint(cards.length - 1);
    go(cards.length - 1, true);
    window.addEventListener('load', function () { go(active, true); });
  })();

  var items = document.querySelectorAll('.reveal');
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var each = function (sel, fn) { Array.prototype.forEach.call(document.querySelectorAll(sel), fn); };

  // Header: the glass pill tightens once the page scrolls. Progress bar fallback where CSS scroll timelines are missing.
  (function () {
    var bar = document.querySelector('.progress');
    var useBar = bar && !calm && !(window.CSS && CSS.supports && CSS.supports('animation-timeline: scroll()'));
    if (useBar) bar.classList.add('is-js');
    var queued = false;
    function onScroll() {
      queued = false;
      var y = window.scrollY;
      root.classList.toggle('is-scrolled', y > 24);
      if (useBar) {
        var max = document.documentElement.scrollHeight - window.innerHeight;
        bar.style.transform = 'scaleX(' + (max > 0 ? Math.min(1, y / max) : 0) + ')';
      }
    }
    window.addEventListener('scroll', function () { if (!queued) { queued = true; requestAnimationFrame(onScroll); } }, { passive: true });
    onScroll();
  })();

  // Nav: a gradient indicator that slides to the hovered link and the section in view.
  (function () {
    var nav = document.getElementById('site-nav');
    if (!nav) return;
    var links = Array.prototype.slice.call(nav.querySelectorAll('a'));
    var ind = document.createElement('span');
    ind.className = 'nav-ind';
    ind.setAttribute('aria-hidden', 'true');
    nav.appendChild(ind);
    var current = nav.querySelector('a[aria-current="page"]');
    function place(a) {
      if (!a || !a.offsetWidth) { ind.style.opacity = '0'; return; }
      var pad = 12;
      ind.style.transform = 'translateX(' + (a.offsetLeft + pad) + 'px) scaleX(' + Math.max(0, a.offsetWidth - pad * 2) / 100 + ')';
      ind.style.opacity = '1';
    }
    links.forEach(function (a) { a.addEventListener('mouseenter', function () { place(a); }); });
    nav.addEventListener('mouseleave', function () { place(current); });
    var sections = links.map(function (a) {
      var h = a.getAttribute('href');
      return h.charAt(0) === '#' ? document.getElementById(h.slice(1)) : null;
    });
    if ('IntersectionObserver' in window && sections.some(Boolean)) {
      var home = nav.querySelector('a[aria-current="page"]');
      var seen = new Map();
      var spy = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) { seen.set(e.target, e.isIntersecting); });
        var hit = null;
        sections.forEach(function (s, k) { if (s && seen.get(s)) hit = links[k]; });
        links.forEach(function (a) { a.classList.remove('is-active'); });
        if (hit) hit.classList.add('is-active');
        nav.classList.toggle('has-active', !!hit);
        current = hit || home;
        if (!nav.matches(':hover')) place(current);
      }, { rootMargin: '-45% 0px -50% 0px' });
      sections.forEach(function (s) { if (s) spy.observe(s); });
    }
    requestAnimationFrame(function () { place(current); });
    window.addEventListener('resize', function () { place(current); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { place(current); });
  })();

  if (calm || !('IntersectionObserver' in window)) {
    items.forEach(function (el) { el.classList.add('in'); });
    return;
  }

  // Everything below is motion only.

  // Show the real text to assistive tech while a decorative copy animates.
  function animText(el, frames, ms, done) {
    var real = el.textContent;
    var sr = document.createElement('span');
    sr.className = 'fx-sr';
    sr.textContent = real;
    var vis = document.createElement('span');
    vis.setAttribute('aria-hidden', 'true');
    el.textContent = '';
    el.appendChild(sr);
    el.appendChild(vis);
    var t0 = null;
    function step(t) {
      if (t0 === null) t0 = t;
      var p = Math.min(1, (t - t0) / ms);
      vis.textContent = frames(p);
      if (p < 1) requestAnimationFrame(step);
      else { el.textContent = real; if (done) done(); }
    }
    vis.textContent = frames(0);
    requestAnimationFrame(step);
  }

  // Count-up numbers. Skips values with years or codes in them (2026, 27001).
  function countUp(el) {
    var txt = el.textContent;
    var nums = txt.match(/\d[\d,]*(\.\d+)?/g);
    if (!nums || nums.some(function (n) { return /^\d{4,}$/.test(n); })) return;
    var ease = function (p) { return 1 - Math.pow(1 - p, 4); };
    animText(el, function (p) {
      var k = ease(p);
      return txt.replace(/\d[\d,]*(\.\d+)?/g, function (n) {
        var dec = (n.split('.')[1] || '').length;
        var v = parseFloat(n.replace(/,/g, '')) * k;
        var out = v.toFixed(dec);
        return n.indexOf(',') > -1 ? Number(out).toLocaleString('en-US') : out;
      });
    }, 1400);
  }

  // Scramble a short label into place.
  function scramble(el) {
    var txt = el.textContent, glyphs = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/<>_';
    animText(el, function (p) {
      var upto = Math.floor(p * txt.length);
      return txt.replace(/\S/g, function (c, i) { return i < upto ? c : glyphs[(Math.random() * glyphs.length) | 0]; });
    }, 900);
  }

  // Word-by-word blur/fade for headings.
  function splitWords(el, grad, offset) {
    var words = el.textContent.split(/(\s+)/);
    el.textContent = '';
    var spans = [];
    words.forEach(function (w) {
      if (!w) return;
      if (/^\s+$/.test(w)) { el.appendChild(document.createTextNode(w)); return; }
      var s = document.createElement('span');
      s.className = 'w';
      s.textContent = w;
      s.style.setProperty('--i', String(spans.length + (offset || 0)));
      el.appendChild(s);
      spans.push(s);
    });
    el.classList.add('fx-words');
    if (grad) {
      el.classList.add('fx-grad');
      var fit = function () {
        var box = el.getBoundingClientRect();
        spans.forEach(function (s) {
          var r = s.getBoundingClientRect();
          s.style.setProperty('--gw', box.width + 'px');
          s.style.setProperty('--gx', (box.left - r.left) + 'px');
        });
      };
      fit();
      window.addEventListener('resize', fit);
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
    }
    return spans.length;
  }

  var heroSpans = document.querySelectorAll('.hero h1 > span');
  var n = 0;
  Array.prototype.forEach.call(heroSpans, function (s, k) { n += splitWords(s, k > 0, n); });
  each('.case-head h1, .section-head h2, .about-grid h2, .contact h2', function (h) {
    if (h.children.length) return;
    splitWords(h);
  });
  requestAnimationFrame(function () {
    each('.hero h1 > .fx-words, .case-head h1.fx-words', function (h) { h.classList.add('in'); });
  });
  each('.hero-who .label, .case-head > .wrap > .label:not(.case-kind)', function (l) { if (!l.children.length) scramble(l); });

  // Infinite marquee of the names behind the case studies (decorative; the cards carry the real content).
  (function () {
    var cred = document.querySelector('.cred');
    var names = [];
    each('.proof .proof-top .label', function (l) { if (names.indexOf(l.textContent) < 0) names.push(l.textContent); });
    if (!cred || names.length < 3) return;
    var m = document.createElement('div');
    m.className = 'marquee';
    m.setAttribute('aria-hidden', 'true');
    var track = document.createElement('div');
    track.className = 'marquee-track';
    for (var r = 0; r < 4; r++) names.forEach(function (t) { var s = document.createElement('span'); s.textContent = t; track.appendChild(s); });
    m.appendChild(track);
    cred.parentNode.insertBefore(m, cred.nextSibling);
  })();

  // Animated conic border on the hero facts card and the lead metric tile.
  each('.hero .spec, .metrics li:first-child', function (c) {
    var ring = document.createElement('span');
    ring.className = 'fx-ring';
    ring.setAttribute('aria-hidden', 'true');
    c.insertBefore(ring, c.firstChild);
    c.classList.add('fx-conic');
  });

  // Spotlight that follows the pointer, plus a light tilt on the larger cards.
  if (finePointer) {
    each('.svc, .proof, .eng, .quote, .metrics li, .industries li, .entry, .tl-body, .case-nav a, .mode-panel, #writing .wrap > ul > li, .cred-list li', function (c) {
      c.classList.add('fx-spot');
      var glow = document.createElement('span');
      glow.className = 'fx-glow';
      glow.setAttribute('aria-hidden', 'true');
      c.insertBefore(glow, c.firstChild);
      var tilt = c.matches('.svc.reveal, .proof.reveal, .eng.reveal');
      if (tilt) c.classList.add('fx-tilt');
      c.addEventListener('pointermove', function (e) {
        var r = c.getBoundingClientRect();
        var x = e.clientX - r.left, y = e.clientY - r.top;
        c.style.setProperty('--mx', x + 'px');
        c.style.setProperty('--my', y + 'px');
        if (tilt) {
          c.classList.add('is-hover');
          c.style.setProperty('--ry', ((x / r.width - .5) * 5).toFixed(2) + 'deg');
          c.style.setProperty('--rx', ((.5 - y / r.height) * 5).toFixed(2) + 'deg');
        }
      });
      c.addEventListener('pointerleave', function () {
        if (!tilt) return;
        c.style.setProperty('--rx', '0deg');
        c.style.setProperty('--ry', '0deg');
        setTimeout(function () { c.classList.remove('is-hover'); }, 200);
      });
    });

    // Magnetic primary buttons.
    each('.btn.primary', function (b) {
      b.addEventListener('pointermove', function (e) {
        var r = b.getBoundingClientRect();
        b.classList.add('is-mag');
        b.style.transform = 'translate(' + ((e.clientX - r.left - r.width / 2) * .18).toFixed(1) + 'px,' + ((e.clientY - r.top - r.height / 2) * .3).toFixed(1) + 'px)';
      });
      b.addEventListener('pointerleave', function () { b.style.transform = ''; b.classList.remove('is-mag'); });
    });
  }

  // Stagger siblings that reveal together.
  Array.prototype.forEach.call(items, function (el) {
    var sibs = Array.prototype.filter.call(el.parentNode.children, function (c) { return c.classList.contains('reveal'); });
    var k = sibs.indexOf(el);
    if (sibs.length > 1 && k > 0) el.style.setProperty('--d', Math.min(k % 4, 3) * 0.08 + 's');
  });

  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (!e.isIntersecting) return;
      e.target.classList.add('in');
      io.unobserve(e.target);
      if (e.target.matches('.cred-list li, .ledger li, .metrics li')) {
        var s = e.target.querySelector('strong');
        if (s) countUp(s);
      }
    });
  }, { rootMargin: '0px 0px -6% 0px' });
  items.forEach(function (el) { io.observe(el); });
  each('.cred-list li, .metrics li, .section-head h2.fx-words, .about-grid h2.fx-words, .contact h2.fx-words', function (el) { io.observe(el); });
})();
