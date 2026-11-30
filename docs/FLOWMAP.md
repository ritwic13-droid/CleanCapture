# CleanCapture: navigation and flow map

Survey of every way into, through and out of the product (version 1.8.0), with the issues found and what 1.9.0 does about them. Companion to [RECORDING_PLAN.md](RECORDING_PLAN.md) §16.

## 1. Entry points

| Entry | Where | Notes |
|---|---|---|
| Toolbar button → popup | Browser toolbar | Main entry. The button is hidden in the browser's extensions (puzzle) menu until the user pins it |
| Keyboard shortcuts | Alt+Shift+F / E / A / V | Full page, Pick element, Selected area, This tab. Timer has no default key (browsers allow four suggested shortcuts) |
| Install | Store → install | Before 1.9.0: nothing happened after install |

## 2. Flow map

```mermaid
flowchart TD
  I[Install] -->|1.9.0| W[Welcome page]
  W --> T0[Pin the button]
  T0 --> P
  P[Popup] --> SW{Screenshot / Record video}
  P -->|recording running| BAN[Banner: Recording in progress → Stop]
  P -->|browser page, Web Store| RX[1.9.0: page modes disabled, reason shown; Window or screen still works]

  SW -->|Screenshot| FP[Full page]
  SW -->|Screenshot| PE[Pick element]
  SW -->|Screenshot| SA[Selected area]
  SW -->|Screenshot| TT[This tab]
  SW -->|Screenshot| TM[Dropdowns & menus]
  SW -->|Screenshot| WS[Window or screen]

  FP --> ED[Screenshot editor tab]
  PE -->|hover, ↑ ↓, click / Enter| ED
  SA -->|drag / Enter = whole view| ED
  TT --> ED
  TM -->|first time, 1.9.0| EX[How it works: 3 steps, 5 s or 10 s, Start]
  EX --> CD[Countdown pill on page]
  TM -->|after first time| CD
  CD -->|Esc| X[Cancelled]
  CD --> FR[Frozen view: click a part / drag / Shift+Enter all]
  FR -->|Esc| X
  FR --> ED
  WS --> RP1[Recorder page: choose window → 3 s → ED]

  SW -->|Record video| RPE[Pick element]
  SW -->|Record video| RSA[Selected area]
  SW -->|Record video| RBT[Browser tab]
  SW -->|Record video| RWS[Window or screen]
  RPE --> RDY[Ready: Start recording / Edit frame / Cancel]
  RSA --> RDY
  RDY -->|Start| CNT[Countdown with Back]
  CNT -->|Back / Esc| RDY
  CNT --> LIVE[Recording: Pause / Edit frame / Discard / Stop]
  LIVE -->|Discard → confirm| X
  LIVE -->|Stop, navigate away, popup Stop| VE[Video editor tab]
  RBT --> RP2[Recorder page: Start → share dialog] --> VE
  RWS --> RP2

  ED -->|Save PNG / JPEG / PDF, Copy, Print| OUT[File or clipboard]
  VE -->|Save video / Save original| OUT
  VE -->|Delete recording → confirm| X
```

## 3. Exits and escape hatches

| Step | How to back out | Consistent? |
|---|---|---|
| Pickers (element, area) | Esc | ✅ |
| Timer countdown | Esc | ✅ |
| Frozen view | Esc | ✅ |
| Recording ready | Cancel, Esc | ✅ |
| Recording countdown | Back, Esc | ✅ |
| Recording | Discard (confirm), Stop | ✅ |
| Video editor | Leave warning if unsaved, Delete recording | ✅ |
| Screenshot editor | **Before 1.9.0: closing the tab silently lost annotations** | ❌ → fixed |

## 4. Issues found

| # | Where | Issue | Severity | Fix in 1.9.0 |
|---|---|---|---|---|
| F1 | Dropdowns & menus (was "Timer") | Name described the mechanism, not the job; and no explanation before it starts: the popup closes and a countdown appears unexpectedly. First-time users don't know to open their menu, or that the page will freeze | High | Renamed **Dropdowns & menus** with a menu icon. First use shows **How it works** in the popup: 3 short steps, the time choice and **Start**. A **?** button shows it again any time |
| F2 | Dropdowns & menus | 5 seconds is too short for nested or slow menus, with no way to change it | Medium | A time picker beside the button (3, 5, 10, 15 s), the same choice in How it works, remembered; and **+** during the countdown adds 5 s without touching the mouse |
| F3 | Dropdowns & menus | No keyboard shortcut and no way to find where to set one | Medium | **Keyboard shortcuts** link in the popup footer opens the browser's shortcut settings |
| F4 | Install | Nothing after install: users don't learn about pinning, the modes, shortcuts or privacy | Medium | One-time **Welcome** page on install (not on updates) |
| F5 | Popup on browser pages (settings, new tab, Web Store) | Every option looks available; clicking one gives an error after the fact | Medium | Page-based options are disabled with the reason; **Window or screen** stays available |
| F6 | Screenshot editor | Closing the tab silently loses annotations (the video editor already warns) | Medium | Same leave warning when there are unsaved annotations |
| F7 | Popup, Record video | Note says area recording "needs Chrome or Edge", out of date since Firefox gained it in 1.5 | Low | Message corrected |
| F8 | Frozen view vs area picker | Enter means different things (keeps the highlighted part vs keeps the whole view) | Low | Kept, because the frozen view has a highlight and the area picker doesn't; both hints state exactly what Enter does |
| F9 | Editors | No way to start a new capture from an editor tab | Low | Not changed: a new capture needs the toolbar button or a shortcut on the page itself (browser security), which the welcome page explains |
| F10 | Popup | Remembers Screenshot / Record video between uses | — | Kept: the switch is labelled and visible at the top |

## 5. Tests (1.9.0)

| # | Test |
|---|---|
| T37 | Dropdowns & menus first use shows How it works with steps, 5 s / 10 s and Start; Start runs the timer with the chosen delay; second use starts straight away; **?** reopens it |
| T38 | 10 s setting: countdown starts at 10 |
| T39 | Popup on a browser page: page modes disabled with the reason; Window or screen enabled |
| T40 | Welcome page opens on install only, not when the browser restarts |
| T41 | Screenshot editor: leave warning only after annotating and not saving |
| T42 | Keyboard shortcuts link opens the browser's shortcut page |
| T43 | Regression: all earlier tests, axe on popup (both states), welcome page and editors, Firefox linter |

## 6. Results (Chromium, automated)

| # | Result |
|---|---|
| T37 | ✅ First use shows How it works (3 steps), focus on Start; Start runs it; second use starts at once; **?** reopens it. Popup with the explainer open: 0 axe violations |
| T38 | ✅ Choosing 10 s updates the picker and subtitle; countdown starts at 10; **+** makes it 15; Esc removes it; the choice is remembered; picking 3 s starts at 3 |
| T39 | ✅ On a browser page: note shown, 9/9 page options disabled, Window or screen still enabled |
| T40 | ✅ Welcome page on install; not again on restart (failed first: some setups report "install" on restart, so the extension now remembers it has welcomed you). Welcome page: 0 axe violations, light and dark |
| T41 | ✅ Screenshot editor: no warning when untouched, warning after drawing |
| T42 | ✅ Keyboard shortcuts button opens chrome://extensions/shortcuts |
| T43 | see RECORDING_PLAN.md §16 |
