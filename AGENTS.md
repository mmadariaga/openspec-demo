# Agent notes

## Smoke testing the landing

The landing is a static site (`src/index.html` + `src/styles.css` + `src/script.js`) with no build step. To verify changes:

1. Serve `src/` over HTTP (the inline no-FOUC script and `localStorage` require an origin, not `file://`):
   ```powershell
   python -m http.server 8765 --directory src
   ```
2. Open `http://localhost:8765/index.html` in an evergreen browser.
3. For dark-mode / theme work, walk this matrix:
   - OS color-scheme: {light, dark} (DevTools → Rendering → Emulate CSS media feature `prefers-color-scheme`)
   - `localStorage['gf.theme']`: {unset, `'light'`, `'dark'`}
   - Viewport: {desktop, 375px mobile}
   - Confirm the first painted frame matches the resolved theme (no FOUC) and the toggle button reflects state.
4. No project lint / format command exists today.
