# Polishing Roadmap — Genius Lyrics Scraper

This roadmap breaks down the polish work from the v1.0 prototype ([scraper.py](file:///c:/Users/INV-IT-LAP-039/Documents/Personal/Code/genius-scrapper/scraper.py)) to a clean, resilient, packaged **v2.0** release.

---

## Phase 1: Quick Wins & Repo Hygiene (Low Effort, High Impact)

- [x] Create core documentation suite (`PRD.md`, `ARCHITECTURE.md`, `SYSTEM_DESIGN.md`, `CLI_REFERENCE.md`, `DEVELOPMENT.md`, `ROADMAP.md`)
- [x] Fix `README.md` inaccuracies (`"release_date"` JSON field, doc links, file references)
- [ ] Add `.env.example` template (`GENIUS_ACCESS_TOKEN=your_token_here`)
- [ ] Add `songs.example.txt` generic example file (alongside `songs.avenged.txt`)
- [ ] Fix non-standard `-file` short flag → replace with `-i` / `--song-file` (keeping deprecation note if needed)
- [ ] Fix trailing-dot filename bug in `sanitize_filename()` (e.g., `M.I.A.` → `Avenged_Sevenfold_M.I.A.md`)
- [ ] Unify `scrape_song_list()` to reuse `scrape_single_song()` so batch mode gets 4-stage fallback and per-song error isolation

---

## Phase 2: Modular Architecture Refactor

- [ ] Create `src/genius_scraper/` package layout (`models.py`, `config.py`, `parser.py`, `cleaner.py`, `client.py`, `exporters/`, `cli.py`, `interactive.py`, `utils.py`)
- [ ] Introduce typed `SongData`, `ScrapeResult`, and `BatchSummary` dataclasses
- [ ] Implement `BaseExporter` protocol and exporter registry (`json`, `md`, `txt`)
- [ ] Replace `print()` in core modules with Python `logging` (`--verbose`, `--quiet`)
- [ ] Keep root `scraper.py` as a thin backward-compatible shim calling `genius_scraper.cli.main()`
- [ ] Add `pyproject.toml` with package metadata, `genius-scraper` CLI script entry point, and `ruff` / `pytest` config

---

## Phase 3: Reliability, Resilience & Testing

- [ ] Add `pytest` unit test suite (`tests/test_cleaner.py`, `test_parser.py`, `test_exporters.py`, `test_client.py`, `test_cli.py`) running 100% offline with mocks
- [ ] Add `--skip-existing` flag to avoid re-scraping songs already present in `output/`
- [ ] Add `--delay <seconds>` flag for rate-limit-friendly batch scraping
- [ ] Add `--sort {popularity,title}` CLI flag for artist mode
- [ ] Add `--failed-log <path>` to write failed/not-found queries for effortless retries
- [ ] Harden `clean_lyrics()` for Genius `"See <Artist> Live"` promo banners and `\r\n` normalization
- [ ] Standardize POSIX exit codes (`0` success, `1` failure, `2` CLI error) and non-interactive token failure

---

## Phase 4: Power Features (Nice-to-Have / v2.1+)

- [ ] Optional `--group-by-artist` folder organization (`output/<Artist>/<Title>.<ext>`)
- [ ] Additional exporters: **CSV** (batch metadata + lyrics summary) and **HTML**
- [ ] Optional **Rich** terminal UI (progress bars, colorized summary tables)
- [ ] GitHub Actions CI workflow (run `ruff check` + `pytest` on push/PR)
- [ ] Local metadata cache / manifest (`manifest.json`) for incremental discography syncing
