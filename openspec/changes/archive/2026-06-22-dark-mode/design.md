## Context

The landing (`src/index.html` + `src/styles.css` + `src/script.js`) is a single-page static site for Galdakao Frigoríficos. It already defines a token table in `:root` (`--bg`, `--surface`, `--ink`, `--line`, `--accent`, …) but component rules hard-code literals in many places (`#fff`, `rgba(255,255,255,0.7)`, `#0a2540`, `linear-gradient(180deg, #fff 0%, #f3f8fc 100%)`, etc.). There is no theme system and no JS state beyond the mobile-nav toggle and the year stamp.

Constraints:
- No frameworks / no build step — vanilla HTML, CSS, JS served as-is.
- Must not flash the wrong theme on first paint (FOUC).
- Must work on evergreen browsers; `prefers-color-scheme` and `localStorage` are universally supported.
- Existing inline event handler on the contact form (`onsubmit="…"`) shows the project tolerates small inline scripts.

Stakeholders: marketing site visitors (end users), whoever maintains `src/` (single team, no external consumers of the CSS token names).

## Goals / Non-Goals

**Goals:**
- Single source of truth for theme: a `data-theme` attribute on `<html>` with value `light` or `dark`.
- Default to the OS preference (`prefers-color-scheme: dark`) when no manual choice is stored.
- Allow a manual override via a header button that persists in `localStorage`.
- Re-paint every surface — header, hero, logos strip, sections (alt + plain), features, cards, benefits, CTA banner, contact form, footer — by swapping tokens, not by touching component rules.
- Zero new runtime dependencies; zero build step.

**Non-Goals:**
- A third "auto / follow system" toggle state (binary light ↔ dark only for v1; see Open Questions).
- Per-section or per-component theming.
- Server-side persistence or user accounts.
- Replacing the existing color palette — dark tokens are derived from the light palette, not a rebrand.
- High-contrast / forced-colors (Windows High Contrast) mode — handled by UA, out of scope.

## Decisions

### 1. Token strategy: `:root` keeps light defaults, `[data-theme="dark"]` overrides

Light values stay in `:root` exactly where they are today. A `[data-theme="dark"]` block re-declares the subset of tokens that change. Components reference only tokens.

- **Why:** Keeps light mode bit-for-bit identical (no risk to current look) and concentrates the dark theme in one auditable block.
- **Alternative considered:** `@media (prefers-color-scheme: dark)` block inside `:root`. Rejected because it cannot be overridden by a manual `data-theme` choice without `!important` wars — the attribute selector has higher specificity than `:root` and wins cleanly.

### 2. `data-theme` on `<html>`, set inline in `<head>` before CSS paints

A ~10-line inline `<script>` in `<head>` reads `localStorage` and `matchMedia`, then sets `document.documentElement.dataset.theme` before the stylesheet applies. `script.js` only wires the toggle button afterward.

- **Why:** Avoids FOUC — the attribute is present before the first paint, so the correct palette applies immediately.
- **Alternative considered:** Set the attribute from `script.js` (deferred at end of body). Rejected: causes a visible flash of the default (light) theme on dark-mode systems.
- **Alternative considered:** Inline the whole toggle logic in `<head>`. Rejected: bigger inline footprint; keep `<head>` script to the minimum needed to set the attribute.

### 3. localStorage key `gf.theme`, values `light` | `dark`, absence = follow system

The toggle writes `'light'` or `'dark'` to `localStorage['gf.theme']`. When the key is absent, the inline script falls back to `matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'`.

- **Why:** Absence-as-auto avoids a third stored value while still letting us detect "user has not chosen". The button is a simple binary toggle, not a 3-state cycle.
- **Alternative considered:** Trinary stored value `'auto' | 'light' | 'dark'` with a 3-state button. Rejected for v1 complexity (see Open Questions).
- **Alternative considered:** Un-namespaced key `'theme'`. Rejected — namespacing avoids collisions if the site grows other subsites on the same origin.

### 4. Toggle button in header, between nav links and CTA

A `<button class="theme-toggle" aria-label="…" aria-pressed="…">` placed inside `.nav`, after `.nav-links` and before `.nav-cta`. It renders a sun / moon glyph via inline SVG and swaps icon + label based on `aria-pressed`.

- **Why:** Visible on every section (header is sticky), consistent with the existing button styling pattern, keyboard-reachable by default.
- **Alternative considered:** Icon-only button with `aria-label`. Chosen — but the label must update to "Activar modo oscuro" / "Activar modo claro" so screen-reader users know the destination state, not the current state.
- **Alternative considered:** Place in footer. Rejected — footer is below the fold; the toggle should be reachable without scrolling.

### 5. Live system-preference tracking while in "auto" mode

When `localStorage['gf.theme']` is absent and the user changes their OS preference at runtime, `script.js` listens to `matchMedia('(prefers-color-scheme: dark)').addEventListener('change', …)` and updates `data-theme` live.

- **Why:** Users who never touch the toggle still get a correct experience if they switch their OS from light to dark (or back) while the tab is open.
- **Alternative considered:** Only read the OS preference on load. Rejected — silently stale; the user has to reload.
- **Trade-off:** Once the user clicks the toggle, we stop listening (their explicit choice wins). Re-enabling "follow system" requires clearing the key — see Open Questions.

### 6. Token audit: replace every hard-coded color literal in component rules

A one-pass refactor of `styles.css` replaces literals with tokens. Where a component needs a variant not in the token table (e.g. the CTA banner's dark blue gradient), introduce a semantic token (`--cta-bg`, `--cta-bg-2`) rather than a hard-coded value.

- **Why:** Without this, dark mode will have light patches (e.g. `.logos { background: #fff }`, `.hero { … #fff … }`, `.form { background: #fff }`) that no `[data-theme="dark"]` override touches.
- **Alternative considered:** Override each offending selector in `[data-theme="dark"]`. Rejected — duplicates every component rule and rots fast.

## Risks / Trade-offs

- **FOUC if the inline `<head>` script fails or is deferred** → Keep it inline, synchronous, before `<link rel="stylesheet">`. No external module, no `defer`.
- **A hard-coded literal slips through the audit** → Grep `styles.css` for `#` and `rgba(` after the refactor; every remaining literal must be inside a `linear-gradient` that uses tokens or a documented exception.
- **Stale `localStorage['gf.theme']` after a future palette change** → Key is namespaced (`gf.theme`); if semantics change in the future, bump to `gf.theme.v2`.
- **Mobile nav uses `background: #fff` for the dropdown panel** → Replace with `var(--surface)` so dark mode doesn't show a white dropdown.
- **The hero's grid overlay uses `rgba(11, 18, 32, 0.04)`** → Replace with `var(--grid-line)` so the overlay tone follows the theme.
- **CTA banner is already dark in light mode** → Keep it dark in both themes; introduce `--cta-bg` / `--cta-bg-2` tokens that stay dark. Only text-soft and accent tokens change inside the CTA.
- **Accessibility: toggle state must be perceivable** → Use `aria-pressed` (boolean) plus a visible icon swap; do not rely on color alone.
- **Inline script in `<head>` is blocked by any future CSP** → Project has no CSP today; if one is added, the inline script needs a `nonce` or a `sha256-…` allowlist entry. Note in `tasks.md`.

## Migration Plan

1. Refactor `styles.css` token table and component rules (no behavior change yet — light mode must look identical).
2. Add inline `<head>` script + toggle button markup in `index.html`.
3. Wire toggle + `matchMedia` listener in `script.js`.
4. Manual smoke test: load with OS in light, OS in dark, click toggle, reload, change OS at runtime.
5. Rollback: revert the three files. `localStorage['gf.theme']` left behind is inert and harmless.

## Open Questions

1. **3-state toggle (auto / light / dark)?** Recommendation for v1: ship binary. If users ask to "return to system", add a long-press or a third click state in a follow-up change.
2. **Animate the theme transition?** A short `transition: background-color .15s, color .15s` on `body` and surfaces would smooth the switch but can cause jank on low-end mobiles. Recommendation: leave un-animated in v1; can be added later.
3. **Print stylesheet?** Dark backgrounds print badly. Out of scope for this change; a `@media print` reset is a separate change.
