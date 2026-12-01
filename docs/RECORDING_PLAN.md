# In-page recording: plan and reference

Status: **1.9.1 done** (Chrome tested; Firefox needs a manual check) · Version: **1.9.1** · This document is the source of truth for the change. It is updated as the work lands (see "Progress").

## 1. Problem

Recording a **picked element** or **selected area** today:

1. The user picks the element or drags the area on their page.
2. A *new* recorder tab opens.
3. The browser's share dialog asks them to choose a tab or window, and they must find the tab they were already on.
4. Recording runs from that other tab, with no indication on the page of what is being recorded.

That is three unnecessary steps and a context switch for something the user already told us.

## 2. Desired flow

1. Popup → **Record video** → **Pick element** or **Selected area**.
2. The user picks the element or drags the area **on the page they are on**.
2a. *(Added in 1.6.0, §12)* A **ready** step: frame and panel appear, the page stays usable, and the user chooses **Start recording**, **Edit frame** or **Cancel**.
3. **No share dialog, no new tab.** The extension records the tab the user is on.
4. A **3-second countdown** appears over the chosen region.
5. Recording starts. The region gets a **red outline**. At its **top-right corner** a control bar shows:
   - a **blinking red dot** and a **running timestamp**
   - **Pause / Resume**
   - **Edit frame**: move or resize the recorded region (recording pauses while editing)
   - **Stop**
6. **Stop** opens a **video editor tab** where the user can review, trim, cut, crop and save the recording.

## 3. Does it make sense?

Yes. Notes and constraints:

| Topic | Decision |
|---|---|
| Skipping the share dialog | Possible in **Chrome / Edge** with the `tabCapture` API: the extension may capture the tab the user invoked it on, without a picker. Needs new permissions `tabCapture` and `offscreen` (recording runs in a hidden extension page because a service worker cannot record). |
| Firefox | **Same flow in Firefox** (requested during the work). Firefox has no `tabCapture`, but `tabs.captureTab` can grab any rectangle of the page the user invoked the extension on, without a share dialog. The background page grabs the region about 15 times a second, draws each grab onto a canvas and records the canvas. Trade-offs: **no sound**, and a lower, less even frame rate than Chrome (about 10–15 fps depending on the page). Needs no new Firefox permissions. |
| Keeping the controls out of the video | The red outline is drawn just **outside** the region and the control bar sits **above** its top-right corner, so neither appears in the recording. If the region touches the top of the window, the bar moves below the region; if there is no room outside at all, it sits inside the corner and will be visible in the video (documented limitation). |
| Countdown | Drawn over the region and removed before the first frame is recorded. Esc cancels. |
| Edit frame mid-recording | Recording pauses, the frame gets drag handles, **Done** resumes. The video keeps its original size; a frame with a different shape is fitted inside it with dark bars. |
| Picked element that moves | If the page scrolls, the frame follows the element. Parts of it outside the window are recorded as dark. A selected *area* stays fixed on screen. |
| Sound | Tab sound is recorded and still plays for the user while recording. Microphone is not offered in in-page mode (a hidden page cannot ask for microphone permission); it stays available on the recorder page. |
| Leaving the page | Navigating away or closing the tab stops the recording and opens the editor with what was captured. |
| Whole tab, window or screen | Unchanged: these still use the browser's share dialog, which is where you choose them. |

## 4. Architecture (Chrome)

```
popup ──start(record, element|area)──► background (service worker)
                                         │ injects content.js, asks it to pick
content.js (picker) ──picked(rect)─────► background
                                         │ tabCapture.getMediaStreamId(tab)
                                         │ creates offscreen.html (reason USER_MEDIA)
content.js (overlay) ◄─countdown────────┤
content.js ──countdown done────────────► background ──start(streamId, rect)──► offscreen.js
                                                                         getUserMedia(tab stream)
                                                                         crop frames to rect
                                                                         MediaRecorder → WebM
overlay buttons ──pause/resume/frame/stop──► background ──► offscreen.js
offscreen.js ──saved(id)───────────────► background ──opens──► video.html?id=…
```

- **Region coordinates** are CSS pixels of the tab's viewport. Tab frames are scaled by `frame.width / viewport width`.
- **Cropping** uses `MediaStreamTrackProcessor` → canvas copy → `MediaStreamTrackGenerator` (proven in 1.4 testing; direct `visibleRect` cropping produced black frames).
- **Storage**: the finished WebM is stored in the extension's local IndexedDB (same store as screenshots, `type: 'video'`) and opened by id. Nothing leaves the device.
- **Duration fix**: MediaRecorder WebM has no duration; the existing fix moves to a shared `webm.js` used by both recorders.

### Firefox variant

```
content.js (picker + overlay) ──picked / countdown──► background (event page, has a DOM)
                                                       ffrec.js: loop { tabs.captureTab(rect) → canvas }
                                                                 canvas.captureStream → MediaRecorder → WebM
overlay buttons ──pause/resume/region/stop──────────► background → ffrec.js
content.js pings every 10 s so Firefox keeps the background page alive while recording.
```

- `captureTab`'s rectangle is in document coordinates, so the overlay sends the page scroll offset with every region update.

## 5. Overlay spec (in the page)

- Rendered in a closed shadow root so page styles cannot affect it and it cannot affect the page.
- **Frame**: 3px red (`#ef4444`) outline, offset 3px outside the region, `pointer-events: none` so the page stays usable.
- **Countdown**: large white number in a dark circle at the region's centre; "Esc to cancel" below.
- **Control bar**: dark pill (`#111827`), above the frame's top-right corner.
  - `●` red dot, blinks while recording, grey square while paused (shape change, not colour alone)
  - `00:00` timestamp, tabular numerals, counts recorded time only
  - **Pause** / **Resume**
  - **Edit frame** / **Done**
  - **Stop** (red)
- **Edit frame mode**: 8 handles plus drag inside to move; frame clamped to the window; bar shows "Done".
- Keyboard: every control is a real button; Esc during countdown cancels.
- Screen-reader: bar is a labelled toolbar; state changes announced via a live region.

## 6. Video editor spec (`video.html`)

- **Preview**: video with play/pause, current time / total, click-to-seek.
- **Timeline**: thumbnail strip, playhead, the kept segments drawn as blocks.
  - **Trim**: drag the start and end handles.
  - **Split** at the playhead (S), **Delete** the selected segment (Delete key) to cut out a middle section.
  - Playback skips removed parts.
- **Crop**: frame with 8 handles over the preview, Apply / Reset.
- **Mute** sound toggle (shown when the recording has sound).
- **Undo / Redo** (Ctrl+Z / Ctrl+Shift+Z).
- **Save**:
  - no edits → saves the original file instantly
  - with edits → renders in the browser in real time (a 30-second clip takes about 30 seconds), with a progress bar, then saves WebM
- Keyboard: Space play/pause, ← / → step 1 s (Shift = 5 s), S split, Delete remove segment.

## 7. Permissions

| Permission | Why | Store justification |
|---|---|---|
| `tabCapture` | Record the tab the user started a recording on, without the share dialog | Records the current tab after the user picks an element or area to record from the extension's popup. Only that tab, only while recording, and the video stays on the device. |
| `offscreen` | A service worker cannot record video; a hidden extension page does the recording | Hosts the recording of the current tab in a hidden extension page, because the background service worker cannot use media APIs. No content is shown or sent anywhere. |

Firefox build: both are removed (not supported there). Firefox uses `tabs.captureTab`, covered by the existing `activeTab` permission.

## 8. Test plan

| # | Test | How |
|---|---|---|
| T1 | Pick element → countdown → recording starts without a share dialog or new tab | Playwright, Chromium with the extension |
| T2 | Selected area → same | Playwright |
| T3 | Overlay outline and bar are not in the recorded frames | Inspect saved video frames |
| T4 | Pause excludes time; timestamp matches recorded time | Compare duration to wall clock |
| T5 | Edit frame changes the recorded region | Inspect frames before / after |
| T6 | Stop opens the video editor with the recording | Playwright |
| T7 | Editor: trim, split + delete, crop, mute, save; output duration and size correct | ffprobe on the saved file |
| T8 | Navigating away stops and opens the editor | Playwright |
| T9 | Screenshot modes, popup, recorder page still work (regression) | Existing test scripts |
| T10 | Accessibility scan of popup, editor, video editor | axe |
| T11 | Firefox package passes Mozilla's linter | web-ext lint |
| T12 | Firefox in-page recording | Not possible here (no Firefox in the test environment): logic shared with Chrome where possible; needs a manual check |

## 9. Progress

- [x] Plan written
- [x] Offscreen recorder + tabCapture wiring (`offscreen.html/js`, `background.js`)
- [x] In-page overlay: countdown, frame, control bar, edit frame (`content.js`)
- [x] Video editor (`video.html/css/js`)
- [x] Recorder page hands off to video editor (`recorder.js`)
- [x] Firefox in-page recorder (`ffrec.js`) and build adjustments (`build.sh`)
- [x] Tests T1–T11 (results in §10)
- [x] Docs, store copy, version 1.5.0, packages, GitHub push
- [ ] T12: manual check in Firefox

## 10. Test results (Chromium, automated)

Chrome only lets an extension capture a tab after the user clicks its toolbar button or uses its shortcut. The automated tests cannot click the toolbar, so they ran with Chromium's testing switch `--allowlisted-extension-id`, which stands in for that click. Everything after that point is the real code path.

| # | Result |
|---|---|
| T1 | ✅ Pick element: countdown, then recording with **no share dialog and no new tab**. Output exactly the element's size (400 × 240). |
| T2 | ✅ Selected area: output exactly the dragged size (400 × 250). Esc during the countdown cancels and removes the overlay. |
| T3 | ✅ No red frame pixels on any edge of the recorded frames. A first run showed the control bar's shadow 10px into the top of the video; fixed by keeping the bar 16px clear of the region, re-checked: top rows clean. |
| T4 | ✅ Pausing for 1.5 s left the recorded length matching the on-screen timer. |
| T5 | ✅ Edit frame: narrowing the frame mid-recording is fitted into the original video size with dark side bars, as specified. The frame followed the element when the page scrolled. |
| T6 | ✅ Stop opens the video editor in the next tab with the recording (length, size and thumbnails correct). |
| T7 | ✅ Editor: split at 1.0 s, delete the first part, trim the end by 1.5 s, crop to 60 %, mute, undo/redo. Saved file: 1.82 s (expected 1.8), 240 × 150, no sound track. |
| T8 | ✅ Navigating the page during recording stops it and opens the editor. |
| T9 | ✅ Screenshot modes, popup (both modes) and recorder page still work; recorder-page recordings now open in the video editor too. |
| T10 | ✅ axe: 0 violations on popup (light, dark), screenshot editor, recorder, video editor (after fixing two findings in the video editor timeline). |
| T11 | ✅ Firefox package: 0 errors. New warnings are the Chrome-only APIs (`offscreen`, `tabCapture`), which the code checks for before using. |
| T12 | ⏳ Not run: no Firefox in the test environment. |

## 11. Known limitations

- **Firefox:** in-page recording has no sound and a lower frame rate (about 10–15 fps).
- **Microphone** is not available in in-page recording; use **Browser tab** or **Window or screen** for narration.
- If the region fills the whole window, the control bar has to sit inside it and will appear in the video.
- Saving an edited video takes about as long as the edited video plays.

## 12. Change for 1.6.0: a "ready" step before the countdown

**Request:** after picking the element or area, the user should be able to adjust things before recording starts: move the frame, scroll the page, and use the page normally (for example play, pause or scrub a video), then choose to start, edit the frame, or cancel, from the same panel at the frame's top-right.

**New flow**

1. Pick an element or drag an area (unchanged).
2. **Ready:** the red frame and the panel appear at once. Nothing is being recorded yet.
   - Panel: grey dot, "Ready", **Start recording** (red), **Edit frame**, **Cancel**.
   - The page works normally: scroll, click, type, play or scrub videos. The frame ignores the mouse, so clicks go to the page underneath.
   - **Edit frame** gives the frame its handles; **Done** returns to ready. A picked element is still followed when the page scrolls.
   - **Cancel** or Esc removes everything.
3. **Start recording** → 3-second countdown → recording, exactly as in 1.5. Esc during the countdown goes back to ready instead of cancelling.
4. Recording controls and Stop → editor are unchanged.

**Design notes**

- The frame is dashed and dimmer while ready, and solid red once recording, so it's clear when recording is actually happening.
- The background no longer waits for the countdown. The page tells it when to start (`recGo`), so a long ready step can't time out the background service worker.
- Tab capture is still allowed after a long ready step: Chrome keeps the toolbar-click permission until the page navigates or closes.

**Tests**

| # | Test |
|---|---|
| T13 | Ready panel appears after picking, with Start recording / Edit frame / Cancel, and nothing is recorded yet |
| T14 | While ready: clicking, typing and scrubbing a slider on the page work; scrolling moves the frame with a picked element |
| T15 | Edit frame while ready changes the region; the recording uses the new region |
| T16 | Cancel and Esc while ready remove the overlay; Esc during the countdown returns to ready |
| T17 | Start → countdown → recording → Stop → editor still works (T1–T8 re-run) |

**Progress**

- [x] Plan updated
- [x] Ready step in the overlay (`content.js`) and `recGo` start in the background (`background.js`)
- [x] Tests T13–T17
- [x] Version 1.6.0, packages, docs, GitHub push
- [ ] Manual check in Firefox (still open from T12)

**Results (Chromium, automated, same testing switch as §10)**

| # | Result |
|---|---|
| T13 | ✅ After picking: dashed frame, panel shows "Ready", Start recording / Edit frame / Cancel. No recorder page running. |
| T14 | ✅ While ready: clicked the page's video to play it, clicked a button twice, typed text, moved a slider, scrubbed the video; all worked. Scrolling moved the frame 60px with the element. Still nothing recorded. |
| T15 | ✅ Edit frame while ready: width 412 → 312; the recording came out 300 × 240 to match. |
| T16 | ✅ Esc and Cancel while ready remove the overlay. Esc during the countdown returns to ready, and the recorder never started. |
| T17 | ✅ Start → countdown → solid frame, Pause / Edit frame / Stop → Stop → editor. T1–T8, screenshot tests, accessibility scans (0 violations) and the Firefox linter (0 errors) re-run and passing. |

## 13. Change for 1.7.0: Back, Discard, picker pointer, and a full experience review

**Requests**
1. A clickable **Back** during the countdown (Esc was the only way out).
2. A **Discard** button while recording, with a confirm step.
3. The pointer is hard to see on the darkened page when selecting an area: make it high-contrast.
4. A full usability, accessibility and UX review of the whole experience, with fixes.

### 13.1 Review findings

Reviewed every step: popup → pickers → ready → countdown → recording → editor → save, plus the screenshot editor and recorder page. Severity: **H** blocks or loses work, **M** slows people down or excludes a group, **L** polish.

| # | Where | Finding | Sev | Fix in 1.7.0 |
|---|---|---|---|---|
| R1 | Countdown | No clickable way back; keyboard-only (Esc) | H | Panel stays visible during the countdown with **Back** |
| R2 | Recording | No way to throw a recording away; Stop always opens the editor | M | **Discard** → "Discard this recording?" **Discard** / **Keep recording**; recording pauses while asking |
| R3 | Area picker | Default crosshair disappears on the darkened page | H | High-contrast crosshair cursor (white outline, dark core) **plus full-width guide lines** that follow the pointer, so it stays visible even on sites that block custom cursors |
| R4 | Area picker | No size feedback while dragging | L | Live "W × H" label next to the selection |
| R5 | Area picker | A click or tiny drag silently cancels the whole action | M | Picker stays open and says "Drag a bigger area" |
| R6 | Area picker | Mouse only (WCAG 2.1.1) | M | **Enter** selects the whole visible page |
| R7 | Edit frame | Frame can only be moved or resized with a mouse (WCAG 2.1.1) | M | While editing: arrow keys move the frame 10px, Shift + arrows resize it; Enter = Done; announced to screen readers |
| R8 | Recording | Focus lands on **Stop**, so a stray Enter or Space ends the recording | M | Focus lands on **Pause** |
| R9 | Popup | Opening the popup mid-recording only gives "A recording is already running" after clicking an option | M | Popup shows a **Recording in progress** banner with **Stop recording** |
| R10 | Popup | Error on browser pages still says "Try Visible area" (renamed to "This tab") | L | Message updated |
| R11 | Video editor | Trimming needs a mouse (WCAG 2.1.1) | M | With a part selected, **[** sets its start and **]** its end to the playhead |
| R12 | Video editor | Closing the tab silently loses unsaved edits | M | Browser asks before leaving when there are unsaved edits |
| R13 | Video editor | No way to delete a recording from local storage (privacy) | M | **Delete recording** with a confirm; removes it and closes the tab |
| R14 | Video editor | Shortcuts aren't discoverable | L | Shortcut line under the timeline |

Checked and fine as is: colour contrast of all text and controls (axe, light and dark), visible focus rings, screen-reader names and live announcements, reduced-motion handling, the element picker's keyboard support, and the recorder page flow.

### 13.2 Tests

| # | Test |
|---|---|
| T18 | Countdown shows the panel with Back; Back returns to ready with nothing recorded |
| T19 | Discard → confirm → Keep recording resumes; Discard → confirm → Discard ends with no editor and nothing stored |
| T20 | Area picker: custom cursor set, guide lines follow the pointer, size label shows W × H; a click keeps the picker open; Enter selects the visible page |
| T21 | Edit frame with the keyboard: arrows move, Shift + arrows resize, Enter finishes |
| T22 | Focus on Pause when recording starts |
| T23 | Popup shows the recording banner and its Stop works |
| T24 | Editor: [ and ] trim, leave-page warning only with unsaved edits, Delete recording removes it |
| T25 | Full regression: T1–T17, screenshot tests, axe, Firefox lint |

### 13.3 Progress

- [x] Review written (§13.1) and plan updated
- [x] Overlay: Back, Discard, keyboard frame editing, Pause focus (`content.js`)
- [x] Recorders: discard without saving (`offscreen.js`, `ffrec.js`, `background.js`)
- [x] Area picker: cursor, guide lines, size label, small-drag and Enter (`content.js`)
- [x] Popup: recording banner, message fix (`popup.*`, `background.js`)
- [x] Editor: [ ] trim, leave warning, Delete recording, shortcut line (`video.*`, `db.js`)
- [x] Tests T18–T25
- [x] Version 1.7.0, packages, docs, GitHub push
- [ ] Manual check in Firefox (still open from T12)

### 13.4 Results (Chromium, automated, same testing switch as §10)

| # | Result |
|---|---|
| T18 | ✅ Countdown keeps the panel ("Starting in 2", **Back**, focused). Back → ready; recorder never started. |
| T19 | ✅ Discard → "Discard this recording?" with **Keep recording** (focused) and **Discard**. Keep → recording continues. Discard → overlay gone, "Recording discarded", no editor tab, nothing stored, hidden recorder closed. |
| T20 | ✅ High-contrast crosshair cursor set; both guide lines follow the pointer; size label "280 × 160" while dragging. A click keeps the picker open with "Drag a bigger area (at least 40 × 40)". Enter selects the whole visible page. |
| T21 | ✅ While editing: 3 × → moved the frame 30px, 2 × Shift+↓ made it 20px taller, Enter finished. |
| T22 | ✅ Focus lands on **Pause** when recording starts. |
| T23 | ✅ Popup shows "Recording in progress" with **Stop recording**; it stopped the recording and the editor opened. Light and dark popup: 0 axe violations (the banner button's red was darkened to pass contrast in dark mode). |
| T24 | ✅ `]` at 50 % → 1.7 s, `[` at 20 % → 1.0 s (of 3.3 s). Leaving with unsaved edits asks first. **Delete recording** asks, removes it from storage (1 → 0) and closes the tab. Shortcut line visible. |
| T25 | ✅ T1–T17 re-run and passing (no overlay pixels in recorded frames), screenshot modes and screenshot editor (crop, text recognition, PNG), recorder page, axe 0 violations on every page, Firefox linter 0 errors. |

Found and fixed during testing: the popup banner's button inherited the full-width capture-button styles; fixed before release.

## 14. Fix for 1.8.0: screenshots must capture the whole element or page

**Reported:** picking the "About the job" section on a LinkedIn job page (790 × 1991) saved only the first screenful, with no warning.

**Root cause:** to capture an element taller than the window, the extension scrolled only the **window**. LinkedIn, Gmail, Slack, Notion and most web apps scroll their content inside an **inner panel**. The window couldn't move, so the loop stopped after one slice and saved it as if complete.

### 14.1 Audit of every capture mode

| Mode | Situation | Before | Status |
|---|---|---|---|
| Pick element (not scrolling itself) | Inside an inner scrolling panel (LinkedIn) | **Cut off after one screen** | Broken → fixed |
| Pick element (not scrolling itself) | Inside a `position: fixed` container (dialogs, side sheets) | **Only the visible part**: never tried to scroll | Broken → fixed (scrolls the dialog's own scroller) |
| Pick element (not scrolling itself) | Wider than the window or its panel (wide tables, timelines) | **Cut off on the right** | Broken → fixed |
| Pick element (scrolls itself) | Taller than **two** windows (e.g. a long feed column) | **Middle section missing**: the old method only grabbed the top and bottom of the box | Broken → fixed |
| Pick element (scrolls itself) | Scrolls sideways (wide data grids) | **Only the visible columns** | Broken → fixed |
| Pick element (scrolls itself) | Sticky header inside it (table headers, chat date labels) | Header repeated in every slice | Fixed (made non-sticky during capture) |
| Full page | Window scrolls a little, real content in an inner panel | **Captured the window only**, missing the panel's content | Broken → fixed (captures whichever scrolls further) |
| Full page / Pick element | Longer than 80 screens | **Silently stopped at 80** | Broken → limit raised to 150 and the editor now **says so** when it hits it |
| Full page / Pick element | Anything that still can't be reached (content clipped by the site) | Silent | Editor now **warns** that part couldn't be reached |
| Selected area | Drag rectangle | Visible window only, by design | Unchanged (it's a rectangle on screen) |
| This tab | Visible window | By design | Unchanged |
| Window or screen | Browser's share dialog | By design | Unchanged |
| Record element / area | Video of what's on screen | By design: a video can only show what's visible | Unchanged |

### 14.2 New capture engine (one for every element)

Replaces the separate "box", "scrolling element" and "tail" paths with one tiling engine:

1. Work out the element's full content size: its whole box, or its full scroll area if it scrolls itself (both directions).
2. Find every container that can scroll it into view: its scrolling ancestors, innermost first, then the page.
3. Find what clips it on screen: the window and every ancestor with hidden or scrolling overflow.
4. Walk the content in a grid, row by row and column by column. For each tile: scroll the element itself, then its ancestors, until that tile's top-left sits at the top-left of the visible area. Capture the visible part, and record where it sits in the content.
5. Stop when the bottom-right is covered. If something can't be reached, or the frame limit is hit, flag it so the editor can say so.
6. Put every scroll position back afterwards.

Fixed headers and banners outside the element are hidden, and sticky elements are made non-sticky, so nothing repeats between tiles.

### 14.3 Tests

Each test page uses a grid of uniquely coloured, numbered cells. The saved image is sampled at the centre of every cell and must show that cell's exact colour, so a missing, repeated or shifted slice fails.

| # | Test |
|---|---|
| T26 | LinkedIn-style page: fixed header, content in an inner scroller, pick a 2000px section → full height, every cell correct |
| T27 | Window-scrolled page, pick a 3000px section → full height |
| T28 | Scrolling element 1400px tall with 5000px of content (taller than two windows) → all 5000px, no gap |
| T29 | Wide table (2600px) inside a horizontally scrolling panel: pick the table → full width; pick the panel → full scroll width |
| T30 | Element inside a fixed dialog with its own scroller → full height |
| T31 | Full page where the window scrolls 40px but the main panel scrolls 4000px → the panel's full content |
| T32 | Sticky header inside a scrolling element appears once |
| T33 | Regression: all earlier screenshot and recording tests |

### 14.4 Progress

- [x] Root cause found and audit written
- [x] Tiling engine (`content.js`, `background.js`)
- [x] Full-page inner-scroller detection, 150-frame limit, "incomplete" flag and editor warning
- [x] Tests T26–T33
- [x] Timer capture for menus and hover states (§15)
- [x] Version 1.8.0, packages, docs, GitHub push
- [ ] Manual check in Firefox (still open from T12)

### 14.5 Results (Chromium, automated)

Every output is checked at **exact size, no scaling**, and every 100px cell is sampled for its exact colour.

| # | Result |
|---|---|
| T26 | ✅ LinkedIn-style inner panel: 600 × 2000, 120/120 cells correct, page scroll positions restored |
| T27 | ✅ Window-scrolled page: 500 × 3000, 150/150 |
| T28 | ✅ Scrolling element 1400px tall with 5000px content: 400 × 5000, 200/200 (the old method left a gap here) |
| T29 | ✅ Wide table in a sideways panel: 2600 × 600, 156/156; the panel itself: 2600 × 600, 156/156 |
| T30 | ✅ Element in a fixed dialog's scroller: 500 × 1800, 90/90 |
| T31 | ✅ Full page where the window scrolls 40px but the panel scrolls 4000px: 985 × 4000 (the panel), 240/240 |
| T32 | ✅ Sticky header inside a list appears once: 400 × 1540, 60/60. Content spilling 15px past its box is included: 400 × 1500 |
| T33 | ✅ Earlier picker sizes (card, tall section, scrolling panel), screenshot editor, all recording tests T1–T24, axe 0 violations, Firefox linter 0 errors |

Found during testing and fixed: (1) full page lost the chosen panel before capturing it; (2) content visibly overflowing a picked element was cut at the element's edge; (3) my first version of these tests scaled the output before checking, which would have hidden a short capture. They now demand exact sizes.

## 15. Timer capture for dropdowns, menus and hover states (1.8.0)

**Request:** a way to screenshot a dropdown or hover menu. Today it closes the moment you click the extension's button or move to pick something.

**Design**

1. Popup → Screenshot → **Dropdowns & menus**. The popup closes.
2. A small pill at the top-right of the page counts down **5 s**: "Open your menu now". It ignores the mouse, never takes focus, and is removed before the capture, so the menu stays open and the pill isn't in the image.
3. At 0 the visible page is captured **and frozen**: the still image covers the page, so moving the mouse can't close the menu any more. At the same moment the position of every visible element is recorded, menu items included.
4. On the frozen view:
   - **hover** highlights the part under the pointer, with its tag and size (↑ / ↓ for parent / child), and **click** keeps that part;
   - **drag** keeps a rectangle;
   - **Enter** keeps the whole view; **Esc** cancels.
5. The result opens in the screenshot editor as usual.

The keyboard shortcuts also capture without moving the mouse: with a menu open, **Alt+Shift+V** captures the visible page. The popup lists this as a tip.

**Limits:** the frozen view covers what's on screen (a menu is on screen by definition). Parts inside other sites' frames or closed shadow roots can be dragged as an area but not hover-picked.

**Tests**

| # | Test |
|---|---|
| T34 | Hover-opened CSS menu: open it during the countdown; the frozen view shows it; click a menu item → output is exactly that item's size and colours |
| T35 | Click-opened menu: same, with drag-select of the open menu |
| T36 | Esc on the frozen view cancels; Enter keeps the whole view; the pill never appears in the output |

**Results:** ✅ T34 hover menu: captured while open, still on the frozen view after the live menu closed; clicking "Two" gave exactly 200 × 40 in its colour. ✅ T35 click menu: dragged area exactly 210 × 90 with the menu's colours. ✅ T36 Esc closes with no editor; Shift+Enter keeps 1000 × 650; no pill in the image.

## 16. 1.9.0: navigation survey, Dropdowns & menus, brand

- **Navigation and flow survey:** [FLOWMAP.md](FLOWMAP.md) maps every entry, path and exit, lists 10 issues and the fixes. Results are in its §6.
- **"Timer" renamed "Dropdowns & menus"**, with a menu icon, a first-use explainer, a **?** help button, a time picker (3/5/10/15 s, remembered) and **+** during the countdown to add 5 s.
- **Brand:** [BRAND.md](BRAND.md) sets the idea ("The whole thing. Nothing else."), voice, colours, type, the viewfinder motif and the store-image system. The store copy, welcome page and all seven store images follow it. The images are now illustrated product scenes, not screenshots.
- **T43 regression:** whole-element tests T26–T32 (exact size, every cell), Dropdowns & menus tests T34–T36, picker sizes, screenshot editor, recording tests T1–T24, axe on every page, Firefox linter. Results in the 1.9.0 commit message and below.

## 17. 1.9.1: record-pick frame fix, Dropdowns & menus row

- **Bug (found in real use):** recording a picked element framed the wrong part of the page. At the click, the code kept only the part of the element that was on screen, as a fixed box, then slid that box by the scroll distance with no limits. A tall element (a whole article) dragged a screen-sized box onto unrelated content; an element that was half on screen stayed half-framed even after it was scrolled fully into view.
- **Fix (content.js):** if the picked element fits on screen, it is scrolled fully into view before the frame is drawn, so the frame covers all of it. While the page scrolls, the frame moves with the element but stays on screen and, when it can, inside the element (`followRect`). Its size never changes, because the video's size is fixed when recording starts.
- **T44 record-pick frame:** the real content.js on a test page with a stubbed extension API, picking a 900 × 504 diagram half off screen, a 940 × 5209 article and a 900 × 160 card, then scrolling both ways. ✅ 1.9.1: 0 failures; every frame covers the element on screen, tracks it exactly when it is fully visible and never leaves the screen. ❌ 1.9.0 on the same test: 4 failures, including the frame jumping to 373–1073 after a 373 px scroll, as in the reported recording.
- **Dropdowns & menus row (popup):** was three bordered boxes with a label squeezed to 136 px and a 103 px row. Now one card like every other row, with the time picker and **?** as small chips in the shortcut slot, and a shorter description ("Open a menu; the page freezes in 5 s"). Row height 70 px, matching its neighbours; checked in light and dark, with keyboard focus.

## 18. 1.9.2: record the whole picked element, even when it's taller than the screen

*Combined with §17:* §17 (pushed from another session as 1.9.1) kept the frame on screen and scrolled a short element fully into view. This section adds the whole-element outline, the travelling window for tall elements, header avoidance and room for the panel. The code keeps §17's scroll-into-view and uses its on-screen clamping for a frame the user has edited.

**Reported:** Record video → Pick element on a long job description (869 × 2414). Only part of it was framed, a fixed site header was inside the frame, and after scrolling the frame drifted half off the screen.

**Root cause:** the frame was the part of the element on screen *at the moment of picking*, at a fixed size. On scroll it moved with the element at that size, so it slid off the screen. Nothing showed that the rest of the element was selected.

**What a recording can do:** a video only shows what's on screen at each moment, so a 2,414px element can't be filmed in one go. The fix makes that clear and makes scrolling through it work:

| | Before | 1.9.2 |
|---|---|---|
| What's outlined | Only the part on screen at pick time | **The whole element**, a thin dashed red outline that moves with it |
| What's recorded | A fixed rectangle that slid off the screen when you scrolled | A **recording window** as wide as the element and as tall as the screen allows. It stays on screen and travels through the element as you scroll, so scrolling while recording films all of it |
| Fixed site headers | Recorded over the content | The window starts below a fixed or sticky header that covers the top of the element |
| The control panel | Inside the frame (recorded) when the element filled the screen | The window leaves a strip at the top for the panel, so the panel isn't recorded |
| Guidance | None | The panel says "Taller than the screen · scroll while recording" |

Elements that fit on screen behave as before: the window is the element. **Edit frame** still lets you set a custom window; after editing, it follows the element's movement like a selected area.

**Tests**

| # | Test |
|---|---|
| T47 | Page with a fixed 60px header and a 2400px element: the ready outline covers the whole element (2400px tall); the window starts below the header and leaves room for the panel; the panel shows the scroll hint |
| T48 | Record, scroll 900px while recording, stop: video size never changes; first frame shows the element's top rows, last frame shows rows about 900px further down; no header or panel pixels in any frame |
| T49 | Short element (fits on screen): unchanged; the window equals the element, no hint (T1–T24 re-run) |

**Results (Chromium, automated; same testing switch as §10)**

| # | Result |
|---|---|
| T47 | ✅ Whole-element outline 620 × 2420 (the 600 × 2400 element plus 10px margin each side). Recording window 600 × 526, starting at y = 116: below the 60px header, with the panel at y 61–100 in the strip above. Scroll hint shown |
| T48 | ✅ Scrolled 900px while recording. Every frame of the video is 600 × 526. The first frame's centre shows grid row 2, the last frame's row 11 (≈ 900px further). No header or panel pixels in either frame |
| T49 | ✅ A 500 × 300 element that fits on screen: window 500 × 300, no outline, no hint, video 500 × 300. T1–T24, T26–T42, axe and the Firefox linter re-run and passing |

**Not covered:** the reporter's real page (Robert Half), which I can't open; the test page copies its structure (fixed header, long section, window scrolling). Firefox recording still untested by hand.

**Process note:** the 1.8 audit (§14.1) marked recording a picked element as "by design: a video can only show what's visible" and changed nothing, without saying clearly that a tall element would only be partly framed. That decision should have been raised, not settled silently.

## 19. 1.9.3: one frame, and Pick again

**Reported:** after picking a tall section on a job page, two dashed red frames appeared: one around the section, and one higher up covering "Search more jobs" above it. Suggested fix: a way to deselect a frame, or to choose one, the other or both.

**Cause:** 1.9.2 drew two things in the same style: an outline of the whole element and the recording window. When the element started part way down the screen, the window, which is screen-height, was pulled up to fit and covered content above the element.

**Decision (UX strategy, kept simple)**

- **Job:** record exactly the part of the page I picked.
- **Real problem:** "I can't tell what will be recorded", not "I need to choose between frames". The second frame wasn't something the user picked.

| Option | Verdict |
|---|---|
| A. Deselect button per frame | Treats the symptom; asks the user to clean up after the tool |
| B. Choose one / other / both / cancel | Exposes an internal detail; "both" doesn't match anything the user picked |
| **C. One frame, around the whole element** | **Chosen:** removes the ambiguity at its source |

Option C needs two supporting changes:
1. **Pick again** in the ready panel, for when the picker grabbed the wrong element (one level too high or too low), so the user doesn't have to go back through the popup.
2. The panel states the element's size and "scroll while recording", which replaces the second outline as the cue that the element continues off screen.

**Hypothesis:** with one frame that starts at the element's top edge, users start recording without second-guessing what's in it. **Signal:** on the reported page, one frame appears and starts at "Sr Product Designer".

**Clarified by the reporter:** of the two frames, the wanted one is the one stretching **top to bottom** around the whole element; the unwanted one covered only the part on screen. (A first draft of this fix kept the wrong one; corrected before release.)

**Behaviour**
- **One frame, around the whole element**, top to bottom, moving with it as you scroll. There's no second frame.
- **What's recorded is the part of that element on screen**, inside the frame, below any fixed header and the panel strip. Scrolling while recording films all of it. This region isn't drawn; it's simply what the frame holds on screen.
- Picking an element taller than the screen scrolls it so its top edge sits just below the panel's strip, so recording starts at the element's top.
- The panel says, for example, "845 × 2414 · scroll while recording".
- **Edit frame** switches to editing the recorded region directly (with handles), as before.
- **Pick again** (ready step only) closes the frame and reopens the same picker: element or area.

**Tests**

| # | Test |
|---|---|
| T50 | Tall element starting mid-screen, page header not fixed (like the report): after picking, exactly one frame, around the whole element (its full height); first video frame shows the element's first rows; nothing from above the element in any frame |
| T51 | Pick again reopens the element picker; picking a different element frames that one |
| T52 | Re-run T47–T49 and all earlier recording tests |

**Results, 1.9.3 (one frame, Pick again, robust alignment, masking)**

Tested on the **reporter's real page** (roberthalf.com job 02310-0013544373), using a session environment allowed to reach roberthalf.com, resources.roberthalfonline.com and s7d9.scene7.com:

| Check | Result |
|---|---|
| Picker label | `div.sc-jEACwC.jxuRCZ 729 × 2480` (the reporter saw 845 × 2414 at their window size) |
| Ready state | **1** frame, exactly the card (80, 76, 729 × 2480); panel above it at y 21–60; hint "729 × 2480 · scroll while recording" |
| Video, every frame (19 sampled) | Constant 728 × 816; starts at the card's top edge; no panel pixels; once scrolled past the card's end, the area below it is masked dark instead of showing the rest of the page |

**Found and fixed during this round:**
1. **The panel was recorded** when the reserved strip (56px) was smaller than the panel plus its gap. Now 76px, and the panel can never be placed inside the recorded region.
2. **The site's own scroll padding** (78px on Robert Half) moved the card lower than intended, leaving a dark band. The alignment now measures where the card landed and corrects it.
3. **Content below the card** was recorded after scrolling past its end. The recorder now masks everything outside the picked element.
4. **A 1px dark edge** on odd widths: the video size now rounds down.

Also new: the popup always shows the installed version at the bottom.

**Open:** in one of five runs of the 1.7 test file, pressing **Stop recording** in the popup didn't open the editor within 20 s. It passed on four re-runs and I couldn't reproduce it. If you ever see Stop in the popup do nothing, use Stop on the page panel and tell me.
