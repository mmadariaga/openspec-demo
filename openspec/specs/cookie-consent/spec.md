# cookie-consent Specification

## Purpose
TBD - created by archiving change add-cookie-consent. Update Purpose after archive.
## Requirements
### Requirement: Consent banner is shown when no active consent record exists

The system SHALL render a consent banner inside a host element with `id="cc-banner"` fixed to the viewport. The banner SHALL be present in the DOM and visible on first paint of the page when there is no active consent record (no stored record, an expired record, or a stale-version record). The banner SHALL be hidden when an active `accepted` or `rejected` record exists and has not expired. The banner SHALL NOT be modal (`aria-modal="false"`) and SHALL NOT trap keyboard focus, but it SHALL remain visible until the user explicitly chooses **Aceptar** or **Rechazar**; there SHALL be no close button and pressing Esc SHALL NOT dismiss it.

#### Scenario: First visit shows the banner

- **WHEN** a user navigates to the page and `localStorage['gf.consent']` is unset
- **THEN** the `#cc-banner` element is visible on first paint with both **Aceptar** and **Rechazar** controls rendered

#### Scenario: Expired accepted record re-shows the banner

- **WHEN** `localStorage['gf.consent']` holds `{ v: 1, choice: "accepted", ts: <now - 13 months> }`
- **THEN** the `#cc-banner` element is visible on first paint

#### Scenario: Stale-version record re-shows the banner

- **WHEN** `localStorage['gf.consent']` holds `{ v: 0, choice: "accepted", ts: <now> }` and the code's `CONSENT_VERSION` is `1`
- **THEN** the `#cc-banner` element is visible on first paint

#### Scenario: Active accepted record hides the banner

- **WHEN** `localStorage['gf.consent']` holds `{ v: 1, choice: "accepted", ts: <now - 1 month> }`
- **THEN** the `#cc-banner` element is hidden on first paint

#### Scenario: Active rejected record hides the banner

- **WHEN** `localStorage['gf.consent']` holds `{ v: 1, choice: "rejected", ts: <now - 1 month> }`
- **THEN** the `#cc-banner` element is hidden on first paint

#### Scenario: Esc does not dismiss the banner

- **WHEN** the banner is visible and the user presses Escape while focus is within the banner
- **THEN** the banner remains visible and no consent record is written

### Requirement: Accept and reject controls record the choice

The banner SHALL contain two `<button type="button">` controls labeled **Aceptar** and **Rechazar** (Spanish). Activating **Aceptar** SHALL persist an `accepted` record and hide the banner. Activating **Rechazar** SHALL persist a `rejected` record and hide the banner. Both controls SHALL be keyboard-operable with Enter and Space.

#### Scenario: Accepting persists an accepted record and hides the banner

- **WHEN** the banner is visible and the user activates the **Aceptar** button
- **THEN** `localStorage['gf.consent']` is set to a JSON object with `choice: "accepted"`, `v` equal to the code's `CONSENT_VERSION`, and a `ts` within 5 seconds of `Date.now()`, and the `#cc-banner` element becomes hidden

#### Scenario: Rejecting persists a rejected record and hides the banner

- **WHEN** the banner is visible and the user activates the **Rechazar** button
- **THEN** `localStorage['gf.consent']` is set to a JSON object with `choice: "rejected"`, `v` equal to the code's `CONSENT_VERSION`, and a `ts` within 5 seconds of `Date.now()`, and the `#cc-banner` element becomes hidden

#### Scenario: Keyboard activation works for both controls

- **WHEN** the **Aceptar** or **Rechazar** button has keyboard focus and the user presses Enter or Space
- **THEN** the corresponding record is persisted and the banner is hidden, identically to a mouse click

### Requirement: Consent record shape and storage key

The system SHALL persist the consent decision in `localStorage` under the key `gf.consent` as a JSON-encoded object with exactly the fields `v` (integer version), `choice` (the string `"accepted"` or `"rejected"`), and `ts` (integer milliseconds since the Unix epoch, as returned by `Date.now()`). No other key SHALL be used for consent state. The system SHALL tolerate a malformed or missing record by treating it as "no active record" and re-showing the banner, without throwing.

#### Scenario: Malformed record is treated as no record

- **WHEN** `localStorage['gf.consent']` holds the string `"not-json"` and the page loads
- **THEN** no error is thrown, the banner is shown, and a subsequent accept/reject overwrites the malformed value with a well-formed record

#### Scenario: Missing fields are treated as no record

- **WHEN** `localStorage['gf.consent']` holds `{ choice: "accepted" }` (no `v`, no `ts`)
- **THEN** the banner is shown on first paint

### Requirement: Active consent is defined by choice, expiry, and version

The system SHALL consider a consent record **active** if and only if all of the following hold: `choice === "accepted"`, `Date.now() - ts < CONSENT_TTL_MS` (default 12 months), and `v === CONSENT_VERSION`. A `rejected` record SHALL never be active regardless of age. An expired or stale-version record SHALL be treated as inactive (and thus trigger re-showing the banner per the earlier requirement).

#### Scenario: Accepted and within TTL is active

- **WHEN** `getConsent()` is called and the stored record is `{ v: 1, choice: "accepted", ts: <now - 1 month> }`
- **THEN** `isConsentActive()` returns `true`

#### Scenario: Accepted but older than TTL is not active

- **WHEN** `getConsent()` is called and the stored record is `{ v: 1, choice: "accepted", ts: <now - 13 months> }`
- **THEN** `isConsentActive()` returns `false`

#### Scenario: Rejected is never active

- **WHEN** `getConsent()` is called and the stored record is `{ v: 1, choice: "rejected", ts: <now> }`
- **THEN** `isConsentActive()` returns `false`

#### Scenario: Wrong version is not active

- **WHEN** `getConsent()` is called and the stored record is `{ v: 0, choice: "accepted", ts: <now> }` and `CONSENT_VERSION` is `1`
- **THEN** `isConsentActive()` returns `false`

### Requirement: Consent query API is exposed to the page

The system SHALL expose a `window.GF_CONSENT` object with three members: `getConsent()` returning the raw stored record object or `null`; `isConsentActive()` returning a boolean per the active-consent definition; and `onConsentChange(callback)` registering a callback invoked whenever the consent state changes (on accept, on reject, and on expiry-triggered re-show). The API SHALL be read-only with respect to the stored record (no setter that writes consent); consent SHALL only change via the banner controls. The system SHALL also dispatch a `CustomEvent` named `gf:consent-change` on `document` whenever consent state changes, carrying `detail: { choice, active }`.

#### Scenario: isConsentActive reflects the stored record

- **WHEN** `localStorage['gf.consent']` holds an active accepted record and a script calls `window.GF_CONSENT.isConsentActive()`
- **THEN** the call returns `true` synchronously, without a page reload

#### Scenario: onConsentChange fires on accept

- **WHEN** a callback is registered via `onConsentChange(cb)` and the user clicks **Aceptar**
- **THEN** `cb` is invoked with a detail indicating `choice: "accepted"` and `active: true`

#### Scenario: CustomEvent is dispatched on reject

- **WHEN** the user clicks **Rechazar**
- **THEN** a `gf:consent-change` event is dispatched on `document` with `detail.choice === "rejected"` and `detail.active === false`

#### Scenario: The API exposes no consent-writing function

- **WHEN** the keys of `window.GF_CONSENT` are inspected
- **THEN** no function capable of writing a consent record (only `getConsent`, `isConsentActive`, `onConsentChange`) is present

### Requirement: Banner accessibility

The banner SHALL use `role="dialog"`, `aria-modal="false"`, and an `aria-labelledby` referencing the banner's heading element (which SHALL be a visible `<h2>` or `<h3>` with a unique id). The banner SHALL expose a brief `aria-describedby` summary of its purpose. On first show, keyboard focus SHALL move to the banner's heading (or the **Aceptar** button if heading is not focusable). Both **Aceptar** and **Rechazar** SHALL be reachable by Tab in document order. The banner SHALL be announced to assistive technology on appearance. The banner SHALL respect the user's `prefers-reduced-motion` for any entrance animation (no motion when the preference is set).

#### Scenario: Banner exposes dialog semantics

- **WHEN** the banner is rendered
- **THEN** the `#cc-banner` element has `role="dialog"`, `aria-modal="false"`, and `aria-labelledby` pointing to a visible heading element's id

#### Scenario: Focus moves to the banner on first show

- **WHEN** the page loads with no active consent record and the banner appears
- **THEN** keyboard focus is on the banner heading (or the **Aceptar** button) within the first animation frame

#### Scenario: Both controls are in the tab order

- **WHEN** a keyboard user tabs through the banner
- **THEN** both **Aceptar** and **Rechazar** are reachable in document order and operable with Enter and Space

#### Scenario: Reduced motion disables entrance animation

- **WHEN** the user's OS has `prefers-reduced-motion: reduce` set and the banner appears
- **THEN** no entrance animation runs; the banner is shown at its final position without movement

### Requirement: Banner uses theme tokens

All colors used by the banner (background, surface, text, border, accent, shadow) SHALL be expressed as CSS custom properties declared on `:root` with corresponding overrides under `[data-theme="dark"]`. The new tokens SHALL use a `--consent-*` prefix and SHALL sit alongside the existing `--form-*` / theme tokens. No hard-coded color literals SHALL appear in the banner rules outside the `:root` and `[data-theme="dark"]` blocks.

#### Scenario: Dark theme covers the banner

- **WHEN** `data-theme` is `dark` and the banner is visible
- **THEN** the banner background, text, and border use dark-theme `--consent-*` tokens and remain readable

#### Scenario: No hard-coded colors in banner rules

- **WHEN** a grep over `src/styles.css` excludes the `:root` and `[data-theme="dark"]` blocks
- **THEN** zero matches for `#[0-9a-fA-F]{3,8}\b`, `\brgb\(`, or `\brgba\(` are found in the `#cc-banner` / `.cc-*` rules

### Requirement: No network or cookies are used for consent

The consent system SHALL NOT set any browser cookie, SHALL NOT issue any network request (`fetch`, `XHR`, `navigator.sendBeacon`, image-based pings, etc.), and SHALL NOT read or write any `localStorage` key other than `gf.consent`. This is consistent with the contact-form's "no backend" constraint.

#### Scenario: Accepting writes no cookie and sends no request

- **WHEN** the user activates **Aceptar**
- **THEN** no `Set-Cookie` is produced, no network request is issued, and only the `gf.consent` `localStorage` key is written

