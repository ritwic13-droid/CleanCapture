# CleanCapture 2.0: three utility design systems

**Brief:** a stronger utility design system with high contrast, clear text, strong UI, utility brand language and strong usability. Choose one; 2.0 applies it to the popup, page overlays, both editors, the recorder, the welcome page and the store images.

Visual comparison: [cleancapture-2.0-design-systems.png](cleancapture-2.0-design-systems.png) (same popup, recording panel and editor toolbar in each).

## Rules every option follows (the "utility" part)

| Area | Rule |
|---|---|
| Contrast | Body and labels ≥ **7:1** (WCAG AAA). Secondary text ≥ 7:1. Borders that show where a control is ≥ 3:1 |
| Text | Minimum 13px, 15px for primary labels; weights 600–800 for anything you act on; tabular numbers for timers and sizes |
| Targets | Every control ≥ **40px** tall (44px in the popup) |
| Focus | 3px solid focus ring in the accent colour on every control, always visible from the keyboard |
| State | Never colour alone: selected = filled + label, recording = red dot + timer + "Stop", paused = square icon + "Resume" |
| Shortcuts | Shown next to the action they trigger, every time, not hidden in a tooltip |
| One primary | One accent-filled action per view (e.g. Save PNG, Start recording) |
| Language | Verb first, plain, ≤ 4 words: "Capture full page", "Pick an element", "Drag an area", "Open menu, then capture". Status reads like an instrument: "Recording · 00:12", "Ready · 729 × 2480". Errors say what to do next |
| Motion | Only for state changes (dot, countdown); off under reduced motion |

## A. Instrument

Black, white and one signal colour. Reads like a measuring tool.

| Token | Value | Contrast |
|---|---|---|
| Text | `#000000` on `#FFFFFF` | 21:1 |
| Secondary | `#3D3D3D` | 10.9:1 |
| Signal (primary, focus) | `#FFD400` with black text | 14.7:1 |
| Record / Stop | `#A3000F` with white text | 8.2:1 |
| Lines | 2px black | — |

- **Shape:** 4px corners, 2px borders.
- **Type:** 800-weight headings; labels and toolbar in UPPERCASE with +0.02em tracking; monospace for sizes, timers and version.
- **Feel:** maximum contrast and the strongest "tool" character. The bright yellow is unusual among browser extensions, so it's memorable.
- **Trade-off:** the furthest from today's blue brand; uppercase labels are slightly slower to read in long lists.

## B. Blueprint

Deep ink on white with one strong blue. Closest to today; least relearning.

| Token | Value | Contrast |
|---|---|---|
| Text | `#0A0F1C` on `#FFFFFF` | 19.1:1 |
| Secondary | `#334155` | 10.4:1 |
| Primary / focus | `#1D4ED8` (white text on it) | 6.7:1 (AA; AAA for bold ≥ 18.66px) |
| Record / Stop | `#B91C1C` with white text | 6.5:1 (same) |
| Lines | 1.5px `#94A3B8` | — |

- **Shape:** 8px corners, 1.5px borders.
- **Type:** sentence-case labels, 700-weight headings.
- **Feel:** keeps the current brand (blue, the viewfinder motif, "The whole thing. Nothing else.") and makes it crisper and higher-contrast.
- **Trade-off:** the blue and red buttons sit at AA (6.5–6.7:1) rather than AAA unless their text is large and bold; the most conventional of the three.

## C. Field

Dark-first, with a safety-orange primary. Built for long sessions and dim rooms.

| Token | Value | Contrast |
|---|---|---|
| Text | `#F5F5F5` on `#0B0B0C` | 18:1 |
| Secondary | `#B4B4B8` | 9.5:1 |
| Primary / focus | `#FF7A1A` with near-black text | 7.5:1 |
| Record / Stop | `#B91C1C` with white text | 6.5:1 (AA; AAA for bold ≥ 18.66px) |
| Lines | 2px `#3A3A3F` | — |

- **Shape:** 6px corners, 2px borders.
- **Type:** UPPERCASE labels; monospace numbers.
- **Feel:** the most "pro tool" feel; orange on near-black is easy to find at a glance, and it's comfortable next to dark-mode apps.
- **Trade-off:** dark-only by default, so a light variant has to be designed too; orange replaces the brand blue.

## Recommendation

**A. Instrument.** It best matches the brief: every text pair is AAA, the strongest UI character, the clearest "utility" voice, and it stands apart from other screenshot tools. It costs the most change from the current blue brand. If keeping the existing brand matters more than maximum contrast, choose **B**.

**Next step after you choose:** a short 2.0 plan in RECORDING_PLAN.md, then tokens in one shared stylesheet, applied page by page, with axe and contrast checks on every page and new store images.
