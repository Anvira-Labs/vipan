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

  // Light/dark toggle. The inline head script applies a saved choice before first paint;
  // this keeps the button state in step and saves new choices.
  (function () {
    var btn = document.querySelector('.theme-toggle');
    if (!btn) return;
    var media = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
    function isDark() {
      var t = root.getAttribute('data-theme');
      if (t === 'dark') return true;
      if (t === 'light') return false;
      return !!(media && media.matches);
    }
    function sync() {
      var dark = isDark();
      btn.setAttribute('aria-pressed', dark ? 'true' : 'false');
      btn.setAttribute('title', dark ? 'Switch to light theme' : 'Switch to dark theme');
    }
    btn.addEventListener('click', function () {
      var next = isDark() ? 'light' : 'dark';
      root.setAttribute('data-theme', next);
      try { localStorage.setItem('theme', next); } catch (e) {}
      sync();
    });
    if (media) {
      var onChange = function () { if (!root.getAttribute('data-theme')) sync(); };
      if (media.addEventListener) media.addEventListener('change', onChange);
      else if (media.addListener) media.addListener(onChange);
    }
    sync();
  })();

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

    // "Discuss this service" links arrive with the matching topic already chosen.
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
})();
