document.getElementById('year').textContent = new Date().getFullYear();

const toggle = document.getElementById('navToggle');
const header = document.querySelector('.site-header');
if (toggle) {
  toggle.addEventListener('click', () => header.classList.toggle('is-open'));
  document.querySelectorAll('.nav-links a').forEach(a =>
    a.addEventListener('click', () => header.classList.remove('is-open'))
  );
}

const observer = new IntersectionObserver(
  entries => entries.forEach(e => { if (e.isIntersecting) e.target.classList.add('in'); }),
  { threshold: 0.12 }
);
document.querySelectorAll('.feature, .card, .benefit').forEach(el => observer.observe(el));

/* ---------- Theme toggle ---------- */
var themeToggle = document.getElementById('themeToggle');
var THEME_KEY = 'gf.theme';

function syncToggleUI() {
  var current = document.documentElement.dataset.theme;
  var isDark = current === 'dark';
  themeToggle.setAttribute('aria-pressed', String(isDark));
  themeToggle.setAttribute('aria-label', isDark ? 'Activar modo claro' : 'Activar modo oscuro');
}

if (themeToggle) {
  syncToggleUI();
  themeToggle.addEventListener('click', function () {
    var current = document.documentElement.dataset.theme;
    var next = current === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    localStorage.setItem(THEME_KEY, next);
    syncToggleUI();
  });
}

/* Follow OS preference live, but only while no manual override is stored.
   Once the user clicks the toggle, localStorage['gf.theme'] is set and the
   stored value takes precedence on next load, so this listener becomes
   effectively inactive for the remainder of the session. */
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', function (e) {
  if (localStorage.getItem(THEME_KEY)) return;
  document.documentElement.dataset.theme = e.matches ? 'dark' : 'light';
  if (themeToggle) syncToggleUI();
});

/* ---------- Consent banner ---------- */
(function () {
  var CONSENT_KEY = 'gf.consent';
  var CONSENT_VERSION = 1;
  var CONSENT_TTL_MS = 12 * 30 * 24 * 60 * 60 * 1000;

  var bannerHost = document.getElementById('cc-banner');
  var subscribers = [];

  function readRecord() {
    try {
      var raw = localStorage.getItem(CONSENT_KEY);
      if (!raw) return null;
      var parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return null;
      if (typeof parsed.v !== 'number' || typeof parsed.choice !== 'string' || typeof parsed.ts !== 'number') return null;
      if (parsed.choice !== 'accepted' && parsed.choice !== 'rejected') return null;
      return { v: parsed.v, choice: parsed.choice, ts: parsed.ts };
    } catch (e) {
      return null;
    }
  }

  function isConsentActive() {
    var r = readRecord();
    if (!r) return false;
    if (r.choice !== 'accepted') return false;
    if (Date.now() - r.ts >= CONSENT_TTL_MS) return false;
    if (r.v !== CONSENT_VERSION) return false;
    return true;
  }

  /* A record is "live" (suppresses the banner) when it exists, matches the
     code's version, and has not expired — regardless of choice. A rejected
     record stays banner-hidden until the TTL elapses, matching design D2. */
  function hasLiveRecord() {
    var r = readRecord();
    if (!r) return false;
    if (r.v !== CONSENT_VERSION) return false;
    if (Date.now() - r.ts >= CONSENT_TTL_MS) return false;
    return true;
  }

  function writeRecord(choice) {
    var record = { v: CONSENT_VERSION, choice: choice, ts: Date.now() };
    try {
      localStorage.setItem(CONSENT_KEY, JSON.stringify(record));
    } catch (e) {
      /* localStorage might be unavailable; nothing we can do, fail silently. */
    }
  }

  function notifySubscribers(detail) {
    subscribers.slice().forEach(function (cb) {
      try { cb(detail); } catch (e) { /* ignore listener errors */ }
    });
    try {
      document.dispatchEvent(new CustomEvent('gf:consent-change', { detail: detail }));
    } catch (e) { /* ignore */ }
  }

  function hideBanner() {
    if (bannerHost) {
      bannerHost.hidden = true;
      bannerHost.textContent = '';
    }
  }

  function renderBanner() {
    if (!bannerHost) return;
    bannerHost.textContent = '';

    var dialog = document.createElement('div');
    dialog.setAttribute('role', 'dialog');
    dialog.setAttribute('aria-modal', 'false');
    dialog.setAttribute('aria-labelledby', 'cc-title');
    dialog.setAttribute('aria-describedby', 'cc-summary');

    var inner = document.createElement('div');
    inner.className = 'cc-inner';

    var text = document.createElement('div');
    text.className = 'cc-text';

    var heading = document.createElement('h2');
    heading.id = 'cc-title';
    heading.className = 'cc-title';
    heading.textContent = 'Consentimiento de almacenamiento';

    var summary = document.createElement('p');
    summary.id = 'cc-summary';
    summary.className = 'cc-summary';
    summary.textContent = 'Guardamos tu decisión sobre el almacenamiento en este navegador. No usamos cookies ni enviamos datos a terceros. Puedes aceptar o rechazar.';

    text.appendChild(heading);
    text.appendChild(summary);

    var actions = document.createElement('div');
    actions.className = 'cc-actions';

    var acceptBtn = document.createElement('button');
    acceptBtn.type = 'button';
    acceptBtn.className = 'cc-btn-accept';
    acceptBtn.textContent = 'Aceptar';

    var rejectBtn = document.createElement('button');
    rejectBtn.type = 'button';
    rejectBtn.className = 'cc-btn-reject';
    rejectBtn.textContent = 'Rechazar';

    acceptBtn.addEventListener('click', function () {
      writeRecord('accepted');
      hideBanner();
      notifySubscribers({ choice: 'accepted', active: true });
    });
    rejectBtn.addEventListener('click', function () {
      writeRecord('rejected');
      hideBanner();
      notifySubscribers({ choice: 'rejected', active: false });
    });

    actions.appendChild(acceptBtn);
    actions.appendChild(rejectBtn);

    inner.appendChild(text);
    inner.appendChild(actions);
    dialog.appendChild(inner);
    bannerHost.appendChild(dialog);
    bannerHost.hidden = false;

    /* Move focus to the heading first (it's not focusable by default so Chrome
       will land on the first focusable, the accept button). We make the heading
       focusable briefly so screen readers announce it, then move focus to the
       accept button. */
    heading.tabIndex = -1;
    if (heading.focus) {
      try { heading.focus({ preventScroll: true }); } catch (e) { heading.focus(); }
    }
  }

  function onConsentChange(cb) {
    if (typeof cb !== 'function') return function () {};
    subscribers.push(cb);
    return function () {
      var i = subscribers.indexOf(cb);
      if (i !== -1) subscribers.splice(i, 1);
    };
  }

  window.GF_CONSENT = {
    getConsent: readRecord,
    isConsentActive: isConsentActive,
    onConsentChange: onConsentChange
  };

  function init() {
    if (!bannerHost) return;
    if (hasLiveRecord()) {
      hideBanner();
    } else {
      renderBanner();
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();

/* ---------- Contact form ---------- */
(function () {
  var form = document.getElementById('contactForm');
  if (!form) return;

  var SIM_DELAY = 1200;
  var LABEL_DEFAULT = 'Enviar mensaje';
  var LABEL_SENDING = 'Enviando…';
  var LABEL_RETRY = 'Reintentar';

  var EMAIL_RE = /^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?)*$/;
  var PHONE_RE = /^(\+34)?[6-9]\d{8}$/;

  var ERRORS = {
    name: 'Introduce tu nombre y apellidos.',
    email_required: 'Introduce tu email.',
    email_format: 'El email no es válido.',
    phone: 'El teléfono no es válido. Usa un número español de 9 dígitos (6–9).',
    message: 'Cuéntanos qué necesitas.'
  };

  var VALIDATED = ['name', 'email', 'phone', 'message'];

  var submitBtn = document.getElementById('cf-submit');
  var submitLabel = document.getElementById('cf-submit-label');
  var successPanel = document.getElementById('cf-success');
  var errorPanel = document.getElementById('cf-error-panel');
  var consentReviewBtn = document.getElementById('cf-consent-review');
  var resetBtn = document.getElementById('cf-reset');
  var honeypot = form.querySelector('.hp-field');

  function field(name) {
    return form.querySelector('[name="' + name + '"]');
  }

  function errorEl(name) {
    return document.getElementById('cf-' + name + '-error');
  }

  var VALIDATORS = {
    name: function (v) {
      return v.trim().length > 0 ? null : ERRORS.name;
    },
    email: function (v) {
      var t = v.trim();
      if (t.length === 0) return ERRORS.email_required;
      return EMAIL_RE.test(t) ? null : ERRORS.email_format;
    },
    phone: function (v) {
      var t = v.trim();
      if (t.length === 0) return null;
      var stripped = t.replace(/[\s.-]/g, '');
      return PHONE_RE.test(stripped) ? null : ERRORS.phone;
    },
    message: function (v) {
      return v.trim().length > 0 ? null : ERRORS.message;
    }
  };

  function validateField(name) {
    var el = field(name);
    if (!el) return true;
    var msg = VALIDATORS[name](el.value);
    var err = errorEl(name);
    if (msg) {
      el.setAttribute('aria-invalid', 'true');
      if (err) {
        err.textContent = msg;
        err.hidden = false;
      }
      return false;
    }
    el.removeAttribute('aria-invalid');
    if (err) {
      err.hidden = true;
      err.textContent = '';
    }
    return true;
  }

  function clearError(name) {
    var el = field(name);
    if (!el) return;
    el.removeAttribute('aria-invalid');
    var err = errorEl(name);
    if (err) {
      err.hidden = true;
      err.textContent = '';
    }
  }

  function setState(next) {
    form.setAttribute('data-state', next);
    if (next === 'idle') {
      submitBtn.hidden = false;
      submitBtn.disabled = false;
      submitLabel.textContent = LABEL_DEFAULT;
      successPanel.hidden = true;
      errorPanel.hidden = true;
    } else if (next === 'sending') {
      submitBtn.hidden = false;
      submitBtn.disabled = true;
      submitLabel.textContent = LABEL_SENDING;
      successPanel.hidden = true;
      errorPanel.hidden = true;
    } else if (next === 'success') {
      submitBtn.hidden = true;
      submitBtn.disabled = false;
      successPanel.hidden = false;
      errorPanel.hidden = true;
    } else if (next === 'error') {
      submitBtn.hidden = false;
      submitBtn.disabled = false;
      submitLabel.textContent = LABEL_RETRY;
      successPanel.hidden = true;
      errorPanel.hidden = false;
    } else if (next === 'consent-required') {
      submitBtn.hidden = false;
      submitBtn.disabled = false;
      submitLabel.textContent = LABEL_DEFAULT;
      successPanel.hidden = true;
      errorPanel.hidden = true;
    }
  }

  function shouldForceError() {
    if (form.hasAttribute('data-cf-force-error')) return true;
    return new URLSearchParams(window.location.search).get('cf-error') === '1';
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();

    if (honeypot && honeypot.value.trim().length > 0) {
      setState('success');
      return;
    }

    if (!window.GF_CONSENT || !window.GF_CONSENT.isConsentActive()) {
      setState('consent-required');
      var acceptBtn = document.querySelector('#cc-banner .cc-btn-accept');
      if (acceptBtn && !document.getElementById('cc-banner').hidden) {
        acceptBtn.focus();
      } else if (consentReviewBtn) {
        consentReviewBtn.focus();
      }
      return;
    }

    var firstInvalid = null;
    VALIDATED.forEach(function (name) {
      if (!validateField(name) && !firstInvalid) {
        firstInvalid = field(name);
      }
    });

    if (firstInvalid) {
      firstInvalid.focus();
      return;
    }

    setState('sending');
    setTimeout(function () {
      setState(shouldForceError() ? 'error' : 'success');
    }, SIM_DELAY);
  });

  VALIDATED.forEach(function (name) {
    var el = field(name);
    if (!el) return;
    el.addEventListener('input', function () {
      if (el.getAttribute('aria-invalid') === 'true') {
        var msg = VALIDATORS[name](el.value);
        if (!msg) clearError(name);
      }
    });
  });

  resetBtn.addEventListener('click', function () {
    VALIDATED.forEach(function (name) {
      var el = field(name);
      if (el) el.value = '';
      clearError(name);
    });
    var company = field('company');
    if (company) company.value = '';
    if (honeypot) honeypot.value = '';
    setState('idle');
    var first = field('name');
    if (first) first.focus();
  });

  if (consentReviewBtn) {
    consentReviewBtn.addEventListener('click', function () {
      var banner = document.getElementById('cc-banner');
      var acceptBtn = banner ? banner.querySelector('.cc-btn-accept') : null;
      if (acceptBtn && !banner.hidden) {
        acceptBtn.focus();
      } else {
        consentReviewBtn.focus();
      }
    });
  }

  if (window.GF_CONSENT && typeof window.GF_CONSENT.onConsentChange === 'function') {
    window.GF_CONSENT.onConsentChange(function (detail) {
      if (detail && detail.active && form.getAttribute('data-state') === 'consent-required') {
        setState('idle');
      }
    });
  }
})();
