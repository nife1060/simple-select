<p align="center">
  <img src="icon.svg" width="64" height="64" alt="Simple Select icon">
</p>

<h1 align="center">Simple Select</h1>

<p align="center">
  A minimal, privacy-first Firefox extension that shows a dark <strong>Search | Copy</strong> popup when you select text.
</p>

<p align="center">
  https://addons.mozilla.org/en-US/firefox/addon/simple-select/
</p>


---

### Selection Popup

<p align="center">
  <img src="docs/popup-light.png" width="560" alt="Popup on a light webpage">
</p>

<p align="center">
  <img src="docs/popup-dark.png" width="560" alt="Popup on a dark webpage">
</p>

- **Search** opens the selected text in a new active tab directly next to the current tab.
- **Copy** copies the text to your clipboard and keeps your selection intact.
- Dismisses on click, `Esc`, scroll, or resize.

### Settings

Click the toolbar icon or open **Add-ons → Simple Select → Preferences**:

<p align="center">
  <img src="docs/settings-presets.png" width="300" alt="Preset search engines settings">
  &nbsp;&nbsp;&nbsp;
  <img src="docs/settings-custom.png" width="300" alt="Custom search URL settings">
</p>

- Presets for DuckDuckGo, Kagi, Startpage, Google, Bing, and Wikipedia, plus any custom `http(s)://` URL using `%s`.
- Hidden inside text inputs and editors by default (optional toggle in settings; never triggers on password fields).

### Privacy & Performance

- **Minimal permissions:** only `storage` (`browser.storage.local` — settings never leave your device) and `<all_urls>` for the content script. Zero telemetry, zero external requests.
- **Near-zero idle impact:** one passive `mouseup` listener per frame; dismiss listeners, Shadow DOM, and storage reads are created lazily only when needed.

### Load in Firefox

1. Open `about:debugging#/runtime/this-firefox`
2. Click **Load Temporary Add-on…**
3. Select `manifest.json`
