# Web Design & Motion Specification — Phase 4 (Netlify Web Edition)

| Field | Value |
|-------|-------|
| **Project** | Genius Lyrics Scraper (`genius-scrapper`) |
| **Document Version** | 1.0 |
| **Status** | Approved Design Plan (Pre-Implementation) |
| **Last Updated** | 2026-12-04 |
| **Design Direction** | Warm Analog Editorial (adapted from [The Equator Company](https://equatorcompany.com/?ref=onepagelove)) |

---

## 1. Aesthetic Direction

The Web Edition is designed as a **Warm Analog Editorial Print-Studio**—combining tactile paper-and-ink warmth with crisp geometric structure and purposeful micro-interactions inspired by The Equator Company, while removing agency landing-page overhead (no blocking `100svh` splash screen or heavy background video loops) so the scraper workbench is immediately usable above the fold.

### Guiding Principles
1. **Workbench First**: Token setup, song search / URL input, and live template preview are immediately accessible on initial load.
2. **Paper-to-Print Harmony**: The warm oat canvas mirrors physical print paper so the 3 PDF templates feel native to the workspace.
3. **Tactile, Fast Motion**: Interactions use crisp `120ms–250ms` transitions (inspired by Equator's accordion cards, hover-peeking pills, directional link wipes, and staggered text reveals) and strictly honor `prefers-reduced-motion: reduce`.
4. **Reversible Preview Architecture**: The live HTML preview and native `@react-pdf/renderer` PDF viewer are cleanly decoupled behind a single configuration switch so we can adjust or revert preview behavior without touching scraping or PDF export code.

---

## 2. Design Tokens

### 2.1 Color Palette (CSS Custom Properties / Tailwind Theme)

| Token | Hex | Role |
|-------|-----|------|
| `--color-oat` | `#FCF8F0` | Primary page canvas (warm paper desk) |
| `--color-surface` | `#FFFFFF` | Card base (collapsed Token panel, Search card, Preview sheet frame) |
| `--color-earth` | `#3E2002` | Primary ink, primary CTA fill, high-contrast headers, dark footer |
| `--color-earth-muted` | `#3E2002B3` (~70%) | Secondary body copy, helper text, inactive labels |
| `--color-earth-border` | `#3E20021F` (~12%) | Subtle structural hairline borders and dividers |
| `--color-coral` | `#FF9D69` | Expanded Token drawer background, active template accent, editorial highlights |
| `--color-coral-soft` | `#FEB891` | Secondary pill / tab accent inside coral surfaces |
| `--color-lime` | `#C8FDAB` | Verified token pill, `Clean Lyrics ON` badge, `[Verse]` / `[Chorus]` tags, success indicators |
| `--color-error` | `#B91C1C` | Inline validation and API error banners (401, 403, 404, 429, 502) |

### 2.2 Typography

| Role | Font Family | Characteristics |
|------|-------------|-----------------|
| **Display & UI Sans** | `Plus Jakarta Sans`, `Inter`, system sans | Tight display tracking (`-0.03em`), antialiased rendering, weights `400 / 500 / 600` |
| **Editorial Serif** *(PDF / Preview accent)* | `Newsreader` / `Instrument Serif` (or Georgia fallback) | Used in *Minimalist Editorial* song titles for authentic print hierarchy |
| **Monospace** | `JetBrains Mono`, monospace | Token input, `[Verse 1]` / `[Chorus]` section markers, API status codes, CLI command hints |

### 2.3 Spacing, Radii & Elevation
- **Card Radius**: Crisp `6px–8px` (echoing Equator's `5px` geometric card edges); pill badges use `9999px`; peeking drawer-pull tabs use `60px 60px 0 0`.
- **Page Padding**: Responsive horizontal margin (`20px` mobile → `32px` tablet → `48px` desktop, max container `1360px`).
- **Elevation**: Flat editorial layering using warm surface contrast (`#FCF8F0` vs `#FFFFFF`) and `1px` hairline borders rather than heavy drop shadows (subtle paper shadow reserved for the PDF preview sheet).

---

## 3. Page Layout & Component Map

```text
┌─────────────────────────────────────────────────────────────────────────┐
│ Sticky Top Bar (64px)                                                   │
│ [Wordmark: Genius Scraper]    [Token Status Pill]   [API Setup Link ↗]  │
├──────────────────────────────┬──────────────────────────────────────────┤
│ LEFT CONTROL RAIL (400px)    │ RIGHT PREVIEW & EXPORT STAGE (Flex 1)    │
│                              │                                          │
│ 1. BYOK Genius Token Drawer  │ 1. Template Switcher Bar                 │
│    (Accordion: White ↔ Coral)│    [Minimalist] [Vinyl Liner] [Songbook] │
│    - Masked input + Show/Hide│    [Live Preview | Real PDF]  [Download] │
│    - Validate Token button   │                                          │
│    - Remember in browser     │ 2. Document Canvas                       │
│    - Clear button            │    - Renders selected template with      │
│                              │      staggered stanza reveal on load     │
│ 2. Search / URL Card         │    - Empty state / Skeleton / Error card │
│    - Segmented mode switch:  │                                          │
│      [Title & Artist | URL]  │ 3. Quick Raw Exports Footer Bar          │
│    - Clean lyrics toggle     │    [.md] [.txt] [.json] [Copy Lyrics]    │
│    - Primary Scrape CTA      │                                          │
│                              │                                          │
│ 3. Song Metadata Card        │                                          │
│    (Post-scrape summary:     │                                          │
│     Album, Date, Featured,   │                                          │
│     Genius Source Link ↗)    │                                          │
├──────────────────────────────┴──────────────────────────────────────────┤
│ Compact Editorial Footer (Earth #3E2002 + Oat #FCF8F0 + Lime #C8FDAB)   │
│ CLI Companion Note · Template Overview · Privacy Note (Zero Token Logs) │
└─────────────────────────────────────────────────────────────────────────┘
```

- **Mobile (`< 1024px`)**: Stacks cleanly into a single column—Token Drawer (auto-collapsed once saved) → Search Card → Template Switcher & Download Bar → Preview Canvas.

---

## 4. Motion & Micro-Interaction Specification

Adapted from Equator Company's motion language, implemented with lightweight CSS transitions/keyframes (no heavy scroll-hijacking library required):

| Element | Interaction | Motion Spec |
|---------|-------------|-------------|
| **Token Accordion Card** | Hover / Expand / Collapse | Hover peeks bottom-right semi-circle `+` pill (`translateY(100% → 0)`, `120ms ease-out`). Expanding smoothly transitions height and shifts surface `#FFFFFF → #FF9D69` (`180ms ease-in-out`); content fades in after `60ms`. |
| **Nav & External Links** | Hover | Directional underline `:after` bar (`scaleX(0 → 1)`, `140ms ease-out`) with `transform-origin` flipping from right to left on hover. |
| **Scraped Lyrics Reveal** | Scrape Success | Metadata header and lyric stanzas cascade in with subtle stagger (`opacity: 0 → 1`, `translateY(6px → 0)`, `220ms ease-out`, `30ms` step capped at 12 stanzas so long songs never feel slow). |
| **Template Switcher Cards** | Hover / Select | Crisp background & border transition (`150ms ease-out`); active template shows a `#C8FDAB` lime indicator dot and peeking accent tab. |
| **Sticky Header** | Scroll (`> 24px`) | Compact height/border-bottom transition (`180ms ease-out`) keeping wordmark and token status anchored cleanly. |
| **Reduced Motion** | System preference | `@media (prefers-reduced-motion: reduce)` disables staggers, transforms, and accordion slides while preserving instant state clarity. |

---

## 5. Preventive Preview Architecture (Easy Revert & Adjustment)

Because a live HTML template preview is faster and more mobile-friendly than an embedded browser PDF iframe, while `@react-pdf/renderer`'s `<PDFViewer>` guarantees 100% print fidelity, both are isolated behind a **strict component boundary** in `web/src/`:

1. **Single Config Switch (`web/src/config/previewConfig.ts`)**:
   ```ts
   export type PreviewMode = "live" | "pdf";

   export const PREVIEW_CONFIG = {
     /** Switch to "pdf" to default directly to @react-pdf/renderer <PDFViewer> */
     defaultMode: "live" as PreviewMode,
     /** Set false to remove the live HTML preview completely and only show Real PDF */
     enableLiveHtmlPreview: true,
     /** Set false to disable staggered lyric reveal animations */
     enableMotionEffects: true,
   } as const;
   ```
2. **Strict Separation of Concerns**:
   - `web/src/previews/` — Pure HTML/Tailwind mirror components (`MinimalistPreview.tsx`, `VinylLinerPreview.tsx`, `StudioSongbookPreview.tsx`). Deleting or disabling this folder has **zero impact** on PDF generation or scraping.
   - `web/src/pdf/` — Canonical `@react-pdf/renderer` document components (`MinimalistPdf.tsx`, `VinylLinerPdf.tsx`, `StudioSongbookPdf.tsx`) used by both the **Real PDF** tab and the **Download PDF** button.
   - `web/src/components/PreviewStage.tsx` — Thin switcher reading `PREVIEW_CONFIG` and rendering either `previews/` or `<PDFViewer>` with the exact same `{ song, template }` props.
3. **Zero-Friction Revert Paths**:
   - **Want to prefer Real PDF by default?** Change `defaultMode: "pdf"` (1 line).
   - **Want to drop Live HTML Preview entirely?** Set `enableLiveHtmlPreview: false` (1 line) and optionally delete `web/src/previews/`.
   - **Want to tone down animations?** Set `enableMotionEffects: false` (1 line).

---

## 6. Alignment with the 3 PDF Templates

| Template ID | Name | Shared Visual Character (Web Preview & PDF) |
|-------------|------|---------------------------------------------|
| `minimalist` | **Minimalist Editorial** | Crisp white sheet, editorial serif title, subtle metadata bar (`Artist · Album · Release Date`), clean single-column lyrics, understated page footer. |
| `vinyl` | **Vinyl Liner Notes** | Deep espresso (`#3E2002`) typographic header band with warm oat/coral accent bar, featured artists & credits block, compact 2-column lyric flow option, Genius attribution footer. |
| `songbook` | **Studio Songbook** | Vocalist/musician practice layout with highlighted `#C8FDAB` lime/tinted section pills (`[Verse]`, `[Chorus]`, `[Bridge]`), generous `1.65` line height, and a dedicated right-hand margin column for handwritten chords/cues. |
