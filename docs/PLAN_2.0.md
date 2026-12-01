# CleanCapture 2.0: plan

Status: **built, 2.0.0** (QA results in §10) · Design system: **Field** (option C of [DESIGN_SYSTEMS_2.0.md](DESIGN_SYSTEMS_2.0.md)) with a light theme · System spec: [FIELD_DESIGN_SYSTEM.md](FIELD_DESIGN_SYSTEM.md)

This document is the reference for 2.0, kept up to date as the work lands (§9).

## 1. Goal

Make CleanCapture read and work like a utility: high contrast, clear text, strong controls, plain utility language and strong usability. Every surface uses one design system, **Field**, in a dark theme (**Night**) and a light theme (**Day**).

2.0 is a visual and language release. Capture and recording behaviour stays as in 1.9.3, except where usability rules require a change (§5).

## 2. Light and dark: how the theme is chosen

**Decision: follow the system or browser setting automatically**, through the standard `prefers-color-scheme` preference.

Why this is the simpler and better option:
- It works on every surface with no extra code: the popup, the editor, video editor, recorder and welcome pages, and the overlays drawn on websites (the picker, recording panel and countdown). Browsers report the user's setting to all of them.
- It needs no new permission and no stored setting.
- It matches what users expect from a utility: it looks like the rest of their system.

| User's setting | Theme |
|---|---|
| Dark (OS or browser) | **Night** |
| Light (OS or browser) | **Day** |
| No preference | **Night** (Field is dark-first) |

A manual Light / Dark / Auto switch is **not** in 2.0. The tokens keep a `[data-theme]` hook so it can be added later without restyling.

## 3. Scope: every surface

| Surface | Files | Notes |
|---|---|---|
| Popup | `popup.*` | Mode switch, rows, Dropdowns & menus row, footer with version |
| Page overlays | `content.js` (shadow DOM styles) | Element picker label, area picker, recording frame and panel, countdown, frozen view, hints |
| Screenshot editor | `editor.*` | Toolbar, menus, crop bar, text-select bar, toasts |
| Video editor | `video.*` | Toolbar, timeline, crop, progress |
| Recorder page | `recorder.*` | Tab / window / screen recording and screenshots |
| Welcome page | `welcome.*` | |
| Store images and promo tiles | `store-assets/` | Redrawn in Field (Night), with one Day image |
| Icon | `icons/` | Kept; check contrast on dark and light toolbars |

## 4. Build approach

1. **One token source:** `tokens/field.tokens.json` in W3C design-tokens format, the same structure as the portfolio's Filings and Specimen systems (§FIELD_DESIGN_SYSTEM 9).
2. **Generated CSS:** `tokens/field.css` defines the custom properties (prefix `--cc-`) with Night as the default, Day under `@media (prefers-color-scheme: light)`, and a `[data-theme]` hook for later. A small script in `build.sh` writes it from the JSON, so the two never drift.
3. **Extension pages** link `field.css`. **Page overlays** can't use extension stylesheets inside websites, so the build inlines the same variables into the overlay's shadow-root style. Same source, same values.
4. **Fonts:**
   - Extension pages bundle **Inter** (UI) and **JetBrains Mono** (numbers, sizes, shortcuts, version) as local `woff2` files (both SIL OFL), loaded with `font-src 'self'`. About 250 KB, subset to Latin.
   - Overlays on websites use the system UI and monospace stacks, so the extension doesn't inject fonts into other people's pages.
5. **Order of work**, each step shippable:
   1. Tokens, the CSS generator and the contrast check script.
   2. Popup.
   3. Page overlays.
   4. Screenshot editor.
   5. Video editor and recorder.
   6. Welcome page.
   7. Store images.
   8. Full QA.
6. **Versions:** `2.0.0-beta.N` builds for your own testing; `2.0.0` when §8 passes.

## 5. Usability and language changes

| Area | 1.9.3 | 2.0 |
|---|---|---|
| Popup labels | "Full page", "Pick element", "Selected area", "This tab" | **"Capture full page", "Pick an element", "Drag an area", "Capture visible area", "Open menu, then capture", "Window or screen"**: verb first |
| Mode switch | "Screenshot / Record video" | **"Screenshot / Record"**, a high-contrast segmented control |
| Shortcuts | Small grey badges | Bordered key caps in mono, always visible |
| Targets | 32–52px | **≥ 40px everywhere, 44px in the popup** |
| Focus | 2px, varies by page | **3px signal ring** on every control, both themes |
| Status text | Mixed | Instrument style: "Ready · 729 × 2480", "Recording · 00:12", "Saved · PNG" |
| State cues | Mostly colour + label | Always shape + label: live dot, paused square, chosen = filled |
| Errors | Sentence about the failure | Says what to do: "This page is protected. Use Window or screen." |
| Forced colours (Windows High Contrast) | Untested | Supported: borders and focus use system colours |
| Reduced motion | Partly | Everywhere: no blinking dot, instant countdown numbers |

## 6. Out of scope for 2.0

- Manual theme switch (hook kept, §2).
- New capture or recording features.
- Firefox-specific UI changes beyond theming.

## 7. Risks

| Risk | Mitigation |
|---|---|
| Overlays look different from the extension pages because of the fonts | Same tokens; system fonts chosen to match the metrics; a visual check on 3 real sites (including the Robert Half page) |
| Websites' CSS leaks into overlays | Overlays stay in a closed shadow root with `all: initial` |
| Light theme on some sites makes overlays hard to see | The overlay frame and panel always use **Night** panel colours on any page (instrument chrome), with only the frame line adapting. Decided per component in FIELD_DESIGN_SYSTEM §6 |
| Bigger package from the fonts | Subset fonts; budget +300 KB |
| Store re-review for a large visual change | Same permissions; reviewer notes list "visual only" |

## 8. Test plan

| # | Test |
|---|---|
| D1 | Contrast script: every pair in FIELD_DESIGN_SYSTEM §3 checked in Night and Day; text ≥ 7:1, controls and focus ≥ 3:1 |
| D2 | axe (WCAG 2.1 AA + best practice) on every extension page, in both themes: 0 violations |
| D3 | Theme follows the setting: emulate dark → Night, light → Day, no preference → Night, on every page and overlay |
| D4 | Keyboard walk-through of popup, pickers, recording panel and both editors: every control reachable, 3px ring visible |
| D5 | Targets: every interactive element ≥ 40px tall (popup ≥ 44px), measured automatically |
| D6 | Forced-colours mode: controls and focus visible |
| D7 | Reduced motion: no blinking, no animated countdown |
| D8 | Visual screenshots of every surface in both themes, reviewed before release |
| D9 | Full regression: whole-element capture grid tests, menu capture, recording tests including the real Robert Half page, video editor, Firefox lint |

## 9. Progress

- [x] Design system chosen (Field + Day, follows the system setting)
- [x] Plan and system spec written
- [x] Tokens + generator + contrast script (`tokens/build.py`, run by `build.sh`; the build fails on any contrast failure)
- [x] Popup
- [x] Page overlays (always Night, from `field-tokens.js`; system fonts on websites)
- [x] Screenshot editor
- [x] Video editor and recorder
- [x] Welcome page
- [x] Store images (5 screenshots + 2 promo tiles; screenshot 3 shows the Day theme)
- [x] QA D1–D9, release 2.0.0

## 10. QA results (2.0.0)

| # | Result |
|---|---|
| D1 | 26 of 26 contrast pairs pass in both themes (text ≥ 7:1, controls and focus ≥ 3:1) |
| D2 | axe: 0 violations on popup, editor, video editor, recorder and welcome page, in Night and Day (10 runs) |
| D3 | Pages follow dark/light emulation; overlays stay Night on any site by design |
| D4 | Every page: Tab reaches controls with a 3px solid signal ring; recording panel buttons have the same ring |
| D5 | Popup rows 44px; every other control ≥ 40px. Exceptions: recorder checkboxes are 22px inside 40px clickable label rows; two links inside a sentence on the welcome page (WCAG inline exception) |
| D6 | Forced colours: controls keep 2px solid borders, focus uses the system Highlight colour |
| D7 | Reduced motion: 0 animated or transitioning elements on every page; no blinking dot |
| D8 | Screenshots of every surface in both themes reviewed |
| D9 | Whole-element grid T26–T32 pass; menu capture T34–T36 pass; recording T13–T24, T37–T46, T50–T51 pass; real Robert Half page: one frame around the 729 × 2480 card, 48 of 48 video frames free of panel and frame pixels; Firefox lint 0 errors |

**Found and fixed during QA:** when a tall element starts near the top of a page that can't scroll higher, the taller 2.0 panel covered the top 20px of the frame. The panel now moves above the frame's top edge when there's room.
