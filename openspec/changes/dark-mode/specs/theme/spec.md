## ADDED Requirements

### Requirement: Theme tokens drive all colors

The system SHALL express every color used by the landing — backgrounds, surfaces, text, borders, accents, shadows, and gradient stops — as CSS custom properties declared on `:root`. Component rules MUST reference tokens (e.g. `var(--surface)`) and MUST NOT contain hard-coded color literals (`#fff`, `rgba(...)`, named colors), except inside the `[data-theme="dark"]` override block and inside `linear-gradient()` / `radial-gradient()` declarations whose stops are themselves tokens or semantic gradient tokens.

#### Scenario: Light mode is unchanged after refactor

- **WHEN** the page loads with `data-theme="light"` (or no attribute, on a system preferring light)
- **THEN** every visible surface matches the pre-change light palette bit-for-bit

#### Scenario: No hard-coded color literals remain in component rules

- **WHEN** a grep over `src/styles.css` excludes the `:root` and `[data-theme="dark"]` blocks
- **THEN** zero matches for `#[0-9a-fA-F]{3,8}\b`, `\brgb\(`, or `\brgba\(` are found outside gradient stops

### Requirement: `data-theme` attribute is the single source of truth

The system SHALL set a `data-theme` attribute on the `<html>` element with value `light` or `dark`. No other element or class SHALL carry theme state. All theme-aware CSS MUST key off `[data-theme="light"]` / `[data-theme="dark"]` selectors or off tokens that are redeclared under `[data-theme="dark"]`.

#### Scenario: Attribute is present before first paint

- **WHEN** the HTML document is parsed and the first stylesheet applies
- **THEN** `<html>` already carries a `data-theme` attribute set to `light` or `dark`

#### Scenario: Switching the attribute re-paints the whole page

- **WHEN** the value of `<html>`'s `data-theme` attribute changes from `light` to `dark` (or vice versa)
- **THEN** every section — header, hero, logos strip, all `<section>` blocks, the contact form, and the `<footer>` — repains using the new palette without a page reload

### Requirement: Default to the OS color-scheme preference

When no manual override is stored, the system SHALL initialize `data-theme` from the user's OS preference via `matchMedia('(prefers-color-scheme: dark)')`. `dark` matches → `data-theme="dark"`; otherwise `data-theme="light"`.

#### Scenario: System in dark mode, no stored preference

- **WHEN** the page loads on a system where `prefers-color-scheme: dark` matches and `localStorage['gf.theme']` is unset
- **THEN** `<html>` receives `data-theme="dark"` before first paint

#### Scenario: System in light mode, no stored preference

- **WHEN** the page loads on a system where `prefers-color-scheme: dark` does not match and `localStorage['gf.theme']` is unset
- **THEN** `<html>` receives `data-theme="light"` before first paint

### Requirement: Manual override via header toggle

The system SHALL render a `<button>` inside the site header that, when activated, sets `data-theme` to the opposite of its current value and persists that value to `localStorage`. The button MUST be keyboard-reachable and operable with Enter and Space.

#### Scenario: User on light mode clicks the toggle

- **WHEN** `data-theme` is `light` and the user activates the header toggle
- **THEN** `data-theme` becomes `dark` and `localStorage['gf.theme']` is set to `'dark'`

#### Scenario: User on dark mode clicks the toggle

- **WHEN** `data-theme` is `dark` and the user activates the header toggle
- **THEN** `data-theme` becomes `light` and `localStorage['gf.theme']` is set to `'light'`

#### Scenario: Keyboard activation

- **WHEN** the toggle has keyboard focus and the user presses Enter or Space
- **THEN** the theme toggles identically to a mouse click

### Requirement: Persistence across reloads

The system SHALL persist the user's manual choice in `localStorage` under the key `gf.theme` with value `'light'` or `'dark'`. On subsequent loads, a stored value MUST take precedence over the OS preference.

#### Scenario: Reload after manual override

- **WHEN** the page loads and `localStorage['gf.theme']` equals `'dark'`
- **THEN** `<html>` receives `data-theme="dark"` before first paint, regardless of the OS preference

#### Scenario: Stored light override wins over dark OS

- **WHEN** the page loads on a system where `prefers-color-scheme: dark` matches and `localStorage['gf.theme']` equals `'light'`
- **THEN** `<html>` receives `data-theme="light"` before first paint

### Requirement: No flash of the wrong theme

The system SHALL set `data-theme` on `<html>` synchronously in a `<head>` inline script that runs before the stylesheet is applied. The system MUST NOT rely on a deferred or end-of-body script to set the initial attribute.

#### Scenario: First paint matches the resolved theme

- **WHEN** a user with `prefers-color-scheme: dark` and no stored preference navigates to the page
- **THEN** the first rendered frame is dark-themed; no light-to-dark flash is visible

#### Scenario: First paint matches a stored override

- **WHEN** a user with `localStorage['gf.theme'] = 'light'` on a dark-mode system navigates to the page
- **THEN** the first rendered frame is light-themed; no dark-to-light flash is visible

### Requirement: Live response to OS preference change while in auto mode

While the user has not stored a manual override (`localStorage['gf.theme']` is unset), the system SHALL listen to changes of `prefers-color-scheme` and update `data-theme` live, without a reload. Once the user activates the toggle, this listener SHALL be considered inactive for the remainder of the session (the stored override wins).

#### Scenario: User switches OS from light to dark without an override

- **WHEN** `localStorage['gf.theme']` is unset and the OS changes its color-scheme preference from light to dark while the page is open
- **THEN** `data-theme` updates to `dark` within the same session, without a reload

#### Scenario: User with an override switches OS preference

- **WHEN** `localStorage['gf.theme']` equals `'light'` and the OS changes to dark while the page is open
- **THEN** `data-theme` remains `light`

### Requirement: Toggle accessibility

The toggle button SHALL expose its state to assistive technology via `aria-pressed` (`true` for dark active, `false` for light active) and a human-readable, state-aware `aria-label` that names the destination state (e.g. "Activar modo oscuro" when currently light, "Activar modo claro" when currently dark). The visible icon SHALL also swap between sun and moon glyphs to convey state non-colorfully.

#### Scenario: Screen-reader state announcement

- **WHEN** `data-theme` is `light`
- **THEN** the toggle exposes `aria-pressed="false"` and `aria-label="Activar modo oscuro"`

#### Scenario: Screen-reader state announcement after toggle

- **WHEN** the user activates the toggle from `light`
- **THEN** the toggle exposes `aria-pressed="true"` and `aria-label="Activar modo claro"`, and the visible icon becomes a moon

#### Scenario: State is not conveyed by color alone

- **WHEN** the toggle is rendered in either theme
- **THEN** the icon glyph (sun or moon) and the `aria-pressed` state are sufficient to determine the current theme without relying on color

### Requirement: Theme coverage across all surfaces

The dark theme SHALL apply to every visible surface of the landing: the sticky header, the hero (including the grid overlay and the cube visual), the logos strip, every `<section>` (including the alt-background variant), the feature cards, the product cards, the benefits row, the CTA banner, the contact form, and the `<footer>`. No surface SHALL retain a hard-coded light background or light text color after the dark theme is applied.

#### Scenario: Header in dark mode

- **WHEN** `data-theme` is `dark`
- **THEN** the sticky header background, border, brand text, and nav link text use dark-theme tokens, and the mobile dropdown panel (`.site-header.is-open .nav-links`) uses the dark surface token

#### Scenario: Contact form in dark mode

- **WHEN** `data-theme` is `dark`
- **THEN** the form background, field borders, input backgrounds, input text, and success message background all use dark-theme tokens

#### Scenario: Footer in dark mode

- **WHEN** `data-theme` is `dark`
- **THEN** the footer background, headings, links, and bottom-bar text use dark-theme tokens

#### Scenario: CTA banner in dark mode

- **WHEN** `data-theme` is `dark`
- **THEN** the CTA banner remains dark (its semantic gradient tokens stay dark) and its soft text and accent tokens adapt so contrast against the dark background is preserved
