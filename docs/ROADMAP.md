# Polishing Roadmap — Genius Lyrics Scraper

This roadmap breaks down the polish work from the v1.0 CLI prototype ([scraper.py](file:///c:/Users/INV-IT-LAP-039/Documents/Personal/Code/genius-scrapper/scraper.py)) to a clean, resilient **v2.0** release featuring both the **polished Python CLI** and the **Netlify Web App** (on branch `development`).

---

## Phase 1: Quick Wins & Repo Hygiene (Low Effort, High Impact)

- [x] Create core documentation suite (`PRD.md`, `ARCHITECTURE.md`, `SYSTEM_DESIGN.md`, `CLI_REFERENCE.md`, `DEVELOPMENT.md`, `ROADMAP.md`)
- [x] Fix `README.md` inaccuracies (`"release_date"` JSON field, doc links, file references)
- [x] Add `.env.example` template (`GENIUS_ACCESS_TOKEN=your_token_here`)
- [x] Add `songs.example.txt` generic example file (alongside `songs.avenged.txt`)
- [x] Fix non-standard `-file` short flag → replace with `-i` / `--song-file`
- [x] Fix trailing-dot filename bug in `sanitize_filename()` (e.g., `M.I.A.` → `Avenged_Sevenfold_M.I.A.md`)
- [x] Unify `scrape_song_list()` to reuse `scrape_single_song()` so batch mode gets 4-stage fallback and per-song error isolation

---

## Phase 2: Modular Architecture Refactor

- [x] Create `src/genius_scraper/` package layout (`models.py`, `config.py`, `parser.py`, `cleaner.py`, `client.py`, `exporters/`, `cli.py`, `interactive.py`, `utils.py`)
- [x] Introduce typed `SongData`, `ScrapeResult`, and `BatchSummary` dataclasses
- [x] Implement `BaseExporter` protocol and exporter registry (`json`, `md`, `txt`)
- [x] Replace `print()` in core modules with Python `logging` (`--verbose`, `--quiet`)
- [x] Keep root `scraper.py` as a thin backward-compatible shim calling `genius_scraper.cli.main()`
- [x] Add `pyproject.toml` with package metadata, `genius-scraper` CLI script entry point, and `ruff` / `pytest` config

---

## Phase 3: Reliability, Resilience & Testing

- [x] Add offline unit test suite (`tests/test_cleaner.py`, `tests/test_parser.py`, `tests/test_exporters.py`, `tests/test_client.py`, `tests/test_cli.py`) runnable via `pytest` or `unittest`
- [x] Add `--skip-existing` flag to avoid re-scraping songs already present in `output/`
- [x] Add `--delay <seconds>` flag for rate-limit-friendly batch scraping
- [x] Add `--sort {popularity,title}` CLI flag for artist mode
- [x] Add `--failed-log <path>` to write failed/not-found queries for effortless retries
- [x] Harden `clean_lyrics()` for Genius `"See <Artist> Live"` promo banners and `\r\n` normalization
- [x] Standardize POSIX exit codes (`0` success, `1` failure, `2` CLI error) and non-interactive token failure

---

## Phase 4: Web Edition on Netlify (`web/` + `netlify/functions/`)

> Design & motion blueprint: [WEB_DESIGN_SPEC.md](WEB_DESIGN_SPEC.md) (Warm Analog Editorial + Equator-adapted micro-interactions + reversible dual preview).

- [x] Scaffold Vite + React + TypeScript + Tailwind CSS frontend in `web/` with Warm Analog Editorial theme tokens (`#FCF8F0` / `#3E2002` / `#FF9D69` / `#C8FDAB`), typography, and root `netlify.toml`
- [x] Build stateless Netlify Function `POST /api/scrape` (TypeScript + `cheerio`) supporting both Title/Artist search (multi-stage fallback) and Direct Genius URL scraping + `cleanLyrics()`
- [x] Build `POST /api/validate-token` Netlify Function for instant Genius token verification
- [x] Implement **Genius API Token Accordion Drawer** (white ↔ coral expand/collapse, masked input, show/hide, optional `localStorage` persistence, clear button, setup guide link)
- [x] Implement **Dual Search UI** (Title + Artist mode & Direct Genius URL mode) with loading/error states, clean-lyrics toggle, and staggered stanza reveal (`prefers-reduced-motion` compliant)
- [x] Implement **Decoupled Preview Stage (`PreviewStage.tsx` + `config/previewConfig.ts`)** supporting both fast live HTML previews (`web/src/previews/`) and real `@react-pdf/renderer` `<PDFViewer>` with a 1-line config revert switch
- [x] Implement **Client-Side PDF Generator** (`@react-pdf/renderer` in `web/src/pdf/`) with **3 selectable templates**:
  - [x] Template 1: *Minimalist Editorial*
  - [x] Template 2: *Vinyl Liner Notes*
  - [x] Template 3: *Studio Songbook*
- [x] Add quick-download buttons for `.pdf` (primary) plus `.md` / `.txt` / `.json` and copy-lyrics action
- [ ] Test locally with `netlify dev` and deploy preview on Netlify from `development` branch

---

## Phase 5: Power Features (Nice-to-Have / v2.1+)

- [ ] Optional `--group-by-artist` folder organization (`output/<Artist>/<Title>.<ext>`)
- [ ] Additional CLI exporters: **CSV** (batch metadata + lyrics summary) and **HTML**
- [ ] Optional **Rich** terminal UI (progress bars, colorized summary tables)
- [ ] GitHub Actions CI workflow (run `ruff check`, `pytest`, and `web` TypeScript build on push/PR)
- [ ] Local metadata cache / manifest (`manifest.json`) for incremental discography syncing
