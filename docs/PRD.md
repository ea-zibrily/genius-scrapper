# Product Requirements Document (PRD) — Genius Lyrics Scraper

| Field | Value |
|-------|-------|
| **Project** | Genius Lyrics Scraper (`genius-scrapper`) |
| **Document Version** | 1.2 |
| **Status** | Active / Polishing & Web Edition (`development`) |
| **Last Updated** | 2026-12-04 |

---

## 1. Executive Summary

**Genius Lyrics Scraper** is a dual-interface lyrics extraction tool (Python CLI + Web App hosted on Netlify) that fetches song lyrics and structured metadata from [Genius.com](https://genius.com) and exports them into clean, reusable **JSON**, **Markdown (`.md`)**, **Plain Text (`.txt`)**, and **styled PDF** documents.

The project currently ships as a functional single-file Python CLI (`scraper.py`) supporting interactive and flag-based workflows. This PRD defines the product baseline, CLI polish requirements, and the **Netlify Web Edition** requirements (BYOK Genius API token input, title/artist & direct Genius URL search, and 3-template PDF export).

---

## 2. Problem Statement

Fetching lyrics and metadata from Genius manually or with ad-hoc scripts suffers from several recurring pain points:

1. **Noisy Raw Output**: Raw scraped text contains Genius UI artifacts (`N Contributors`, `<Title> Lyrics`, `You might also like`, `123Embed`).
2. **Inconsistent Search Reliability**: Exact `title + artist` queries frequently fail due to punctuation, featured artist credits, or minor spelling differences.
3. **Rigid Export Formats**: Different downstream workflows need different formats—Markdown for notes/Obsidian, JSON for NLP/data pipelines, and TXT for quick reading.
4. **Fragile Batch Runs**: Scraping a playlist or discography without fault isolation, rate-limit awareness, or resume capability causes wasted API calls and incomplete outputs.

---

## 3. Target Users & Personas

| Persona | Primary Goal | Preferred Mode | Preferred Output |
|---------|--------------|----------------|------------------|
| **Music Enthusiast / Archivist** | Save clean lyrics for personal libraries, Obsidian vaults, or printable PDFs | Interactive CLI / Web App | `.pdf`, `.md`, `.txt` |
| **Vocalist / Musician** | Print clean songbooks with section headers and space for chords/notes | Web App (PDF Templates) | `.pdf` |
| **Data / NLP Researcher** | Collect structured song corpora with metadata for text analysis or ML | CLI flags / batch `.txt` files | `.json` |
| **Developer / Automator** | Integrate lyrics fetching into shell scripts or scheduled workflows | CLI flags with non-interactive auth | `.json`, `.md` |

---

## 4. Product Scope

### 4.1 Current Baseline (v1.0 — Implemented)

- **Authentication**: Reads `GENIUS_ACCESS_TOKEN` from `.env`, environment variables, or `--token`, with an interactive first-run token setup wizard.
- **Scraping Modes**:
  - Single song lookup with 4-stage fallback (strict title+artist → combined query → title-only → direct URL lyrics scrape).
  - Batch song scraping via `--songs` CLI list or `--song-file` `.txt` input (supports comments `#` and `Title - Artist` / `Title by Artist` syntax).
  - Artist top songs / discography scraping via `--artist` and `--max-songs`.
- **Lyric Cleaning**: Regex-based stripping of contributor headers, title prefixes, `Embed` suffixes, and `You might also like` blocks (opt-out via `--no-clean`).
- **Multi-Format Export**: Saves `<Artist>_<Title>.{json,md,txt}` into a configurable output directory (`output/` by default), with cross-platform filename sanitization.
- **Dual UX**: Interactive terminal menu when run without flags; direct CLI flags for scripting.

### 4.2 Polishing & Web Edition Scope (v2.0 — Planned)

**CLI Polish:**
- **Unified Fallback & Resilience**: Apply the same multi-stage search fallback and per-song exception isolation across single-song, batch, and artist modes.
- **Modular Codebase**: Refactor monolithic `scraper.py` into a clean Python package with unit tests and linting.
- **Skip / Resume & Overwrite Control**: Avoid re-scraping songs that already exist in the output directory (`--skip-existing` / `--overwrite`).
- **Batch Reporting**: Emit a clear summary report of succeeded, skipped, and failed queries (optionally saving failed queries to a retry file).
- **Improved CLI Ergonomics**: Fix non-standard flags (e.g. `-file` → `-i`/`--song-file`), add `--sort`, `--quiet`/`--verbose`, and structured logging.
- **Documentation & Templates**: Provide `.env.example`, `songs.example.txt`, and complete project documentation.

**Web Edition (Hosted on Netlify):**
- **BYOK Genius API Token Panel**: User inputs their own Genius Access Token in the browser (with show/hide toggle, optional browser-local persistence, and quick token validation).
- **Dual Search Input**: Search by **Song Title + Artist** OR paste a **Direct Genius Song URL** (`https://genius.com/...-lyrics`).
- **Client-Side PDF Export with 3 Templates**: Live preview + instant download of selectable-text PDFs across 3 distinct visual templates (**Minimalist Editorial**, **Vinyl Liner Notes**, and **Studio Songbook**), plus optional `.md` / `.json` / `.txt` export.
- **Stateless Serverless Backend**: TypeScript Netlify Functions proxy requests to Genius API and parse lyrics HTML—no database or user accounts required.

### 4.3 Out of Scope

- Scraping non-Genius lyric providers (e.g., Musixmatch, AZLyrics) in v2.0.
- User accounts, server-side database storage (e.g. MongoDB/MERN), or storing user API tokens on a server.
- Circumventing Genius API authentication, rate limits, or bot protections.
- Downloading audio files or copyrighted album artwork binaries.

---

## 5. Functional Requirements

### 5.1 Authentication & Configuration

| ID | Requirement | Priority | Status |
|----|-------------|----------|--------|
| **FR-01** | Support token resolution in strict precedence: `--token` CLI flag > `GENIUS_ACCESS_TOKEN` env var > `.env` file > interactive prompt. | P0 | Implemented |
| **FR-02** | In non-interactive / CLI flag mode, fail fast with a non-zero exit code when no token is available (optional `--non-interactive` guard). | P1 | Planned |
| **FR-03** | Ship a tracked `.env.example` template while keeping `.env` git-ignored. | P0 | Planned |

### 5.2 Search & Scraping

| ID | Requirement | Priority | Status |
|----|-------------|----------|--------|
| **FR-04** | Parse song queries in `"Title - Artist"`, `"Title by Artist"`, and `"Title"` (with optional default artist) formats. | P0 | Implemented |
| **FR-05** | Scrape a single song using multi-stage fallback (exact → broad → title-only → direct URL lyrics fetch). | P0 | Implemented |
| **FR-06** | Scrape multiple songs from CLI arguments (`--songs`) and/or a text file (`--song-file`), ignoring blank lines and `#` comments. | P0 | Implemented |
| **FR-07** | Apply the same multi-stage fallback and per-item error isolation to batch scraping so one failed song never aborts the batch. | P0 | Planned |
| **FR-08** | Scrape top songs for an artist with configurable `--max-songs` and `--sort` (`popularity` or `title`). | P1 | Partial (`--sort` not exposed in CLI) |
| **FR-09** | Support `--skip-existing` to skip songs whose target output files already exist on disk. | P1 | Planned |

### 5.3 Data Processing & Cleaning

| ID | Requirement | Priority | Status |
|----|-------------|----------|--------|
| **FR-10** | Extract structured metadata: `id`, `title`, `artist`, `album`, `release_date`, `url`, `featured_artists`, and `lyrics`. | P0 | Implemented |
| **FR-11** | Clean common Genius artifacts while preserving section headers (`[Verse 1]`, `[Chorus]`, etc.) and allowing raw output via `--no-clean`. | P0 | Implemented |
| **FR-12** | Sanitize output filenames safely for Windows, macOS, and Linux, including handling trailing dots/spaces (e.g., `M.I.A.`). | P1 | Partial |

### 5.4 Exporting & Output

| ID | Requirement | Priority | Status |
|----|-------------|----------|--------|
| **FR-13** | Export to `json`, `md`, `txt`, or any combination / `all`. | P0 | Implemented |
| **FR-14** | Output UTF-8 encoded files with consistent schema across all exporters. | P0 | Implemented |
| **FR-15** | Support organizing outputs into per-artist subdirectories (`--group-by-artist`) as an optional flag. | P2 | Planned |
| **FR-16** | Export a batch run summary (succeeded/failed counts + optional `--failed-log` file for easy retries). | P1 | Planned |

### 5.5 User Experience

| ID | Requirement | Priority | Status |
|----|-------------|----------|--------|
| **FR-17** | Provide an interactive terminal menu when invoked with no action flags. | P0 | Implemented |
| **FR-18** | Return standard POSIX exit codes (`0` success, `1` error / total failure, `2` invalid CLI usage). | P1 | Planned |
| **FR-19** | Display progress feedback during batch and artist scraping. | P1 | Partial |

### 5.6 Web Edition (Netlify)

| ID | Requirement | Priority | Status |
|----|-------------|----------|--------|
| **FR-20** | Provide a dedicated Genius API Token input section (masked input, show/hide toggle, optional `localStorage` remember toggle, Clear button, and setup link to `genius.com/api-clients`). | P0 | Planned |
| **FR-21** | Support searching songs by **Title + optional Artist** OR by pasting a **Direct Genius URL** (`https://genius.com/...`). | P0 | Planned |
| **FR-22** | Proxy Genius API and lyrics HTML scraping through a stateless TypeScript Netlify Function (`POST /api/scrape`), passing the user's token via `X-Genius-Token` header without persisting or logging it. | P0 | Planned |
| **FR-23** | Allow users to download scraped lyrics as a **PDF** generated client-side with sanitized `<Artist>_<Title>.pdf` filenames. | P0 | Planned |
| **FR-24** | Provide **3 selectable PDF templates** with dual preview before download—fast live HTML preview + toggleable real `@react-pdf/renderer` PDF viewer (decoupled behind a config switch for easy adjustment/reversion): (1) *Minimalist Editorial*, (2) *Vinyl Liner Notes*, and (3) *Studio Songbook*. | P0 | Planned |
| **FR-25** | Allow toggling lyric cleaning (`clean` vs. raw) and optionally exporting `.md`, `.txt`, or `.json` from the web UI. | P1 | Planned |
| **FR-26** | Provide an optional token validation endpoint (`POST /api/validate-token`) so users receive immediate feedback if their Genius token is invalid. | P1 | Planned |
| **FR-27** | Implement the **Warm Analog Editorial** UI and tactile micro-interactions (collapsible Coral/Oat token accordion, directional link wipes, staggered stanza reveal) per [WEB_DESIGN_SPEC.md](WEB_DESIGN_SPEC.md), honoring `prefers-reduced-motion`. | P1 | Planned |

---

## 6. Non-Functional Requirements

| Category | Requirement |
|----------|-------------|
| **Reliability** | Transient HTTP/network failures must be retried with backoff (`retries=3` minimum); single-item failures in batch runs must be caught and logged without crashing. |
| **Rate-Limit Politeness** | Respect Genius API rate limits via configurable inter-request delay (`--delay`) and `lyricsgenius` sleep settings. |
| **Portability** | Must run on Python 3.10+ across Windows, macOS, and Linux with UTF-8 file I/O and safe path handling (`pathlib`). |
| **Security** | Access tokens must never be committed to Git, printed in logs, or embedded in exported files. |
| **Maintainability** | Modular architecture with type hints, docstrings, automated unit tests (mocked network calls), and >= 80% coverage on core logic. |
| **Usability** | Zero-friction setup (`pip install -r requirements.txt` or `pip install -e .`) and clear `--help` output. |

---

## 7. Risks, Constraints & Legal Considerations

1. **Upstream HTML/API Changes**: `lyricsgenius` relies on Genius web page scraping for lyrics text (the official Genius API returns metadata and URLs, not raw lyrics). Genius DOM changes can temporarily break scraping and require upgrading `lyricsgenius`.
2. **Rate Limiting & Cloudflare Challenges**: Aggressive batch scraping can trigger HTTP 429 or temporary blocks. Mitigate with request delays, retries, and `--skip-existing`.
3. **Copyright & Terms of Service**: Lyrics are copyrighted by their respective rights holders. This tool is intended for personal, educational, and research use in compliance with Genius's Terms of Service.

---

## 8. Success Metrics (v2.0 Polish)

- **Reliability**: 100% of batch runs complete and produce a summary even when individual queries fail or time out.
- **Testability**: Core parsing, cleaning, normalization, and exporting covered by fast offline `pytest` unit tests.
- **Documentation Accuracy**: Zero discrepancies between `README.md`, `CLI_REFERENCE.md`, and actual CLI flags / JSON output keys.
- **Developer Experience**: Clean modular package structure installable via `pyproject.toml` with a `genius-scraper` console entry point.
