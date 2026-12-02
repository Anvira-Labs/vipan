// Progressive enhancement only. With JS off, all content is visible, the OS theme applies,
// and the mobile menu still opens through the native popover attribute.
(function () {
  var root = document.documentElement;
  var doc = document;

  // Older shared links pointed at sections that have since moved. Send them to the new home.
  if (doc.getElementById('services')) {
    var moved = {
      consultant: '#services', outsourcing: '#engagement',
      'path-leader': 'experience.html', 'path-builder': 'experience.html',
      career: 'experience.html#career', skills: 'experience.html#skills', industries: 'experience.html#industries',
      education: 'experience.html#education', references: 'experience.html#references'
    };
    var dest = moved[location.hash.slice(1)];
    if (dest) location.replace(dest);
  }

  // ---------- Theme ----------
  // The inline head script applies a saved choice before first paint; this keeps the
  // button in step, saves new choices and tells the hero renderer.
  var media = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
  var themeBtn = doc.querySelector('.theme-toggle');
  function isDark() {
    var t = root.getAttribute('data-theme');
    if (t === 'dark') return true;
    if (t === 'light') return false;
    return !!(media && media.matches);
  }
  function syncTheme() {
    if (!themeBtn) return;
    var dark = isDark();
    themeBtn.setAttribute('aria-pressed', dark ? 'true' : 'false');
    themeBtn.setAttribute('title', dark ? 'Switch to light theme' : 'Switch to dark theme');
  }
  function setTheme(next) {
    var apply = function () {
      root.setAttribute('data-theme', next);
      try { localStorage.setItem('theme', next); } catch (e) {}
      syncTheme();
    };
    var calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (doc.startViewTransition && !calm) doc.startViewTransition(apply); else apply();
  }
  function toggleTheme() { setTheme(isDark() ? 'light' : 'dark'); }
  if (themeBtn) themeBtn.addEventListener('click', toggleTheme);
  if (media) {
    var onScheme = function () { if (!root.getAttribute('data-theme')) syncTheme(); };
    if (media.addEventListener) media.addEventListener('change', onScheme);
    else if (media.addListener) media.addListener(onScheme);
  }
  syncTheme();

  // ---------- Mobile menu (native popover) ----------
  var nav = doc.getElementById('site-nav');
  if (nav && nav.hidePopover) {
    nav.addEventListener('click', function (e) {
      if (e.target.closest('a') && nav.matches(':popover-open')) nav.hidePopover();
    });
  }

  // ---------- Command palette ----------
  (function () {
    if (typeof HTMLDialogElement !== 'function') return;
    var head = doc.querySelector('.site-head .wrap');
    if (!head) return;
    var brand = doc.querySelector('.brand');
    var base = brand ? brand.getAttribute('href').replace(/index\.html$/, '') : '';
    var onHome = !!doc.getElementById('services');
    var onExp = !!doc.getElementById('career');
    var mac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
    function home(hash) { return onHome ? hash : base + 'index.html' + hash; }
    function exp(hash) { return onExp ? (hash || '#main') : base + 'experience.html' + hash; }

    var items = [
      ['Go to', 'Home', home('#main')],
      ['Go to', 'Services', home('#services')],
      ['Go to', 'Case studies', home('#work')],
      ['Go to', 'Ways to work together', home('#engagement')],
      ['Go to', 'Writing', home('#writing')],
      ['Go to', 'About Vipan Kumar', home('#about')],
      ['Go to', 'What people say', home('#recommendations')],
      ['Go to', 'FAQ', home('#faq')],
      ['Go to', 'Contact', home('#contact')],
      ['Case studies', 'Maruti Suzuki RFID worker safety', base + 'work/maruti-suzuki-rfid.html', 'Consulting'],
      ['Case studies', 'DroneCraft video automation', base + 'work/dronecraft.html', 'Consulting'],
      ['Case studies', 'ZodiacBee SEO platform', base + 'work/zodiacbee.html', 'Consulting'],
      ['Case studies', 'OnGrid: 10x Kafka, AWS costs down 22%', base + 'work/ongrid.html', 'Employee role'],
      ['Case studies', 'Dresma: GPU servers 12 to 5', base + 'work/dresma.html', 'Employee role'],
      ['Case studies', 'Lenskart: monolith to microservices', base + 'work/lenskart.html', 'Employee role'],
      ['Case studies', 'SignCatch and Walmart KDP', base + 'work/signcatch-walmart-kdp.html', 'Employee role'],
      ['Case studies', 'Gigforce: founding engineer', base + 'work/gigforce.html', 'Employee role'],
      ['Experience', 'Career history', exp('#career')],
      ['Experience', 'Measured impact', exp('#impact-h')],
      ['Experience', 'Industries', exp('#industries')],
      ['Experience', 'Skills', exp('#skills')],
      ['Experience', 'Education and credentials', exp('#education')],
      ['Experience', 'Public references', exp('#references')],
      ['Actions', 'Switch theme', toggleTheme, isDark() ? 'Dark now' : 'Light now'],
      ['Actions', 'Book a call', 'https://calendly.com/contactvips/', 'Calendly'],
      ['Actions', 'Email Vipan', 'mailto:vipankverma03@gmail.com?subject=Consulting%20enquiry', 'Email'],
      ['Actions', 'LinkedIn profile', 'https://www.linkedin.com/in/vipankverma/', 'LinkedIn']
    ].map(function (r, i) { return { group: r[0], name: r[1], to: r[2], hint: r[3] || '', id: 'cmdk-o' + i }; });

    var btn = doc.createElement('button');
    btn.type = 'button';
    btn.className = 'cmd-btn';
    btn.setAttribute('aria-haspopup', 'dialog');
    btn.setAttribute('aria-keyshortcuts', mac ? 'Meta+K' : 'Control+K');
    btn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" stroke-width="2"/><path d="M20 20l-4-4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg><span class="cmd-text">Jump to</span><kbd>' + (mac ? '⌘K' : 'Ctrl K') + '</kbd>';
    btn.setAttribute('aria-label', 'Open the command menu');
    head.insertBefore(btn, doc.querySelector('.theme-toggle'));

    var dlg = doc.createElement('dialog');
    dlg.className = 'cmdk';
    dlg.setAttribute('aria-label', 'Command menu');
    dlg.innerHTML =
      '<div class="cmdk-field"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" stroke-width="2"/><path d="M20 20l-4-4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>' +
      '<input type="text" role="combobox" aria-expanded="true" aria-controls="cmdk-list" aria-autocomplete="list" autocomplete="off" spellcheck="false" placeholder="Jump to a section, case study or action" aria-label="Search pages and actions"></div>' +
      '<div class="cmdk-list" id="cmdk-list" role="listbox" aria-label="Results"></div>' +
      '<div class="cmdk-foot" aria-hidden="true"><span><kbd>↑</kbd> <kbd>↓</kbd> to move</span><span><kbd>Enter</kbd> to open</span><span><kbd>Esc</kbd> to close</span></div>';
    doc.body.appendChild(dlg);
    var input = dlg.querySelector('input');
    var list = dlg.querySelector('.cmdk-list');
    var shown = [];
    var active = 0;

    // Subsequence match: every typed character in order, rewarding word starts and runs.
    function score(q, text) {
      if (!q) return { s: 0, hits: [] };
      var t = text.toLowerCase(), hits = [], s = 0, ti = 0, prev = -2;
      for (var qi = 0; qi < q.length; qi++) {
        var c = q[qi];
        if (c === ' ') continue;
        var at = t.indexOf(c, ti);
        if (at < 0) return null;
        s += (at === prev + 1) ? 6 : 1;
        if (at === 0 || /[\s:(\-]/.test(t[at - 1])) s += 5;
        s -= Math.min(at - ti, 8) * 0.15;
        hits.push(at); prev = at; ti = at + 1;
      }
      return { s: s, hits: hits };
    }
    function esc(x) { return x.replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
    function mark(text, hits) {
      if (!hits.length) return esc(text);
      var out = '', set = {};
      hits.forEach(function (h) { set[h] = 1; });
      for (var i = 0; i < text.length; i++) out += set[i] ? '<mark>' + esc(text[i]) + '</mark>' : esc(text[i]);
      return out;
    }
    function render() {
      var q = input.value.trim().toLowerCase();
      var res = [];
      items.forEach(function (it) {
        var r = score(q, it.name + ' ' + it.group);
        var rn = score(q, it.name);
        if (r) res.push({ it: it, s: r.s, hits: rn ? rn.hits : [] });
      });
      if (q) res.sort(function (a, b) { return b.s - a.s; });
      shown = res.map(function (r) { return r.it; });
      var html = '', lastGroup = null;
      res.forEach(function (r) {
        var it = r.it;
        if (!q && it.group !== lastGroup) { html += '<div class="cmdk-group" role="presentation">' + it.group + '</div>'; lastGroup = it.group; }
        var hint = it.to === toggleTheme ? (isDark() ? 'Dark now' : 'Light now') : it.hint;
        html += '<div class="cmdk-opt" role="option" id="' + it.id + '" aria-selected="false"><span>' + mark(it.name, r.hits) + '</span>' + (hint ? '<small>' + esc(hint) + '</small>' : '') + '</div>';
      });
      list.innerHTML = html || '<p class="cmdk-empty">No matches. Try a company name such as OnGrid, or a word such as contact.</p>';
      setActive(0);
    }
    function setActive(i) {
      if (!shown.length) { input.removeAttribute('aria-activedescendant'); return; }
      active = (i + shown.length) % shown.length;
      var prev = list.querySelector('[aria-selected="true"]');
      if (prev) prev.setAttribute('aria-selected', 'false');
      var el = doc.getElementById(shown[active].id);
      el.setAttribute('aria-selected', 'true');
      input.setAttribute('aria-activedescendant', el.id);
      el.scrollIntoView({ block: 'nearest' });
    }
    function run(it) {
      dlg.close();
      if (typeof it.to === 'function') { it.to(); return; }
      if (/^https?:/.test(it.to)) { window.open(it.to, '_blank', 'noopener'); return; }
      location.href = it.to;
    }
    function open() {
      if (dlg.open) return;
      input.value = '';
      render();
      dlg.showModal();
      input.focus();
    }
    btn.addEventListener('click', open);
    doc.addEventListener('keydown', function (e) {
      if ((e.metaKey || e.ctrlKey) && !e.altKey && (e.key === 'k' || e.key === 'K')) {
        e.preventDefault();
        if (dlg.open) dlg.close(); else open();
      }
    });
    input.addEventListener('input', render);
    input.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown') { e.preventDefault(); setActive(active + 1); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); setActive(active - 1); }
      else if (e.key === 'Home' && e.ctrlKey) { e.preventDefault(); setActive(0); }
      else if (e.key === 'Enter') { e.preventDefault(); if (shown[active]) run(shown[active]); }
    });
    list.addEventListener('click', function (e) {
      var o = e.target.closest('.cmdk-opt');
      if (!o) return;
      for (var i = 0; i < shown.length; i++) if (shown[i].id === o.id) run(shown[i]);
    });
    list.addEventListener('mousemove', function (e) {
      var o = e.target.closest('.cmdk-opt');
      if (!o || o.getAttribute('aria-selected') === 'true') return;
      for (var i = 0; i < shown.length; i++) if (shown[i].id === o.id) setActive(i);
    });
    // Click on the backdrop closes.
    dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
    dlg.addEventListener('close', function () { btn.focus({ preventScroll: true }); });
  })();

  // ---------- Contact form (Web3Forms) ----------
  // Without JS it still posts as a normal HTML form. Success is only shown once the
  // service confirms delivery. On failure the visitor's text stays in the form.
  (function () {
    var form = doc.getElementById('contact-form');
    if (!form) return;
    var status = form.querySelector('.form-status');
    var submit = form.querySelector('button[type="submit"]');
    var topic = form.elements.topic;

    // "Discuss this service" links arrive with the matching topic already chosen.
    Array.prototype.forEach.call(doc.querySelectorAll('[data-topic]'), function (a) {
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
})();
