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
})();
