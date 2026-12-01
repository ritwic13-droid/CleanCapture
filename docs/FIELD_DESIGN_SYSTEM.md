# Field: design system handoff

**For:** building the full Field system later and adding it to the **Systems** section of ritwicdesign.com, alongside **Filings** (this portfolio) and **Specimen** (squish.labs).
**Status:** built and shipping in CleanCapture 2.0. Tokens: `tokens/field.tokens.json` → `tokens/build.py` → `tokens/field.css` (pages) and `field-tokens.js` (in-page overlays). The build fails if any contrast pair in §4.3 drops below its target.

This file follows the structure of the portfolio's system pages and token files (W3C design-tokens JSON with a `com.ritwic.system` extension, two modes, a CSS prefix and a list of contrast pairs), so the result sits beside Filings and Specimen as a third system.

---

## 1. Card for the Systems index

> **03 · CleanCapture**
> ## Field
> The system behind CleanCapture: a dark field, one safety-orange signal and mono readouts, with a daylight theme that follows your system. Built for a tool you use dozens of times a day.
> *Tokens · components · motion · interactions · downloadable tokens*
> **Open Field →**

---

## 2. Page header (system page)

**Eyebrow:** Design system · CleanCapture · Field

**Headline:** A tool you can read at a glance

**Lead:**
> CleanCapture uses one small system I call Field. It reads like equipment: a dark field, strong outlines, labels in caps and readouts in mono, with one safety-orange signal for whatever you're about to do. Every text pair meets WCAG AAA, every control is at least 40 pixels tall, and the theme follows your system's light or dark setting.

**Meta rows:**
- **Themes:** Night (default, dark) and Day (light), chosen by the system or browser setting
- **Type:** Inter for reading and labels; JetBrains Mono for readouts, sizes, timers and keys
- **Accent:** one signal colour, used only for the primary action and focus; a separate red only for recording
- **Built as:** CSS custom properties generated from one token file, shared by the extension's pages and its in-page overlays

**Downloads (once built):** Tokens (JSON) · Tokens (CSS) · Motion (CSS) · Package (.tgz)

---

## 3. Principles

### Read at a glance
Text is ink on field, at least 7:1 in both themes. Secondary text is never fainter than 7:1 either. If something matters, it's labelled in words, not hinted at with colour.

### One signal, one alarm
Orange marks the one thing to do next (the primary action) and where keyboard focus is. Red means one thing only: recording is live. Nothing else is coloured.

### Built like equipment
2px outlines, 6px corners, caps on labels, mono on numbers, keys shown next to the actions they trigger. Controls are at least 40 pixels tall, and the state is always shown by shape and label as well as colour.

---

## 4. Colour tokens

Two themes share one set of names, so a component never names a colour directly. Day deepens the signal for text and focus to keep it readable on white, the same move Specimen makes for Bench.

### 4.1 Primitives

| Token | Value |
|---|---|
| `primitive.color.coal.950` | `#0B0B0C` |
| `primitive.color.coal.900` | `#18181B` |
| `primitive.color.coal.800` | `#232327` |
| `primitive.color.coal.700` | `#3A3A3F` |
| `primitive.color.coal.500` | `#71717A` |
| `primitive.color.coal.300` | `#B4B4B8` |
| `primitive.color.coal.50` | `#F5F5F5` |
| `primitive.color.chalk.0` | `#FFFFFF` |
| `primitive.color.chalk.50` | `#FAFAF7` |
| `primitive.color.chalk.100` | `#F0F0EC` |
| `primitive.color.chalk.200` | `#D4D4D0` |
| `primitive.color.chalk.700` | `#45454B` |
| `primitive.color.signal.400` | `#FF9A4D` |
| `primitive.color.signal.500` | `#FF7A1A` |
| `primitive.color.signal.800` | `#92310F` |
| `primitive.color.alarm.400` | `#EF4444` |
| `primitive.color.alarm.800` | `#A3000F` |
| `primitive.color.marker.400` | `#FACC15` (highlighter default only) |

### 4.2 Semantic

| Token | Night | Day | Used for |
|---|---|---|---|
| `color.surface` | coal.950 `#0B0B0C` | chalk.50 `#FAFAF7` | Page and popup background |
| `color.surface-raised` | coal.900 `#18181B` | chalk.0 `#FFFFFF` | Panels, menus, cards |
| `color.surface-sunken` | coal.800 `#232327` | chalk.100 `#F0F0EC` | Editor workspace, context bars |
| `color.ink` | coal.50 `#F5F5F5` | coal.950 `#0B0B0C` | Text, icons |
| `color.ink-muted` | coal.300 `#B4B4B8` | chalk.700 `#45454B` | Secondary text |
| `color.line` | coal.700 `#3A3A3F` | chalk.200 `#D4D4D0` | Dividers (decorative) |
| `color.line-strong` | coal.500 `#71717A` | coal.500 `#71717A` | Control borders |
| `color.signal` | signal.500 `#FF7A1A` | signal.500 `#FF7A1A` | Primary button fill |
| `color.on-signal` | coal.950 | coal.950 | Text on the primary button |
| `color.signal-text` | signal.400 `#FF9A4D` | signal.800 `#92310F` | Links, focus ring, chosen outline |
| `color.alarm` | alarm.800 `#A3000F` | alarm.800 `#A3000F` | Stop button fill |
| `color.on-alarm` | chalk.0 `#FFFFFF` | chalk.0 `#FFFFFF` | Text on Stop |
| `color.alarm-dot` | alarm.400 `#EF4444` | alarm.800 `#A3000F` | Live recording dot |
| `color.inverse` | coal.50 `#F5F5F5` | coal.950 `#0B0B0C` | Chosen state fill (switch, tool, menu item) |
| `color.on-inverse` | coal.950 | chalk.50 | Text on a chosen fill |

### 4.3 Contrast pairs (checked)

| Pair | Night | Day | Need |
|---|---|---|---|
| ink / surface | 18.0 | 18.8 | 7 |
| ink / surface-raised | 16.3 | 19.7 | 7 |
| ink-muted / surface | 9.5 | 9.1 | 7 |
| ink-muted / surface-raised | 8.6 | 9.5 | 7 |
| on-signal / signal | 7.5 | 7.5 | 7 |
| signal-text / surface | 9.4 | 7.5 | 7 (text), 3 (focus ring) |
| signal-text / surface-raised | 8.4 | 7.9 | 7 |
| on-inverse / inverse | 18.0 | 18.8 | 7 |
| on-alarm / alarm | 8.2 | 8.2 | 7 |
| alarm-dot / surface | 5.2 | 7.8 | 3 (non-text) |
| line-strong / surface | 4.1 | 4.6 | 3 (control borders) |
| line-strong / surface-raised | 3.7 | 4.8 | 3 |

All 26 pairs (including the ones above on `surface-raised` and `surface-sunken`) are checked by `tokens/build.py` on every build.

---

## 5. Type and grid

| Role | Face | Size / weight |
|---|---|---|
| Title (welcome, editors) | Inter | 28/32 · 800 · −0.02em |
| Section heading | Inter | 18/24 · 800 |
| Labels, buttons | Inter | 13/16 · 700 · uppercase · +0.04em |
| Row title (popup) | Inter | 15/20 · 700 |
| Body, descriptions | Inter | 14/20 · 500 |
| Readouts: sizes, timers, version | JetBrains Mono | 13–15px · 600 · tabular figures |
| Key caps | JetBrains Mono | 12/16 · 700, 2px border |

**Rules:** nothing below 12px, and running text never below 14px. Uppercase only for labels of two words or fewer, never for sentences.

**Grid:** 4px base; spacing steps 4 / 8 / 12 / 16 / 24 / 32. The popup is 340px wide with 12px padding.

**Lines and shape:** 2px borders on controls, 1px dividers; corners 6px on controls and 10px on panels; no shadows on the interface except under floating panels on websites (where they separate the panel from the page).

---

## 6. Components

All built from the same rules: 2px outlines, 6px corners, caps labels, mono readouts, a 3px signal focus ring, and at least 40px tall.

| Component | States | Notes |
|---|---|---|
| **Button** | rest, hover, pressed (inverts to ink instantly), focus, disabled (40 % + not-allowed cursor) | Variants: default (outline), **primary** (signal fill), **alarm** (Stop, Discard confirm) |
| **Segmented switch** | chosen = ink fill with surface text; other = outline | Screenshot / Record |
| **Action row** (popup) | rest, hover, focus, primary (signal ring), disabled | Icon · title · one-line description · key cap |
| **Key cap** | — | Mono, 2px outline; always next to its action |
| **Recording panel** (on websites) | ready, countdown, live, paused, confirm | Always Night colours on any website, as instrument chrome; dot + mono timer + labelled buttons |
| **Frame** (on websites) | ready (dashed), live (solid), editing (handles) | Signal-text in ready, alarm in live; always outside what's recorded |
| **Picker label** | — | Mono tag + size, e.g. `div.job-card 729 × 2480` |
| **Toolbar tool** | rest, chosen (ink fill), focus | Labels in caps, icon optional |
| **Menu** | open, item chosen (signal-text outline) | Shapes, Blur |
| **Timeline part** (video editor) | kept, selected (signal outline), removed (hatched) | Handles 12px wide, at least 40px tall |
| **Toast / status** | — | One line, instrument style: "Saved · PNG", "Copied" |
| **Hint** | — | Muted, sentence case, says what to do |

---

## 7. Motion

| Token | Value | Used for |
|---|---|---|
| `--cc-dur-tick` | 80 ms | A press inverting |
| `--cc-dur-step` | 140 ms | Menus, panels appearing |
| `--cc-ease-exact` | `cubic-bezier(.2, 0, 0, 1)` | All interface motion: fast in, no overshoot |
| Live dot | 1.2 s blink | Recording only |
| Reduced motion | No blink, instant countdown numbers, no transitions | Everything above |

---

## 8. Keyboard, touch and language

**Keyboard:** every control is reachable by Tab, with a 3px ring. Pickers run on arrows and Enter; Esc always backs out one step; shortcuts are shown on screen. The recording frame moves with the arrow keys and resizes with Shift + arrows. The video editor uses Space, S, [ ], Delete and ← →.

**Touch:** not a touch product (a browser extension). Targets stay at least 40px anyway.

**Language: utility voice**
- Verb first, four words or fewer: "Capture full page", "Pick an element", "Drag an area", "Open menu, then capture", "Start recording".
- Readouts like an instrument: "Ready · 729 × 2480", "Recording · 00:12", "Saved · PNG".
- Errors say what to do: "This page is protected. Use Window or screen."
- No exclamation marks; no "seamless", "powerful", "magic".

---

## 9. Token file skeleton

Same structure as `specimen-tokens.json`:

```json
{
  "$description": "Field, the design system behind CleanCapture. Single source of truth for the extension's pages and in-page overlays.",
  "$extensions": {
    "com.ritwic.system": {
      "name": "Field",
      "id": "field",
      "version": "1.0.0",
      "license": "MIT (tokens and code). Inter and JetBrains Mono are under the SIL Open Font License 1.1.",
      "modes": ["night", "day"],
      "defaultMode": "night",
      "cssPrefix": "cc",
      "modeSelectors": {
        "night": ":root",
        "day": "@media (prefers-color-scheme: light) :root"
      },
      "manualOverride": { "night": ":root[data-theme=\"night\"]", "day": ":root[data-theme=\"day\"]" },
      "colorScheme": { "night": "dark", "day": "light" },
      "contrast": [
        ["semantic.color.ink", "semantic.color.surface"],
        ["semantic.color.ink-muted", "semantic.color.surface"],
        ["semantic.color.on-signal", "semantic.color.signal"],
        ["semantic.color.signal-text", "semantic.color.surface"],
        ["semantic.color.on-alarm", "semantic.color.alarm"]
      ]
    }
  },
  "primitive": {
    "color": {
      "coal": { "950": { "$type": "color", "$value": "#0B0B0C" } },
      "signal": { "500": { "$type": "color", "$value": "#FF7A1A" } }
    }
  },
  "semantic": {
    "color": {
      "surface": { "$type": "color", "$value": "{primitive.color.coal.950}", "$extensions": { "com.ritwic.system": { "modes": { "day": "{primitive.color.chalk.50}" } } } }
    }
  }
}
```

Fill in the remaining primitives and semantics from §4, plus `dimension` (space, radius, border), `fontFamily`, `typography` (§5) and `duration` / `cubicBezier` (§7).

---

## 10. Page outline for the portfolio

Mirror Specimen's page:
1. **Header and meta** (§2), with downloads.
2. **Principles** (§3).
3. **Colour tokens:** Night and Day swatch boards side by side, with the contrast table (§4.3).
4. **Type and grid** (§5), with a live type specimen.
5. **Components:** live examples of the button set, segmented switch, popup row, recording panel in each state, frame states and timeline part (§6).
6. **Motion** (§7), with a reduced-motion note.
7. **Keyboard and language** (§8).
8. **Next system →** Filings.

**Images to make:** Night and Day popups side by side; the recording panel in its five states; the frame on a real page (the Robert Half example, with personal details blurred); a token board.

---

## 11. Open decisions for you

- Name: "Field" (working name), or something in the style of "Filings" and "Specimen".
- Whether the recording panel always stays Night on websites (recommended, as instrument chrome) or follows the theme.
- Whether to publish the tokens as a package (.tgz) like the other two systems.
