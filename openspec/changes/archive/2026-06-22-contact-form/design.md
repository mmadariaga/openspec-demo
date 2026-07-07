## Context

The landing (`src/index.html` + `src/styles.css` + `src/script.js`) is a static site with no build step and no backend. The `#contacto` form currently has an inline `onsubmit="event.preventDefault(); this.querySelector('.form-ok').hidden = false;"` that fakes success unconditionally. `src/script.js` already follows a vanilla-JS, no-dependency style (theme toggle, nav toggle, IntersectionObserver). CSS uses theme tokens (`--form-bg`, `--form-ok-bg`, `--form-ok-fg`, `--accent`, `--line`, `--focus-ring`) with `[data-theme="dark"]` overrides, per the existing `theme` spec. The form is a 2-column grid (`.form` / `.field` / `.field-full`) with fields: `name` (required), `company` (optional), `email` (required), `phone` (optional), `message` (required textarea), and a single `.form-ok` success paragraph.

## Goals / Non-Goals

**Goals:**
- Replace the fake inline handler with real, vanilla-JS client-side behavior in `src/script.js`.
- Validate required + format constraints with inline, accessible, per-field error messaging.
- Implement an idle → sending → {success | error} lifecycle with clear visual feedback.
- Add a honeypot anti-spam field that silently absorbs bot submissions.
- Simulate the network send with a `setTimeout` delay (no backend, no fetch).
- Keep everything accessible: `aria-invalid`, `aria-describedby`, focus to first error, `role` on status panels.
- Stay consistent with the existing theme-token system (light + dark variants for new visuals).

**Non-Goals:**
- No backend, no email service, no `fetch`/XHR. The "send" is purely simulated.
- No real persistence of submissions.
- No CAPTCHA, no rate-limiting, no CSRF token (honeypot only).
- No i18n framework; messages are hardcoded Spanish strings, matching the rest of the page.
- No change to the theme spec's requirements; new form surfaces simply reuse the token system.

## Decisions

### 1. Use `novalidate` + JS-driven validation (not native bubbles)
The form gets `novalidate` so the browser's native validation UI doesn't compete with our inline messaging. We still keep `required`, `type="email"`, `type="tel"` on inputs for semantics and to honor `:invalid` styling hooks. **Alternatives:** rely on native validation — rejected because native bubbles are not styled, not per-field-localized to our layout, and cannot drive our `aria-describedby`/focus flow.

### 2. Validation runs on submit; errors clear on `input`
On `submit`, validate all fields, set `aria-invalid` + show the field's error element, then focus the first invalid field. Each field clears its own error on the next `input` event (so the user gets immediate forgiveness as they type). **Alternatives:** validate on every `input`/`blur` globally — rejected as noisier and more state to manage; submit-then-clear-on-input is the standard progressive pattern.

### 3. Pragmatic format patterns
- **Email:** HTML5-spec email regex (`^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?)*$`). Mirrors `type="email"` semantics but in JS so we control the message.
- **Phone (optional):** when non-empty, must match `^(\+34[\s.-]?)?[6-9]\d{8}$` (Spanish 9-digit mobile/landline, optional `+34`, separators ignored by stripping before match). **Alternatives:** accept any digits — rejected; the page is a local Bizkaia business, a Spain-scoped pattern is appropriate and more honest than no check.

### 4. State machine via `data-state` on the form
The `<form>` carries `data-state` ∈ `{idle, sending, success, error}`. CSS keys off `[data-state="..."]`. JS owns transitions. This keeps state observable in the DOM (testable, snapshot-friendly) and lets CSS drive all visual feedback without JS toggling classes piecemeal. **Alternatives:** toggle multiple classes (`is-sending`, `is-error`, …) — rejected; a single attribute is a smaller, clearer contract.

### 5. Submission lifecycle
- `idle → sending`: disable submit button, swap label to "Enviando…" + CSS spinner, start `setTimeout(SIM_DELAY)` (~1200ms).
- `sending → success`: show success panel (`role="status"`), hide the submit button, reveal a "Enviar otro mensaje" reset control. Fields remain visible but non-editable focus is moved to the success panel.
- `sending → error`: show error panel (`role="alert"`), re-enable submit button with label "Reintentar".
- `success → idle` (via "Enviar otro mensaje"): clear all fields + errors, hide panels, restore button label, return focus to the first field.
- `error → sending` (via "Reintentar"): same as a normal submit.

**Alternatives:** random simulated failures — rejected as flaky and dishonest (real users would see fake errors). Instead the default simulated send always succeeds; the error path is fully wired and exercised via an explicit, deterministic test hook (Decision 7).

### 6. Honeypot
A visually-hidden field named `website` (attractive to bots), `tabindex="-1"`, `autocomplete="off"`, `aria-hidden="true"`, positioned off-screen via a dedicated `.hp-field` class (NOT `display:none`, since some bots skip hidden elements — we want them to fill it). On submit, if the honeypot has a non-empty value: transition straight to `success` UI with **no** `setTimeout` delay and **no** further processing (silently absorbed). Real users never see or tab to it. **Alternatives:** `display:none` honeypot — rejected (less effective); time-based honeypot (submit too fast) — rejected (adds false positives, complexity).

### 7. Error state is reachable via a deterministic test hook, not random failure
To keep the simulation honest (we don't show fake random errors to real visitors) while still implementing and exercising the full error lifecycle, the simulated send resolves to `error` when a flag is present: either a `data-cf-force-error` attribute on the `<form>` or `?cf-error=1` in the URL. Without the flag, the send always resolves to `success`. This makes the error path demonstrable in QA and snapshots without lying to real users. **Alternatives:** 10% random failure — rejected (flaky tests, bad UX); no error trigger at all — rejected (user explicitly asked for an error state with visual feedback).

### 8. Status panels replace `.form-ok`
The single `<p class="form-ok">` is removed. Two dedicated panels are added inside the form: a success panel and an error panel, each `hidden` by default and revealed by `data-state`. They use `role="status"` (success) and `role="alert"` (error) so screen readers announce them. New tokens `--form-err-bg`/`--form-err-fg` and `--form-sending-*` are added next to the existing `--form-ok-*` tokens, with `[data-theme="dark"]` overrides, satisfying the theme spec's "contact form surfaces use dark tokens" requirement.

### 9. Vanilla JS module shape in `src/script.js`
A single IIFE/section appended to `src/script.js`, gated on `document.querySelector('#contacto .form')` existence (so it no-ops if the form is absent). Holds validators in a small map keyed by field name, a `setState(next)` function that writes `data-state` and toggles panel/button visibility, and the submit handler. No globals leaked; consistent with the file's existing `var`/function-declaration style.

## Risks / Trade-offs

- **[Honeypot is weak anti-spam]** → Accepted. Honeypots stop only the dumbest bots; this is a static site with no backend, so it's the proportionate defense. The spec calls it "naive-bot deflection", not robust spam protection. A backend/CAPTCHA is a future, out-of-scope change.
- **[Simulated success may mislead users into expecting a reply]** → Mitigated by honest copy: the success panel states "Te responderemos en menos de 24h" (kept from the current `.form-ok`), which is the same promise already on the page. Since there's no backend, the maintainer must wire a real backend before relying on this; flagged as an Open Question.
- **[Error path only reachable via test hook]** → Acceptable trade-off vs. flaky random failures. Documented in the spec and visible to QA. When a real backend is added, the same `sending → error` transition will be driven by a failed response.
- **[Email regex edge cases]** → The HTML5-spec regex is pragmatic, not RFC-exhaustive. Acceptable for a contact form; the `type="email"` fallback and server-side validation (future) are the real backstops.
- **[Phone pattern Spain-only]** → Appropriate for a Galdakao, Bizkaia business. If the audience widens, revisit the pattern (Open Question).
- **[No backend means submissions are lost]** → This is a known limitation of the simulation. The tasks file will note that a backend integration is a separate future change.
