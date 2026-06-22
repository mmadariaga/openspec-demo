## 1. HTML — #contacto form markup

- [ ] 1.1 Remove the inline `onsubmit` attribute from the `<form>` in `#contacto`; add `id="contactForm"` and `novalidate`
- [ ] 1.2 Add a per-field error message element for each input/textarea (with stable `id`s) and wire `aria-describedby` on each control to point at its error element
- [ ] 1.3 Remove the `<p class="form-ok">` paragraph; add a success panel (`role="status"`, `hidden`) and an error panel (`role="alert"`, `hidden`) inside the form
- [ ] 1.4 Add an "Enviar otro mensaje" reset control inside the success panel
- [ ] 1.5 Add a honeypot field: `type="text"`, `name="website"`, `tabindex="-1"`, `autocomplete="off"`, `aria-hidden="true"`, class `hp-field`

## 2. CSS — tokens + state visuals

- [ ] 2.1 Add light-theme tokens on `:root` for the new states: `--form-err-bg`, `--form-err-fg`, `--form-sending-fg` (and a spinner color if needed), next to the existing `--form-ok-*` / `--form-bg`
- [ ] 2.2 Add matching `[data-theme="dark"]` overrides for every new token
- [ ] 2.3 Style invalid fields: `[aria-invalid="true"]` border color + focus ring using the error token
- [ ] 2.4 Style the per-field error message text (`.field-error`)
- [ ] 2.5 Style `[data-state="sending"]` (disabled button + CSS spinner + "Enviando…" label) and the success/error panels (reuse the old `.form-ok` pattern with the new tokens)
- [ ] 2.6 Add the `.hp-field` off-screen positioning rule (NOT `display:none`), ensuring it is invisible and out of flow
- [ ] 2.7 Remove the now-unused `.form-ok` rule

## 3. JS — validation core

- [ ] 3.1 Append a contact-form section to `src/script.js`, gated on `#contactForm` existing (no-op if absent); no globals leaked
- [ ] 3.2 Implement the email (HTML5-spec) and phone (Spanish, optional `+34`, 9 digits starting 6–9, separators stripped) regex validators from the design
- [ ] 3.3 Implement the required-field validator (trim whitespace) for `name`, `email`, `message`
- [ ] 3.4 Implement `validateField(name)` that runs the right validator, sets/clears `aria-invalid`, and shows/hides the field's error message element

## 4. JS — submit handler, state machine, simulated send

- [ ] 4.1 Implement `setState(next)` that writes `data-state` on the form and toggles: submit button disabled/label/spinner, success panel visibility, error panel visibility, and the "Enviar otro mensaje" control
- [ ] 4.2 Implement the submit handler: `preventDefault()`, run all validators; on any invalid field, block submit and focus the first invalid one
- [ ] 4.3 Implement the simulated send: `setTimeout(SIM_DELAY)` (~1200ms) that resolves to `success` by default
- [ ] 4.4 Wire the error test hook: resolve to `error` instead of `success` when the form has `data-cf-force-error` OR the URL contains `?cf-error=1`

## 5. JS — honeypot, live-clear, reset/retry

- [ ] 5.1 In the submit handler, check the honeypot first; if non-empty, call `setState('success')` and return without entering `sending` or starting any timeout
- [ ] 5.2 Attach `input` listeners to each validated field that clear its invalid state (`aria-invalid` + error message) as soon as the value becomes valid
- [ ] 5.3 On a failed validation, move keyboard focus to the first invalid field after applying error messaging
- [ ] 5.4 Wire the "Enviar otro mensaje" control: clear all field values and errors, `setState('idle')`, and move focus to the first field
- [ ] 5.5 In `error` state, set the submit button label to "Reintentar"; ensure activating it re-enters `sending` (idle→sending)

## 6. Verification

- [ ] 6.1 Serve `src/` over HTTP (`python -m http.server 8765 --directory src`) and open `http://localhost:8765/index.html#contacto` in an evergreen browser
- [ ] 6.2 Walk the dark/light × desktop/375px matrix from `AGENTS.md`; confirm idle/sending/success/error visuals and invalid-field styling render correctly in both themes with no FOUC
- [ ] 6.3 Confirm no network request is issued on submit (DevTools Network tab stays empty during the simulated send)
- [ ] 6.4 Verify the honeypot: programmatically set `website` to a value and submit → instant `success`, `sending` never entered, no delay
- [ ] 6.5 Verify the error path via both `?cf-error=1` and a `data-cf-force-error` attribute on the form
- [ ] 6.6 Keyboard-only walkthrough: tab order skips the honeypot; focus lands on the first invalid field on a failed submit; reset returns focus to the first field
- [ ] 6.7 Re-run `openspec validate contact-form` and confirm a grep over `src/styles.css` (excluding `:root` and `[data-theme="dark"]`) finds no hard-coded color literals in the new rules
