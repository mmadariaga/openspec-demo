## 1. CSS token refactor (no behavior change)

- [ ] 1.1 Audit `src/styles.css` for every hard-coded color literal (`#…`, `rgb(...)`, `rgba(...)`) outside `:root`; list each occurrence and the token it should map to.
- [ ] 1.2 Introduce new semantic tokens in `:root` for currently-hard-coded values that have no token yet (e.g. `--cta-bg`, `--cta-bg-2`, `--grid-line`, `--nav-panel-bg`, `--form-bg`, `--form-ok-bg`, `--form-ok-fg`, `--footer-fg`, `--footer-fg-soft`, `--footer-line`).
- [ ] 1.3 Replace every hard-coded literal in component rules with the matching token; keep gradients' stops as tokens or as the new semantic gradient tokens.
- [ ] 1.4 Replace `.site-header` background `rgba(255,255,255,0.85)` with a token (`--header-bg`) that supports alpha; ensure backdrop-filter still works in both themes.
- [ ] 1.5 Replace `.logos { background: #fff }`, `.feature { background: #fff }`, `.card { background: #fff }`, `.benefit { background: #fff }`, `.form { background: #fff }`, `.field input/textarea { background: #fff }`, `.hero-stats li { background: rgba(255,255,255,0.7) }`, and the mobile-nav dropdown `background: #fff` with tokens.
- [ ] 1.6 Replace hero grid overlay `rgba(11,18,32,0.04)` with `var(--grid-line)` and the hero gradient `#fff → #f3f8fc` with tokens (`--hero-bg-1`, `--hero-bg-2`).
- [ ] 1.7 Replace the cube faces' light-blue gradients with tokens (`--cube-front-1`, `--cube-front-2`, `--cube-side-1`, `--cube-side-2`, `--cube-top-1`, `--cube-top-2`, `--fridge-1`, `--fridge-2`, `--fridge-divider`, `--fridge-handle`) so dark mode can recolor the visual.
- [ ] 1.8 Visually verify light mode is bit-for-bit identical to the pre-change page (open `src/index.html` in a browser and compare against a screenshot / git diff of the rendered output).

## 2. Dark theme token overrides

- [ ] 2.1 Add a `[data-theme="dark"]` block that re-declares every token from `:root` with dark-mode values: `--bg`, `--bg-2`, `--bg-alt`, `--surface`, `--line`, `--ink`, `--ink-2`, `--ink-3`, `--accent`, `--accent-2`, `--accent-soft`, `--shadow`, `--shadow-strong`, plus the new semantic tokens from 1.2.
- [ ] 2.2 Pick dark palette values that preserve WCAG AA contrast against text (target `--ink` on `--surface` ≥ 7:1 for body text; `--ink-2` ≥ 4.5:1; accent on surface ≥ 4.5:1).
- [ ] 2.3 Keep the CTA banner dark in both themes: `--cta-bg` / `--cta-bg-2` stay dark; only `--cta-fg-soft` and `--cta-accent` adapt inside the CTA.
- [ ] 2.4 Tune the cube visual for dark mode so its faces, fridge, and snow do not disappear against the dark hero background (raise accent saturation / add a subtle outline via `--cube-outline`).
- [ ] 2.5 Manually toggle `data-theme="dark"` on `<html>` via DevTools and walk every section (header, hero, logos, sobre-nosotros, productos, por-que, CTA, contacto, footer, mobile nav dropdown) — confirm no light patches and no low-contrast text.

## 3. Inline no-FOUC script in `<head>`

- [ ] 3.1 In `src/index.html`, add a synchronous `<script>` block in `<head>` (before `<link rel="stylesheet">`) that reads `localStorage['gf.theme']` and, if absent, falls back to `matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'`; then sets `document.documentElement.dataset.theme` to the resolved value.
- [ ] 3.2 Confirm the script is small (~10 lines), inline, and has no `defer` / `async` / external src.
- [ ] 3.3 Reload the page with OS in dark mode and no stored preference — verify the first painted frame is dark (no light flash).
- [ ] 3.4 Reload with `localStorage['gf.theme'] = 'light'` set and OS in dark mode — verify the first painted frame is light (no dark flash).

## 4. Header toggle markup

- [ ] 4.1 Add `<button class="theme-toggle" id="themeToggle" aria-label="Activar modo oscuro" aria-pressed="false" type="button"></button>` inside `.nav`, between `.nav-links` and `.nav-cta`.
- [ ] 4.2 Put inline SVG sun and moon glyphs inside the button (one hidden via CSS based on `aria-pressed` / `data-theme`).
- [ ] 4.3 Add a `.theme-toggle` CSS rule: transparent background, `var(--ink)` stroke, sized to match the nav height (40×40), `cursor: pointer`, `border-radius: 999px`, hover background `var(--accent-soft)`.
- [ ] 4.4 Ensure the toggle is visible on mobile (it must NOT be hidden by the `@media (max-width: 880px) { .nav-links, .nav-cta { display: none } }` rule — give it its own slot next to `.nav-toggle`).

## 5. Toggle wiring in `script.js`

- [ ] 5.1 Read the current `data-theme` from `document.documentElement.dataset.theme`.
- [ ] 5.2 On `themeToggle` click: flip `data-theme` to the opposite value, write it to `localStorage['gf.theme']`, update `aria-pressed` and `aria-label` on the button, and swap the visible icon.
- [ ] 5.3 Add a `syncToggleUI()` helper that sets `aria-pressed`, `aria-label` ("Activar modo oscuro" when light, "Activar modo claro" when dark), and the icon visibility from the current `data-theme`; call it on init and after every toggle.
- [ ] 5.4 Add a `matchMedia('(prefers-color-scheme: dark)').addEventListener('change', …)` listener that, only when `localStorage['gf.theme']` is unset, updates `data-theme` and calls `syncToggleUI()`.
- [ ] 5.5 When the user clicks the toggle, the `matchMedia` listener becomes effectively inactive for the session because the stored value takes precedence on next load; document this in a brief comment near the listener.

## 6. Accessibility & keyboard

- [ ] 6.1 Verify the toggle is reachable via Tab in desktop nav and in mobile nav.
- [ ] 6.2 Verify Enter and Space both activate the toggle (native `<button>` behavior — confirm no `preventDefault` gets in the way).
- [ ] 6.3 Verify `aria-pressed` and `aria-label` update correctly when toggling via keyboard only (DevTools Accessibility pane).
- [ ] 6.4 Verify the visible icon (sun/moon) conveys state without relying on color — test by taking a grayscale screenshot.

## 7. Verification

- [ ] 7.1 Run `grep -nE '#[0-9a-fA-F]{3,8}\b|rgba?\(' src/styles.css` and confirm every remaining match is inside `:root`, `[data-theme="dark"]`, or a `linear-gradient`/`radial-gradient` whose stops are documented tokens.
- [ ] 7.2 Smoke test matrix: {OS light, OS dark} × {no stored pref, stored 'light', stored 'dark'} × {desktop, mobile width 375px} — confirm correct initial theme and no FOUC for all 12 cells.
- [ ] 7.3 Smoke test: with no stored pref, switch OS from light to dark at runtime → page goes dark live; switch back → page goes light live. Then click the toggle → page flips and stays after reload.
- [ ] 7.4 Run any project lint / format command if present (none today — skip; if one is added later, run it).
- [ ] 7.5 Update or add an `AGENTS.md` note with the smoke-test command (open `src/index.html` directly in a browser) so future agents know how to verify.
