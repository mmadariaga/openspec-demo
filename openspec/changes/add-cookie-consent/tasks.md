## 1. HTML scaffolding

- [ ] 1.1 Add `<div id="cc-banner" hidden></div>` host element at the end of `<body>` in `src/index.html` (before the `<script src="script.js">` tag)
- [ ] 1.2 Add a `#cf-consent-notice` panel with `role="alert"` and `hidden` inside the `#contactForm` (alongside `#cf-success` and `#cf-error-panel`), with a short Spanish message and a "Revisar consentimiento" button
- [ ] 1.3 Verify the banner host is empty and `hidden` by default so JS controls visibility

## 2. Consent tokens (styles)

- [ ] 2.1 Add `--consent-bg`, `--consent-surface`, `--consent-text`, `--consent-border`, `--consent-accent`, `--consent-shadow` to `:root` in `src/styles.css`
- [ ] 2.2 Add the matching overrides under `[data-theme="dark"]` for every `--consent-*` token
- [ ] 2.3 Add `--form-consent-bg`, `--form-consent-text`, `--form-consent-border` to `:root` and `[data-theme="dark"]` for the form's consent notice panel
- [ ] 2.4 Grep `src/styles.css` excluding the `:root` and `[data-theme="dark"]` blocks and confirm zero hard-coded color literals in the new `#cc-banner` / `.cc-*` / `#cf-consent-notice` rules

## 3. Banner styles

- [ ] 3.1 Add `#cc-banner` fixed-position bottom-anchored layout rule (mobile-first, then a `min-width` media query for wider viewports)
- [ ] 3.2 Add `.cc-inner`, `.cc-title`, `.cc-actions`, `.cc-btn-accept`, `.cc-btn-reject` rules using only `--consent-*` tokens
- [ ] 3.3 Add an entrance animation rule gated behind `@media (prefers-reduced-motion: no-preference)` so reduced-motion users see no motion
- [ ] 3.4 Verify the banner is readable in both `data-theme="light"` and `data-theme="dark"` (walk the DevTools Rendering matrix)

## 4. Consent notice styles (form)

- [ ] 4.1 Add `#cf-consent-notice` styling keyed off `[data-state="consent-required"]` using `--form-consent-*` tokens
- [ ] 4.2 Ensure the notice is hidden under the other four `data-state` values (`idle`, `sending`, `success`, `error`) by the existing panel-visibility rules
- [ ] 4.3 Verify the notice is readable in dark mode

## 5. Consent module (script.js)

- [ ] 5.1 Define constants `CONSENT_KEY = 'gf.consent'`, `CONSENT_VERSION = 1`, `CONSENT_TTL_MS = 12 * 30 * 24 * 60 * 60 * 1000` at the top of the new consent IIFE in `src/script.js`
- [ ] 5.2 Implement `readRecord()` that parses `localStorage['gf.consent']` and returns a normalized record or `null` (tolerating malformed JSON and missing fields without throwing)
- [ ] 5.3 Implement `isConsentActive()` per the spec: `choice === 'accepted'` AND `Date.now() - ts < CONSENT_TTL_MS` AND `v === CONSENT_VERSION`
- [ ] 5.4 Implement `writeRecord(choice)` that writes `{ v: CONSENT_VERSION, choice, ts: Date.now() }` to `gf.consent`
- [ ] 5.5 Implement `renderBanner()` that builds the banner DOM (`role="dialog"`, `aria-modal="false"`, `aria-labelledby` → heading id, `aria-describedby` → summary id, **Aceptar** / **Rechazar** `<button type="button">`s) into `#cc-banner` and un-hides it
- [ ] 5.6 Move keyboard focus to the banner heading (or **Aceptar** button) on first show, and announce via the dialog semantics
- [ ] 5.7 Wire **Aceptar** → `writeRecord('accepted')` + hide banner + dispatch `gf:consent-change` with `detail: { choice: 'accepted', active: true }` + notify `onConsentChange` subscribers
- [ ] 5.8 Wire **Rechazar** → `writeRecord('rejected')` + hide banner + dispatch `gf:consent-change` with `detail: { choice: 'rejected', active: false }` + notify subscribers
- [ ] 5.9 On `DOMContentLoaded`, call `readRecord()` + `isConsentActive()`; if inactive, call `renderBanner()`; else leave `#cc-banner` hidden
- [ ] 5.10 Expose `window.GF_CONSENT = { getConsent: readRecord, isConsentActive, onConsentChange }` where `onConsentChange(cb)` registers a subscriber and returns an unsubscribe function; no consent-writing member is exposed
- [ ] 5.11 Confirm no cookie is set and no network call is made anywhere in the consent module

## 6. Contact-form gating (script.js)

- [ ] 6.1 In the contact-form IIFE's submit handler, after the honeypot short-circuit and BEFORE the `VALIDATED.forEach(validateField)` loop, call `window.GF_CONSENT.isConsentActive()`; if false, transition to `consent-required` and return early (no validation, no `sending`, no simulated send)
- [ ] 6.2 Extend `setState()` to handle `consent-required`: show `#cf-consent-notice`, keep submit button enabled with default label, hide success/error panels
- [ ] 6.3 Move keyboard focus to the banner's **Aceptar** button when entering `consent-required` (or to the `#cf-consent-notice` "Revisar consentimiento" button if the banner is not currently visible)
- [ ] 6.4 Register a `window.GF_CONSENT.onConsentChange` listener inside the form IIFE: when `active` becomes `true` and the form is in `consent-required`, transition to `idle`, hide `#cf-consent-notice`, and reset the submit button label — do NOT auto-submit
- [ ] 6.5 Confirm the honeypot short-circuit still fires regardless of consent state (honeypot-filled → `success` directly, never entering `consent-required`)

## 7. Smoke testing

- [ ] 7.1 Serve `src/` over HTTP: `python -m http.server 8765 --directory src` and open `http://localhost:8765/index.html`
- [ ] 7.2 With `localStorage['gf.consent']` cleared, confirm the banner appears on first paint, focus is on the banner heading/Aceptar, and both buttons are reachable by Tab
- [ ] 7.3 Click **Aceptar**; confirm banner hides, `gf.consent` holds `{ v: 1, choice: "accepted", ts: ~now }`, and `window.GF_CONSENT.isConsentActive()` returns `true`
- [ ] 7.4 Reload; confirm the banner stays hidden
- [ ] 7.5 Set `localStorage['gf.consent']` to `{ v: 1, choice: "accepted", ts: Date.now() - 13*30*24*60*60*1000 }`; reload; confirm the banner re-appears (expired)
- [ ] 7.6 Set `localStorage['gf.consent']` to `{ v: 1, choice: "rejected", ts: Date.now() }`; reload; confirm banner hidden and the contact form's submit with valid fields enters `consent-required` (not `sending`) and shows `#cf-consent-notice` with `role="alert"`
- [ ] 7.7 While in `consent-required`, click the banner's **Aceptar**; confirm the form returns to `idle`, the notice hides, and the user can then submit normally (enters `sending`)
- [ ] 7.8 Confirm honeypot fill still short-circuits to `success` regardless of consent state
- [ ] 7.9 Walk the theme × consent matrix: {light, dark} × {no record, accepted, rejected, expired} × {desktop, 375px mobile}; confirm banner + notice render correctly in every cell
- [ ] 7.10 DevTools → Rendering → Emulate `prefers-reduced-motion: reduce`; confirm the banner's entrance animation does not run
- [ ] 7.11 DevTools → Network; perform an accept and a reject; confirm zero network requests
- [ ] 7.12 DevTools → Application → Cookies; confirm no cookies are set by the consent flow
