## Why

The contact form in `src/index.html` (`#contacto` section) is a non-functional stub: its `onsubmit` only calls `preventDefault()` and unconditionally reveals a hardcoded success message. There is no validation, no feedback for errors, no accessibility wiring, and no protection against automated submissions. Any visitor who clicks "Enviar mensaje" — with empty fields, an invalid email, or even a bot filling the form — sees "¡Gracias! Te responderemos en menos de 24h.", which is misleading and erodes trust. We need the form to behave like a real, well-engineered contact form before it can be wired to a backend.

## What Changes

- Remove the inline `onsubmit` handler and replace it with a vanilla-JS submit handler in `src/script.js`.
- Validate required fields (`name`, `email`, `message`) on submit, with field-level format validation for `email` (valid email pattern) and `phone` (optional; when present, must match a Spanish phone pattern).
- Show inline, per-field error messages tied to inputs via `aria-describedby`, and mark invalid inputs with `aria-invalid="true"`.
- Move focus to the first invalid field on a failed submission and clear a field's error state as soon as the user corrects it (`input` event).
- Introduce three submission states with distinct visual feedback: `sending` (button disabled + spinner/label change), `success` (success panel), `error` (retry-able error panel). State is driven by a `data-state` attribute on the form.
- Add a hidden honeypot field that, when filled, causes the submission to be silently accepted (success UI) without any simulated network call, to deflect naive bots.
- Simulate the network send with a `setTimeout` delay (no backend) and resolve to success; surface an `error` state if the simulated send is retried more than a bounded number of times (to keep the fake honest about being a simulation). Success/error panels replace the single `.form-ok` paragraph.
- Add dark-theme token variants for the new error/sending visuals, consistent with the existing theme spec's coverage of the contact form.

## Capabilities

### New Capabilities
- `contact-form`: Client-side behavior of the `#contacto` contact form — required/format validation, submission lifecycle states (idle/sending/success/error), accessibility (aria wiring + focus management), and honeypot anti-spam, with a simulated (no-backend) send.

### Modified Capabilities
<!-- None. The existing `theme` spec already mandates that all contact-form surfaces use dark-theme tokens; the new error/sending states are additional form surfaces covered by that existing requirement, not a change to its requirements. -->

## Impact

- **`src/index.html`**: The `<form>` in `#contacto` loses its inline `onsubmit`; gains `id`, `novalidate`, honeypot field, per-field error message elements, and dedicated success/error panels replacing `.form-ok`. Field markup gains `aria-describedby` / error container hooks.
- **`src/script.js`**: New contact-form module (validation, state machine, honeypot, simulated send, focus management). No external libraries; vanilla JS, consistent with the existing file's style.
- **`src/styles.css`**: New styles for `[aria-invalid]` fields, error text, the `data-state="sending"` button state (spinner/disabled), and success/error panels. New tokens (light + dark) for `--form-err-*` and `--form-sending-*`, added alongside the existing `--form-ok-*` / `--form-bg` tokens.
- **No backend, no build step, no new dependencies.** The form remains a static-site component; the "send" is a `setTimeout` simulation.
- **Accessibility**: Adds `aria-invalid`, `aria-describedby`, `role="alert"` on the error/success panels, and programmatic focus to the first invalid field.
