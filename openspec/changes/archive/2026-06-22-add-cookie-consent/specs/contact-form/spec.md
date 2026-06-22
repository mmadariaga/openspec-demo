## ADDED Requirements

### Requirement: Consent required before submission

The contact form SHALL NOT enter the `sending` state when no active consent record exists (per the `cookie-consent` capability's definition of "active"). On a submit attempt with inactive consent, the submit handler SHALL run the honeypot check first (so bot fills still short-circuit to `success` silently) and then, before running field validation, SHALL transition the form to a new `data-state="consent-required"` state, reveal a dedicated `#cf-consent-notice` panel with `role="alert"`, move keyboard focus to the **Aceptar** control of the consent banner (or to the notice panel's "Revisar consentimiento" button if the banner is not currently visible), and return early without entering `sending` and without running the simulated send. When consent subsequently becomes active (the user activates **Aceptar** while the form is in `consent-required`), the system SHALL transition the form back to `idle`, hide the `#cf-consent-notice` panel, and restore the default submit button label, so the user can submit again.

#### Scenario: Submit with no consent record is blocked

- **WHEN** `localStorage['gf.consent']` is unset and the user activates the submit button with all fields valid
- **THEN** the form's `data-state` becomes `consent-required`, the `#cf-consent-notice` panel becomes visible with `role="alert"`, the `sending` state is never entered, no simulated delay runs, and focus is on the banner's **Aceptar** control

#### Scenario: Submit with rejected consent is blocked

- **WHEN** `localStorage['gf.consent']` holds an active-by-age but `rejected` record (i.e. `isConsentActive()` returns `false`) and the user activates the submit button with all fields valid
- **THEN** the form's `data-state` becomes `consent-required`, the `#cf-consent-notice` panel is shown, and `sending` is never entered

#### Scenario: Submit with expired accepted consent is blocked

- **WHEN** `localStorage['gf.consent']` holds `{ v: 1, choice: "accepted", ts: <now - 13 months> }` and the user activates the submit button with all fields valid
- **THEN** the form's `data-state` becomes `consent-required`, the `#cf-consent-notice` panel is shown, and `sending` is never entered

#### Scenario: Submit with active accepted consent proceeds normally

- **WHEN** `isConsentActive()` returns `true` and the user activates the submit button with all fields valid and no error test hook active
- **THEN** the form's `data-state` becomes `sending` (the normal lifecycle), the `#cf-consent-notice` panel is hidden, and the simulated send runs as specified by the existing submission-lifecycle requirement

#### Scenario: Granting consent after a blocked submit resumes the idle state

- **WHEN** the form is in `data-state="consent-required"` and the user activates the banner's **Aceptar** button (so consent becomes active)
- **THEN** the form's `data-state` returns to `idle`, the `#cf-consent-notice` panel is hidden, and the submit button label is restored to its default, without the form auto-submitting

#### Scenario: Honeypot still short-circuits regardless of consent

- **WHEN** the honeypot field has a non-empty value and the user submits (regardless of consent state)
- **THEN** the form transitions straight to `data-state="success"` as specified by the honeypot requirement, without entering `consent-required`, `sending`, or running validation

#### Scenario: Field validation does not run when consent is missing

- **WHEN** the user submits with no active consent and one or more required fields empty
- **THEN** no field is marked `aria-invalid`, no field error message is shown, and the only visible messaging is the `#cf-consent-notice` panel

#### Scenario: Consent notice panel uses alert semantics and is hidden by default

- **WHEN** the `#contacto` form markup is inspected
- **THEN** a `#cf-consent-notice` element with `role="alert"` and `hidden` set is present inside the form, and no `form-ok` legacy element is introduced

## MODIFIED Requirements

### Requirement: Submission lifecycle states

The `<form>` element SHALL carry a `data-state` attribute with one of `idle`, `sending`, `success`, `error`, `consent-required`. The system SHALL transition between states as follows: `idle→consent-required` on a valid submit attempt when no active consent record exists (per the `cookie-consent` capability); `idle→sending` on a valid submit **with active consent**; `consent-required→idle` automatically when consent becomes active; `sending→success` after the simulated send completes; `sending→error` only when the error test hook is active. The submit button SHALL be disabled and its label changed to a sending indicator (e.g. "Enviando…") while in `sending`. While in `consent-required`, the submit button SHALL remain enabled with its default label so the user can re-attempt after granting consent. CSS SHALL key all state visuals off `[data-state="…"]`.

#### Scenario: Valid submit with active consent enters the sending state

- **WHEN** the user submits with all fields valid, `isConsentActive()` returns `true`, and no error test hook is active
- **THEN** the form's `data-state` becomes `sending`, the submit button is disabled, and the sending indicator is shown

#### Scenario: Valid submit without active consent enters the consent-required state

- **WHEN** the user submits with all fields valid and `isConsentActive()` returns `false`
- **THEN** the form's `data-state` becomes `consent-required`, the submit button remains enabled with its default label, and the `#cf-consent-notice` panel is shown

#### Scenario: Consent becoming active resets to idle

- **WHEN** the form is in `consent-required` and consent becomes active (user accepts via the banner)
- **THEN** the form's `data-state` becomes `idle`, the `#cf-consent-notice` panel is hidden, and the submit button label is the default

#### Scenario: Sending completes with success

- **WHEN** the form is in `sending` and the simulated delay elapses with no error test hook active
- **THEN** the form's `data-state` becomes `success` and the success panel is shown

#### Scenario: Sending completes with error when test hook active

- **WHEN** the form is in `sending` and the error test hook (`data-cf-force-error` on the form or `?cf-error=1` in the URL) is active
- **THEN** the form's `data-state` becomes `error` and the error panel is shown
