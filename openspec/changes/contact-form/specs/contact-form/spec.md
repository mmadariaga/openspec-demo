## ADDED Requirements

### Requirement: Submit handler replaces the inline fake

The `<form>` in `#contacto` SHALL NOT carry an inline `onsubmit` handler. A submit handler registered in `src/script.js` SHALL call `preventDefault()` and drive validation, state transitions, and the simulated send. The form SHALL carry `novalidate` so that validation messaging is owned by the script rather than the browser's native validation bubbles.

#### Scenario: Inline handler is gone

- **WHEN** the `#contacto` form markup is inspected
- **THEN** the `<form>` element has no `onsubmit` attribute and carries the `novalidate` attribute

#### Scenario: Native validation bubbles do not appear

- **WHEN** the user submits the form with an empty required field
- **THEN** no browser-native validation tooltip is shown; the inline error messaging defined by this spec is shown instead

### Requirement: Required-field validation

The system SHALL reject submission when any of `name`, `email`, or `message` is empty or contains only whitespace. Each such field SHALL be marked invalid and shown its corresponding error message.

#### Scenario: Empty required field blocks submit

- **WHEN** the user submits with `name` left empty (and `email`, `message` filled and valid)
- **THEN** submission is blocked, the `name` field is marked invalid, and the required-field error message is shown for `name`

#### Scenario: Whitespace-only value counts as empty

- **WHEN** the user submits with `message` containing only spaces
- **THEN** submission is blocked and the `message` field is marked invalid with the required-field error message

### Requirement: Email format validation

The `email` field SHALL be validated against an HTML5-spec email pattern. A value that does not match SHALL be marked invalid with an email-format error message, regardless of the `required` check.

#### Scenario: Malformed email is rejected

- **WHEN** the user submits with `email` set to `not-an-email`
- **THEN** submission is blocked, `email` is marked invalid, and the email-format error message is shown

#### Scenario: Valid email is accepted

- **WHEN** the user submits with `email` set to `tecnico@galdakaofrigorificos.eus` and all other fields valid
- **THEN** no email-format error is shown for `email` and submission proceeds to the sending state

### Requirement: Optional phone format validation

The `phone` field SHALL be optional. When left empty, it SHALL NOT be marked invalid. When non-empty, it SHALL match a Spanish phone pattern (optional `+34` prefix followed by 9 digits starting with 6–9, separators ignored); otherwise it SHALL be marked invalid with a phone-format error message.

#### Scenario: Empty phone is accepted

- **WHEN** the user submits with `phone` left empty and all required fields valid
- **THEN** `phone` is not marked invalid and submission proceeds to the sending state

#### Scenario: Malformed phone is rejected

- **WHEN** the user submits with `phone` set to `12345`
- **THEN** submission is blocked, `phone` is marked invalid, and the phone-format error message is shown

#### Scenario: Spanish mobile with country code is accepted

- **WHEN** the user submits with `phone` set to `+34 612 345 678` and all required fields valid
- **THEN** `phone` is not marked invalid and submission proceeds to the sending state

### Requirement: Accessible inline error messaging

For each invalid field, the system SHALL set `aria-invalid="true"` on the input/textarea and SHALL associate a visible error message element with that control via `aria-describedby`. Error messages SHALL be rendered in the page locale (Spanish). For valid fields, `aria-invalid` SHALL be absent or set to `false` and no error message SHALL be shown for that field.

#### Scenario: Invalid field exposes aria-invalid and describedby

- **WHEN** the user submits with an invalid `email`
- **THEN** the `email` input has `aria-invalid="true"` and an `aria-describedby` value that references the visible error message element's id

#### Scenario: Valid field exposes no error

- **WHEN** the user submits with all fields valid
- **THEN** no input or textarea has `aria-invalid="true"` and no error message element is visible

### Requirement: Focus moves to the first invalid field

On a submission that fails validation, the system SHALL move keyboard focus to the first invalid field in document order. The focus move SHALL happen after error messaging is applied.

#### Scenario: Focus lands on first invalid field

- **WHEN** the user submits with both `email` and `message` invalid (in that document order)
- **THEN** keyboard focus is on the `email` input

### Requirement: Field errors clear on correction

Once a field has been marked invalid, the system SHALL clear that field's invalid state (remove `aria-invalid`, hide its error message) as soon as the user edits the field and it becomes valid, without requiring a new submit.

#### Scenario: Typing a valid email clears its error

- **WHEN** the `email` field is marked invalid from a prior submit and the user types a valid email
- **THEN** `aria-invalid` is removed from `email` and its error message is hidden immediately, before any new submit

### Requirement: Submission lifecycle states

The `<form>` element SHALL carry a `data-state` attribute with one of `idle`, `sending`, `success`, `error`. The system SHALL transition between states as follows: idle→sending on a valid submit; sending→success after the simulated send completes; sending→error only when the error test hook is active. The submit button SHALL be disabled and its label changed to a sending indicator (e.g. "Enviando…") while in `sending`. CSS SHALL key all state visuals off `[data-state="…"]`.

#### Scenario: Valid submit enters the sending state

- **WHEN** the user submits with all fields valid and no error test hook active
- **THEN** the form's `data-state` becomes `sending`, the submit button is disabled, and the sending indicator is shown

#### Scenario: Sending completes with success

- **WHEN** the form is in `sending` and the simulated delay elapses with no error test hook active
- **THEN** the form's `data-state` becomes `success` and the success panel is shown

#### Scenario: Sending completes with error when test hook active

- **WHEN** the form is in `sending` and the error test hook (`data-cf-force-error` on the form or `?cf-error=1` in the URL) is active
- **THEN** the form's `data-state` becomes `error` and the error panel is shown

### Requirement: Simulated send with no backend

The system SHALL simulate the network send with a `setTimeout` delay and SHALL NOT issue any network request (`fetch`, `XHR`, `navigator.sendBeacon`, image-based pings, etc.). The default simulated send SHALL resolve to `success`.

#### Scenario: No network request is issued

- **WHEN** the user submits a valid form
- **THEN** no `fetch`, `XMLHttpRequest`, `sendBeacon`, or resource-ping network call is made

#### Scenario: Success appears after a delay

- **WHEN** the user submits a valid form with no error test hook active
- **THEN** the success state is reached after the simulated delay elapses, not instantly

### Requirement: Honeypot anti-spam

The form SHALL include a visually hidden honeypot field (name `website`) that is excluded from tab order (`tabindex="-1"`), hidden from assistive tech (`aria-hidden="true"`), and rendered off-screen (not via `display:none`). On submit, if the honeypot field has a non-empty value, the system SHALL transition directly to the `success` state without entering `sending`, without running the simulated delay, and without further processing.

#### Scenario: Honeypot filled yields instant silent success

- **WHEN** the honeypot field has a non-empty value and the user submits
- **THEN** the form transitions straight to `data-state="success"`, the `sending` state is never entered, and no simulated delay runs

#### Scenario: Honeypot empty proceeds normally

- **WHEN** the honeypot field is empty and all visible fields are valid
- **THEN** the form enters `sending` and proceeds through the normal simulated send

#### Scenario: Real users cannot tab to the honeypot

- **WHEN** a keyboard user tabs through the form fields
- **THEN** focus never lands on the honeypot field

### Requirement: Success and error panels with roles

The form SHALL contain a dedicated success panel and a dedicated error panel, both `hidden` by default and revealed according to `data-state`. The success panel SHALL use `role="status"`; the error panel SHALL use `role="alert"`. The legacy `.form-ok` paragraph SHALL be removed.

#### Scenario: Success panel announces politely

- **WHEN** the form transitions to `success`
- **THEN** the success panel becomes visible and has `role="status"`

#### Scenario: Error panel announces assertively

- **WHEN** the form transitions to `error`
- **THEN** the error panel becomes visible and has `role="alert"`

#### Scenario: Legacy form-ok is gone

- **WHEN** the `#contacto` form markup is inspected
- **THEN** no element with class `form-ok` is present

### Requirement: Success reset and error retry

On `success`, the system SHALL offer a "Enviar otro mensaje" control that, when activated, transitions back to `idle`, clears all field values and errors, hides the panels, and moves focus to the first field. On `error`, the submit button SHALL be re-enabled with a retry label (e.g. "Reintentar") and activating it SHALL re-attempt submission (idle→sending).

#### Scenario: Reset after success

- **WHEN** the form is in `success` and the user activates "Enviar otro mensaje"
- **THEN** `data-state` becomes `idle`, all fields are cleared, all errors are cleared, the panels are hidden, and focus is on the first field

#### Scenario: Retry after error

- **WHEN** the form is in `error` and the user activates the "Reintentar" submit button with valid fields
- **THEN** `data-state` becomes `sending` and a new simulated send begins

### Requirement: New form states use theme tokens

All colors introduced for the error panel, the sending button state, and the invalid-field styling SHALL be expressed as CSS custom properties declared on `:root` with corresponding overrides under `[data-theme="dark"]`. The new tokens SHALL sit alongside the existing `--form-ok-*` / `--form-bg` tokens. No hard-coded color literals SHALL appear in the new component rules outside the `:root` and `[data-theme="dark"]` blocks.

#### Scenario: Dark theme covers the new states

- **WHEN** `data-theme` is `dark` and the form is in `error`
- **THEN** the error panel background and text use dark-theme tokens

#### Scenario: No hard-coded colors in new rules

- **WHEN** a grep over `src/styles.css` excludes the `:root` and `[data-theme="dark"]` blocks
- **THEN** zero matches for `#[0-9a-fA-F]{3,8}\b`, `\brgb\(`, or `\brgba\(` are found in the new error/sending/invalid-field rules
