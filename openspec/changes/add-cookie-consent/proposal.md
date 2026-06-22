## Why

The landing currently has no consent mechanism for non-essential client-side storage. Before any GDPR-sensitive processing (e.g. persisting contact-form submissions, analytics) can happen, the site needs an explicit, revocable, expiring consent signal. The contact form already uses `localStorage`-adjacent behavior and simulates a send; gating it behind consent brings the form in line with the "no processing without prior consent" principle and makes the consent banner functionally meaningful rather than decorative.

## What Changes

- Add a cookie/consent banner rendered on first paint when no valid consent record exists, with **Aceptar** and **Rechazar** controls (vanilla JS, accessible, locale Spanish).
- Persist the consent decision in `localStorage` under a dedicated key, storing the choice (`accepted` / `rejected`), a UTC timestamp, and a version tag.
- Re-show the banner automatically when the stored consent is older than a configurable TTL (default 12 months) or when the stored version is stale.
- Expose a small, dependency-free consent API (`getConsent()`, `isConsentActive()`, `onConsentChange`) that the rest of the codebase can query.
- **BREAKING (behavioral, to contact-form)**: the `#contacto` form SHALL NOT enter the `sending` state when no valid (active, `accepted`) consent record exists. Validation still runs; the submit is intercepted and the user is routed to the banner / shown an inline notice.
- Banner visuals and the new form-gating notice SHALL use the existing theme token system (`theme` spec) and honor `data-theme` light/dark.
- No network request is introduced; consent is purely client-side (consistent with the contact-form's "no backend" constraint).

## Capabilities

### New Capabilities
- `cookie-consent`: Banner UI, persistence model, expiry/refresh logic, consent query API, and accessibility contract for the accept/reject controls.

### Modified Capabilities
- `contact-form`: Add a new requirement that submission is gated on prior active consent (`accepted` + not expired), with a scenario describing the blocked-submit path and a scenario describing the resumed-submit path once consent is granted. Existing requirements (validation, states, panels, honeypot, theme tokens) are unchanged.

## Impact

- **New code**: consent banner markup in `src/index.html`, styles in `src/styles.css`, consent module + wiring in `src/script.js`.
- **Existing code touched**: `src/script.js` contact-form submit handler (consent check before `idle→sending`); `src/index.html` (banner host element + no-FOUC considerations); `src/styles.css` (banner + gating-notice rules under theme tokens).
- **Specs**: new `openspec/specs/cookie-consent/spec.md`; delta added to `openspec/specs/contact-form/spec.md`.
- **Dependencies**: none new — vanilla JS, existing `localStorage` + `matchMedia` patterns already established by the `theme` spec.
- **Risk**: low. Purely additive UI + a single behavioral gate on the form. No backend, no PII leaves the browser.
