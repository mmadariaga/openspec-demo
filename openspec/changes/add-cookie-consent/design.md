## Context

The landing is a static, build-less site (`src/index.html` + `src/styles.css` + `src/script.js`) with two existing client-side stateful features: the `theme` toggle (already persisted in `localStorage['gf.theme']` with a no-FOUC head script) and the `contact-form` (simulated send, no backend, full state machine in `src/script.js:51`). Both specs in `openspec/specs/` use the SHALL/MUST + WHEN/THEN pattern and mandate the theme token system for all colors.

Today there is no GDPR consent signal. The form already simulates a "send" that, once a real backend is wired, would process PII. We need an explicit, revocable, expiring consent record before any such processing — and we need the form to refuse to enter `sending` without it, so the consent banner is functionally load-bearing rather than decorative.

Constraints inherited from the codebase:
- Vanilla JS, no dependencies, no build step.
- All colors via `--tokens` on `:root` with `[data-theme="dark"]` overrides (`theme` spec).
- `localStorage` is the only available persistence; no cookies / no backend.
- Locale is Spanish (Basque business, `lang="es"`).

## Goals / Non-Goals

**Goals:**
- A consent banner that appears only when there is no active consent record, with **Aceptar** / **Rechazar** controls.
- Persistence of the choice with a UTC timestamp and a schema version, so we can re-prompt on expiry (TTL) or on version bump.
- A tiny query API so the contact form (and any future module) can ask "is consent active?" and subscribe to consent changes.
- Gate the contact form's `idle→sending` transition on active `accepted` consent, with an accessible inline notice and a way to resume.
- Full light/dark theme coverage via tokens; full keyboard + screen-reader accessibility.

**Non-Goals:**
- Granular per-vendor / per-purpose consent categories (analytics, marketing, etc.). Single binary `accepted` / `rejected` only.
- Cookie-based persistence (we use `localStorage`; no cookies are set by the banner itself).
- Consent log shipped to a backend — everything stays client-side.
- Re-blocking the rest of the site (theme toggle keeps working regardless of consent; only the contact form is gated, per this change's scope).
- Localization framework — strings are hard-coded Spanish, matching the rest of the page.

## Decisions

### D1 — Persistence shape: single `localStorage` key with a JSON record + version

**Decision**: store under `gf.consent` a JSON object `{ v: 1, choice: "accepted" | "rejected", ts: <Date.now() UTC ms> }`.

**Why**: the `theme` spec already established the `gf.*` namespace and the "single key, single source of truth" pattern. Embedding `v` lets us invalidate stale records by bumping the constant `CONSENT_VERSION` in code (e.g. if we later add categories) without waiting for the TTL to elapse. Embedding `ts` lets us compute expiry without a separate key.

**Alternatives considered**:
- Three keys (`gf.consent.choice`, `gf.consent.ts`, `gf.consent.v`) — rejected: more `localStorage` traffic, easier to get half-written state.
- A cookie — rejected: violates the non-goal and adds a cookie just to say "no cookies".

### D2 — Expiry: TTL-based, default 12 months, version-gated

**Decision**: a record is **active** iff `choice === "accepted"` AND `Date.now() - ts < CONSENT_TTL_MS` AND `v === CONSENT_VERSION`. `rejected` records are persisted but never "active"; they also expire on the same TTL, after which the banner re-shows.

**Why**: 12 months is the upper bound ePrivacy/GDPR guidance suggests for consent validity. Version-gating means a code bump can force a re-prompt without waiting. Re-showing on `rejected` expiry is friendlier than permanently honoring a rejection, and matches what most CMPs do.

**Alternatives**:
- Never re-prompt after `rejected` — rejected: user might change their mind; a 12-month cooldown is a reasonable middle ground.
- Session-only consent (re-prompt every visit) — rejected: hostile UX, and the `theme` spec already set the precedent of persisting user choices.

### D3 — Banner is a non-modal, fixed-position region; no Esc-to-dismiss

**Decision**: render a `<div role="dialog" aria-modal="false" aria-labelledby="cc-title">` fixed to the bottom of the viewport. It is NOT modal (page remains usable, including the theme toggle and scrolling). There is no close/X button and Esc does NOT dismiss it — the user MUST pick **Aceptar** or **Rechazar**. On first show, focus moves to the dialog's heading (or the accept button); the first tab stop inside the dialog is the accept button.

**Why**: a modal that traps focus on a marketing landing is hostile and hurts conversion. But allowing dismiss-without-choice makes the consent legally void. The "non-modal but you must choose" pattern is the one most CMP audits accept. Keeping it `aria-modal="false"` is correct because we deliberately do not trap focus.

**Alternatives**:
- `aria-modal="true"` with focus trap — rejected: too disruptive on a static landing.
- A top banner — rejected: overlaps the sticky header; bottom is conventional and avoids the header's `position: sticky` stacking context.

### D4 — Contact-form gating: new pre-validation gate + inline notice, existing states untouched

**Decision**: in the existing submit handler (`src/script.js:173`), immediately after the honeypot short-circuit and BEFORE the validation loop, call `isConsentActive()`. If it returns false:
- set `data-state` to a new value `consent-required` (so CSS can style the form without touching the existing four states),
- reveal a new `role="alert"` notice panel (`#cf-consent-notice`) with a short Spanish message and a button that focuses the banner's **Aceptar** control,
- move focus to that button,
- return early (no `sending`, no simulated send).

When consent later becomes active (user clicked **Aceptar**), a `consentChange` listener re-enables the submit button label and resets `data-state` to `idle`, hiding the notice.

We MODIFY the existing "Submission lifecycle states" requirement to say `idle→sending` happens on "a valid submit **with active consent**", and ADD a new "Consent required before submission" requirement that fully specifies the gate. All other contact-form requirements (validation, panels, honeypot, theme tokens) are unchanged.

**Why**: placing the gate before validation means we never surface field errors to a user who hasn't consented — cleaner mental model and fewer wasted announcements. Reusing the `data-state` mechanism keeps all form visuals keyed off one attribute, per the existing spec. A dedicated `consent-required` state avoids overloading `error` (which means "the simulated send failed").

**Alternatives**:
- Gate after validation — rejected: validates a user who can't submit anyway; worse UX.
- Disable the submit button entirely until consent — rejected: a disabled button is invisible to many screen-reader users as "why can't I click this"; an active button that explains the block is clearer.
- Reuse the `error` panel — rejected: semantically different (network error vs. consent missing); would conflate the retry and consent flows.

### D5 — Consent API surface: a small pub/sub on `window.GF_CONSENT`

**Decision**: expose `window.GF_CONSENT = { getConsent, isConsentActive, onConsentChange }` where `getConsent()` returns the raw record (or `null`), `isConsentActive()` returns a boolean, and `onConsentChange(cb)` registers a listener invoked on accept/reject/expiry-with-rerender. The contact-form IIFE consumes it.

**Why**: keeps the form module decoupled from the consent module's internals, mirrors the "one IIFE per feature" structure already in `script.js`, and gives future modules (analytics, etc.) a stable hook. No bundler, so a global is the pragmatic choice; we namespace under `GF_*` consistent with `gf.*` storage keys.

**Alternatives**:
- A `CustomEvent` on `document` (`gf:consent-change`) with no global — viable and slightly cleaner, but harder to query synchronously from the form's submit handler. We'll **also** dispatch the event for good measure; the global is the primary synchronous API.
- A full module object with `Object.freeze` — overkill for three functions.

### D6 — No-FOUC and load order

**Decision**: the banner is injected by `script.js` at DOMContentLoaded (not by a head inline script), because (a) it's an overlay, so a flash of "banner absent → banner present" is not a visual regression the way a theme flash is, and (b) it must read `localStorage` which is already available. The `data-theme` head script runs first, so the banner is rendered already theme-correct.

**Why**: keeps the head lean (the `theme` spec is explicit that the head script is only for theme) and avoids a second blocking head script. The banner's first paint will match the resolved theme because `data-theme` is already on `<html>`.

**Alternatives**:
- A head inline script that pre-renders the banner — rejected: violates the spirit of the `theme` spec's "head script is for theme only" and gains us nothing on a non-flash-critical overlay.

### D7 — Theme tokens: new `--consent-*` and `--form-consent-*` families

**Decision**: add to `:root` and `[data-theme="dark"]`:
- `--consent-bg`, `--consent-surface`, `--consent-text`, `--consent-border`, `--consent-accent`, `--consent-shadow`
- `--form-consent-bg`, `--form-consent-text`, `--form-consent-border`

All new banner and form-notice rules reference only these tokens. No hard-coded color literals outside the two declaration blocks — consistent with the `theme` spec's "no hard-coded colors" rule.

**Why**: the `theme` spec's "No hard-coded color literals" scenario is enforced by grep, so any new rule with `#fff` would fail that scenario for the `theme` capability. Declaring tokens upfront is the only way to stay compliant.

## Risks / Trade-offs

- **[Risk]** `localStorage` can be cleared by the user or by privacy extensions, re-showing the banner. → **Mitigation**: acceptable; re-showing on missing record is the intended behavior.
- **[Risk]** A `rejected` record that's 13 months old re-shows the banner, which a user who rejected might find annoying. → **Mitigation**: 12 months is the conventional TTL; re-prompting after expiry is standard CMP behavior and legally safer than never re-asking.
- **[Risk]** The new `consent-required` `data-state` value widens the form's state machine; future changes to "Submission lifecycle states" must account for it. → **Mitigation**: the MODIFIED requirement will enumerate the new value explicitly so it's part of the contract.
- **[Risk]** Exposing `window.GF_CONSENT` lets any third-party script on the page (none today, but future) read/subscribe to consent. → **Mitigation**: the API is read-only by construction (no setter); changing consent still requires clicking the banner.
- **[Trade-off]** A non-modal banner means a keyboard user can tab past it into the page. We accept this (per D3); the form's submit handler is the real enforcement point, not focus trapping.
- **[Trade-off]** Single-binary consent (accept/reject) instead of categories. Faster to ship, less accurate for future analytics. Acceptable for a static landing with no analytics today.

## Migration Plan

1. **Add** the banner host `<div id="cc-banner">` to `index.html` (empty; populated by JS) and the consent notice panel to the contact form.
2. **Add** the consent module to `script.js` (IIFE), expose `window.GF_CONSENT`, and wire the `consentChange` event.
3. **Modify** the contact-form submit handler to call `isConsentActive()` per D4.
4. **Add** `--consent-*` / `--form-consent-*` tokens to `styles.css` and the banner + notice rules.
5. **Smoke test** per `AGENTS.md`: serve `src/` over HTTP, walk the theme × consent × viewport matrix.
6. **Rollback**: delete the new `<div>`, revert the submit-handler gate, remove the tokens. The consent record in `localStorage` is inert once the consuming code is gone. No data migration needed because there is no prior consent record anywhere.

## Open Questions

None material. The TTL (12 months) and the version (`1`) are chosen here; both are single-line constants in `script.js` and can be bumped without a spec change (the expiry behavior is spec'd, the exact constant is not).
