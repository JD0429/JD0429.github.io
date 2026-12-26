/* Johndel Capuyan — portfolio rebuild: small vanilla JS helpers */
(function () {
  'use strict';

  var root = document.documentElement;
  var header = document.getElementById('site-header');
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Dark / light theme (persisted) ---------- */
  (function theme() {
    var btn = document.querySelector('.theme-toggle');
    if (!btn) return;
    function isLight() { return root.getAttribute('data-theme') === 'light'; }
    function sync() {
      var l = isLight();
      var label = l ? 'Switch to dark mode' : 'Switch to light mode';
      btn.setAttribute('aria-pressed', l ? 'true' : 'false');
      btn.setAttribute('aria-label', label);
      btn.title = label;
      var meta = document.querySelector('meta[name="theme-color"]');
      if (meta) meta.setAttribute('content', l ? '#F4F7FB' : '#080F1B');
    }
    btn.addEventListener('click', function () {
      if (isLight()) root.removeAttribute('data-theme'); else root.setAttribute('data-theme', 'light');
      try { localStorage.setItem('jd-theme', isLight() ? 'light' : 'dark'); } catch (e) {}
      sync();
    });
    sync();
  })();

  /* ---------- Mobile nav drawer ---------- */
  (function drawer() {
    var nav = document.querySelector('.nav');
    var btn = document.querySelector('.burger');
    var panel = document.getElementById('mobile-panel');
    if (!nav || !btn || !panel) return;
    var mq = window.matchMedia('(max-width: 767px)');
    function isOpen() { return btn.getAttribute('aria-expanded') === 'true'; }
    function open() { panel.hidden = false; btn.setAttribute('aria-expanded', 'true'); btn.setAttribute('aria-label', 'Close menu'); }
    function close(focusBtn) {
      if (!isOpen()) return;
      panel.hidden = true; btn.setAttribute('aria-expanded', 'false'); btn.setAttribute('aria-label', 'Open menu');
      if (focusBtn) btn.focus();
    }
    btn.addEventListener('click', function (e) { e.stopPropagation(); isOpen() ? close(false) : open(); });
    panel.addEventListener('click', function (e) { if (e.target.closest('a')) close(false); });
    document.addEventListener('click', function (e) { if (isOpen() && !nav.contains(e.target)) close(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && isOpen()) close(true); });
    nav.addEventListener('focusout', function (e) { if (isOpen() && e.relatedTarget && !nav.contains(e.relatedTarget)) close(false); });
    var onMq = function () { if (!mq.matches) close(false); };
    if (mq.addEventListener) mq.addEventListener('change', onMq); else mq.addListener(onMq);
  })();

  /* ---------- Active-section scroll spy ---------- */
  (function spy() {
    var links = Array.prototype.slice.call(document.querySelectorAll('.nav-links a[href^="#"], .mobile-panel a[href^="#"]'));
    var order = ['top', 'services', 'sample-work', 'about', 'awards', 'how-i-work', 'contact'];
    var sections = order.map(function (id) { return { id: id, el: document.getElementById(id) }; }).filter(function (s) { return s.el; });
    var lockUntil = 0, locked = null;

    function setActive(id) {
      links.forEach(function (a) {
        var on = a.getAttribute('href') === '#' + id;
        a.classList.toggle('is-active', on);
        if (on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
      });
    }
    function current() {
      var y = window.pageYOffset || root.scrollTop;
      var doc = document.documentElement;
      if (y + window.innerHeight >= doc.scrollHeight - 2) return 'contact';
      var line = y + (header ? header.offsetHeight : 0) + Math.min(window.innerHeight * 0.3, 240);
      var cur = null;
      sections.forEach(function (s) { if (s.el.getBoundingClientRect().top + y <= line) cur = s.id; });
      return (!cur || cur === 'top') ? null : cur;
    }
    function update() {
      if (header) header.classList.toggle('is-scrolled', (window.pageYOffset || 0) > 4);
      if (locked && Date.now() < lockUntil) { setActive(locked); return; }
      locked = null;
      setActive(current());
    }
    var ticking = false;
    function onScroll() {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(function () { ticking = false; update(); });
    }
    links.forEach(function (a) {
      a.addEventListener('click', function () { locked = a.getAttribute('href').slice(1); lockUntil = Date.now() + 1200; setActive(locked); });
    });
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    window.addEventListener('load', update);
    update();
  })();

  /* ---------- Smooth FAQ accordion ---------- */
  (function faq() {
    var items = Array.prototype.slice.call(document.querySelectorAll('.faq-item'));
    items.forEach(function (item) {
      var summary = item.querySelector('summary');
      var body = item.querySelector('.faq-body');
      if (!summary || !body) return;
      var anim = null;

      function animate(from, to, done) {
        if (anim) anim.cancel();
        if (reduceMotion || !body.animate) { done(); return; }
        anim = body.animate({ height: [from + 'px', to + 'px'] }, { duration: 240, easing: 'ease' });
        anim.onfinish = function () { anim = null; done(); };
        anim.oncancel = function () { anim = null; };
      }

      summary.addEventListener('click', function (e) {
        e.preventDefault();
        if (item.open) {
          var h = body.offsetHeight;
          animate(h, 0, function () { item.open = false; body.style.height = ''; });
        } else {
          // Close other open items for a tidy accordion.
          items.forEach(function (other) { if (other !== item && other.open) other.open = false; });
          item.open = true;
          var target = body.offsetHeight;
          animate(0, target, function () { body.style.height = ''; });
        }
      });
    });
  })();

  /* ---------- Award certificate lightbox ---------- */
  (function lightbox() {
    var dlg = document.getElementById('lightbox');
    if (!dlg || typeof dlg.showModal !== 'function') return; // links still open the image in a new tab
    var img = document.getElementById('lightbox-img');
    var cap = document.getElementById('lightbox-caption');
    var closeBtn = dlg.querySelector('.lightbox-close');
    var lastTrigger = null;

    Array.prototype.forEach.call(document.querySelectorAll('a[data-lightbox]'), function (a) {
      a.addEventListener('click', function (e) {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
        e.preventDefault();
        var thumb = a.querySelector('img');
        lastTrigger = a;
        img.src = a.getAttribute('href');
        img.alt = thumb ? thumb.alt : '';
        cap.innerHTML = a.getAttribute('data-caption') || '';
        dlg.showModal();
      });
    });
    closeBtn.addEventListener('click', function () { dlg.close(); });
    dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
    dlg.addEventListener('close', function () { img.src = ''; if (lastTrigger) lastTrigger.focus(); });
  })();

  /* ---------- Contact form (same Web3Forms endpoint as the current site) ---------- */
  (function form() {
    var f = document.querySelector('form.form');
    if (!f || !window.fetch || !window.FormData) return;
    var btn = f.querySelector('button[type="submit"]');
    var status = document.getElementById('form-status');
    var MAIL = '<a href="mailto:capuyanjohndel6@gmail.com">capuyanjohndel6@gmail.com</a>';
    var busy = false;
    var rd = f.querySelector('input[name="redirect"]');
    if (rd) rd.parentNode.removeChild(rd);

    function show(cls, html) { status.className = 'form-status ' + cls; status.innerHTML = html; }
    function attempt(payload, left) {
      var ctrl = window.AbortController ? new AbortController() : null;
      var timer = setTimeout(function () { if (ctrl) ctrl.abort(); }, 45000);
      return fetch('https://api.web3forms.com/submit', { method: 'POST', body: payload, headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' }, signal: ctrl ? ctrl.signal : undefined })
        .then(function (r) { clearTimeout(timer); return r.json().catch(function () { return { success: false }; }); })
        .catch(function () { clearTimeout(timer); return { success: false }; })
        .then(function (res) {
          res = res || {};
          var ok = res.success === true || res.success === 'true' || !!(res.body && res.body.success === true);
          if (ok) return true;
          if (left > 0) return new Promise(function (done) { setTimeout(done, 2000); }).then(function () { return attempt(payload, left - 1); });
          return false;
        });
    }
    f.addEventListener('submit', function (e) {
      if (!f.checkValidity()) return;
      e.preventDefault();
      if (busy) return;
      var honey = f.querySelector('[name="botcheck"]');
      if (honey && honey.checked) { show('is-ok', '<strong>Thank you!</strong> Your message was sent.'); return; }
      busy = true; btn.disabled = true; btn.textContent = 'Sending\u2026';
      show('is-sending', 'Sending your message\u2026 this can take up to a minute.');
      var data = {};
      new FormData(f).forEach(function (v, k) { if (k !== 'redirect' && k !== 'botcheck') data[k] = v; });
      attempt(JSON.stringify(data), 1).then(function (ok) {
        if (ok) { f.reset(); show('is-ok', '<strong>Thank you!</strong> Your message was sent. I\u2019ll reply by email.'); }
        else show('is-error', 'Sorry, your message could not be sent right now. Please email me directly at ' + MAIL + '. Your text is still in the form, so you can also try Send again in a minute.');
        btn.disabled = false; btn.textContent = 'Send message'; busy = false;
        try { status.focus({ preventScroll: true }); } catch (x) {}
      });
    });
  })();

  /* ---------- Thank-you focus for the no-JS redirect (#thanks) ---------- */
  (function thanks() {
    function go() {
      if (location.hash !== '#thanks') return;
      var t = document.getElementById('thanks');
      if (!t) return;
      t.focus({ preventScroll: true });
      t.scrollIntoView({ block: 'start' });
    }
    window.addEventListener('load', function () { setTimeout(go, 50); });
    window.addEventListener('hashchange', go);
  })();
})();
