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
