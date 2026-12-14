# Firefox Add-ons (AMO) listing copy

Submit at https://addons.mozilla.org/developers/addon/submit/distribution → "On this site".
Upload `dist/clean-capture-firefox.zip` (built by `./build.sh`).

**Compatibility:** tick Firefox (desktop) only. Leave Firefox for Android unticked.
**Does your add-on use minified, concatenated or machine-generated code?** Only the unmodified third-party library in `vendor/tesseract/` (published npm builds). Our own code is not minified. If asked for sources, link the npm packages listed in vendor/tesseract/README.md.

**Name:** CleanCapture – Full Page Screenshot
**Add-on URL slug:** clean-capture
**Summary (250 chars max):**
The whole thing. Nothing else. Capture the whole page, any element, an open menu, an area or your screen, then mark it up. Record and edit video too. No ads, no tracking, nothing leaves your device.

**Description:**
The whole thing. Nothing else.

CleanCapture captures all of what you point at — the full element, the open menu, the long page — and takes nothing from you. No ads, no tracking, no accounts, no servers.

<b>Six ways to take a screenshot</b>
<ul>
<li>Full page — scrolls and stitches the whole page</li>
<li>Pick element — hover to highlight any part of the page (a card, table, chat or scrolling panel) and click to capture all of it, even when it's longer or wider than the screen</li>
<li>Selected area — drag a rectangle</li>
<li>This tab — the part of the page you can see now</li>
<li>Window or screen — another window, app or the whole screen</li>
<li>Dropdowns &amp; menus — a few seconds to open a menu (3–15 s, press + for more), then the page freezes so you can keep the menu, an item or an area</li>
</ul>

<b>Built-in editor</b>
Crop with drag handles, shapes (rectangle, ellipse, line, arrow), pen, highlighter, eraser, resizable text, numbered steps, magnifier, blur (rectangle, ellipse or brush), opacity, undo/redo. Select text inside the screenshot (offline text recognition), copy it or search it on Google. New screenshots are copied to the clipboard automatically. Low-resolution captures are upscaled to 2× and sharpened automatically, so text stays crisp.

<b>Export</b>
PNG, JPEG, PDF (A4 pages or one long page), copy to clipboard, print.

<b>Shortcuts</b>
Alt+Shift+F (full page), E (pick element), A (selected area), V (this tab).

<b>Screen recording</b>
Switch the popup to "Record video". Pick an element or drag an area right there on the page, adjust the frame or use the page until you're ready, then press Start recording for a countdown, a red frame, a timer and pause / edit frame / discard / stop controls (no sound for element and area recordings in Firefox). Or record a browser tab, a window or the whole screen. When you stop, a video editor opens: trim, cut out parts, crop, mute, then save — or delete it.

<b>Private by design</b>
No ads, no analytics, no accounts, and no connections to any server. Screenshots and recordings never leave your device. The source is open: https://github.com/ritwic13-droid/CleanCapture

**Categories:** Photos, Music & Videos (or "Other"); second choice: Web Development
**Tags:** screenshot, full page, pdf, annotate
**License:** MIT License
**Support site / Homepage:** https://github.com/ritwic13-droid/CleanCapture
**Privacy policy:** tick "This add-on has a privacy policy" and paste the text of PRIVACY.md
**Screenshots:** upload the five files `store-assets/screenshot-1-…` to `screenshot-5-…` in order
**Icon:** taken from the package automatically

**Notes to reviewer:**
No build step and no remote code. Permissions: activeTab, scripting, clipboardWrite; no host permissions.
In-page recording (Record video → Pick element / Selected area) uses browser.tabs.captureTab on the tab where the user invoked the extension, grabbing only the selected rectangle about 15 times a second and recording it with MediaRecorder in the background page. The UNSUPPORTED_API warnings (offscreen, tabCapture) are Chrome-only code paths that are checked before use and never run in Firefox.
Third-party code (unmodified, from npm): vendor/tesseract/ contains tesseract.js 7.0.0 and tesseract.js-core 7.0.0 (minified as published) plus English language data, used for offline text recognition. Sources and licences are listed in vendor/tesseract/README.md.
The extension makes no requests to any server (CSP: connect-src 'self'; 'wasm-unsafe-eval' is needed for the Tesseract WebAssembly module). To test: open any web page, click the toolbar icon and choose "Full page". To test recording: toolbar icon → Record video → Selected area → drag a rectangle → Start recording → wait for the countdown → Stop.
