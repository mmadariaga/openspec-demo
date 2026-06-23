<!--
  /opsx:propose dark-mode

  Añade modo oscuro a la landing. Respeta prefers-color-scheme del sistema y
  permite un override manual con un botón en el header que persiste la
  preferencia en localStorage. Sin frameworks: usa CSS custom properties y un
  atributo data-theme en <html>. Debe aplicar a todas las secciones y al footer.
-->

## Why

The landing is light-only and ignores the OS preference of users who run their systems in dark mode, which is a growing share of visitors on a technical B2B site. Adding a native, persistent dark theme improves perceived modernity, accessibility and battery life on OLED screens without adopting any UI framework.

## What Changes

- Introduce a CSS custom-property based theming system driven by a `data-theme` attribute on `<html>`, with `light` and `dark` values.
- Respect the user's OS preference via `prefers-color-scheme: dark` as the initial default when no manual preference is stored.
- Add a manual theme toggle button in the site header that overrides the system preference and persists the choice in `localStorage` under a `theme` key.
- Repaint every surface (header, hero, logos strip, sections, feature cards, product cards, benefits, CTA banner, contact form and footer) using tokens — no hard-coded colors in component rules.
- Remove hard-coded color literals (`#fff`, `#0b1220`, `rgba(...)`) from component CSS in favor of tokens, so a single token swap re-themes the whole page.
- **BREAKING** (internal): the `:root` token table is reorganized into `:root` (defaults / light) and `[data-theme="dark"]` (dark overrides); any external consumer relying on the current `--bg` / `--surface` values must adapt.

## Capabilities

### New Capabilities
- `theme`: Theme selection and persistence for the landing — covers system-preference detection, manual override via a header toggle, persistence in `localStorage`, and token-driven repainting of every section and the footer.

### Modified Capabilities
<!-- None — no existing specs in openspec/specs/. -->

## Impact

- **Code**: `src/index.html` (add toggle button + inline no-flash script), `src/styles.css` (token refactor + `[data-theme="dark"]` overrides), `src/script.js` (toggle wiring + localStorage + system listener).
- **APIs**: Web Platform — `localStorage`, `matchMedia('(prefers-color-scheme: dark)')`, `MutationObserver` not required.
- **Dependencies**: No new runtime dependencies; Google Fonts CSS already loaded.
- **Compatibility**: All evergreen browsers; `prefers-color-scheme` and `localStorage` are universally supported. No-FOUC inline script required to avoid flash of light theme on dark-mode systems.
- **Accessibility**: Toggle must be a `<button>` with `aria-label` / `aria-pressed`, keyboard reachable, and reflect state in the label.
