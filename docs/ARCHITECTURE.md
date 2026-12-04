# Architecture Document — Genius Lyrics Scraper

| Field | Value |
|-------|-------|
| **Project** | Genius Lyrics Scraper (`genius-scrapper`) |
| **Document Version** | 1.2 |
| **Last Updated** | 2026-12-04 |

---

## 1. Architectural Overview

Genius Lyrics Scraper is a local, stateless CLI application that bridges the **Genius REST API** (for search and song metadata) and **Genius Web Pages** (for lyrics extraction, handled via `lyricsgenius`) to a local filesystem exporter pipeline.

This document describes:
1. The **Current Architecture (v1.0)** as implemented in `scraper.py`.
2. **Architectural Gaps & Technical Debt** identified during review.
3. The **Target Polished Architecture (v2.0)** for modular maintainability and testability.
4. **Architecture Decision Records (ADRs)** capturing key technical trade-offs.

---

## 2. Current Architecture (v1.0 Baseline)

Currently, all responsibilities live inside a single 549-line module ([scraper.py](file:///c:/Users/INV-IT-LAP-039/Documents/Personal/Code/genius-scrapper/scraper.py)).

```mermaid
flowchart TD
    User["User (Terminal / Shell Script)"] --> Main["main() - argparse CLI Entrypoint"]
    Main -->|No Action Flags| Interactive["run_interactive()"]
    Main -->|Action Flags| ClientInit["get_genius_client()"]
    Interactive --> ClientInit

    ClientInit -->|Loads .env / env / prompt| LG["lyricsgenius.Genius Client"]

    Main --> Single["scrape_single_song()"]
    Main --> Batch["scrape_song_list()"]
    Main --> Artist["scrape_artist_songs()"]
    Interactive --> Single
    Interactive --> Batch
    Interactive --> Artist

    Single --> LG
    Batch --> LG
    Artist --> LG

    LG -->|HTTPS REST + HTML| Genius["Genius.com API & Web"]

    Single --> Extract["extract_song_data() + clean_lyrics()"]
    Batch --> Extract
    Artist --> Extract

    Extract --> Export["export_song()"]
    Export --> JSON["save_as_json()"]
    Export --> MD["save_as_markdown()"]
    Export --> TXT["save_as_txt()"]

    JSON --> FS["Local Filesystem (output/)"]
    MD --> FS
    TXT --> FS
```

### Current File Layout

```text
genius-scrapper/
├── scraper.py              # Monolithic CLI + interactive UI + scraper + cleaners + exporters
├── requirements.txt        # lyricsgenius, python-dotenv
├── songs.avenged.txt       # Sample batch input list
├── .env                    # Local secret token (git-ignored)
├── .gitignore
├── README.md
└── output/                 # Exported files (git-ignored)
```

---

## 3. Identified Architectural Gaps & Technical Debt

| Area | Current State | Impact |
|------|---------------|--------|
| **Monolithic Module** | All concerns (CLI parsing, prompts, API calls, regex cleaning, file I/O) are coupled in `scraper.py`. | Hard to unit test individual components or add new exporters cleanly. |
| **Inconsistent Scraping Logic** | `scrape_single_song()` has a 4-stage fallback; `scrape_song_list()` only performs a single `search_song()` call with no try/except or URL fallback. | Batch mode has lower recall and crashes the whole batch on a single transient network error. |
| **Untyped Dictionaries** | Song data is passed around as raw `dict` objects rather than a typed model. | Prone to key drift (e.g., `README.md` documented `"year"` while code emits `"release_date"`). |
| **Direct `print()` / `input()` Coupling** | Core scraping and auth functions mix stdout printing and `sys.exit()` with business logic. | Cannot reuse scraping functions as a library or suppress output in automated pipelines. |
| **Windows Filename Edge Cases** | `sanitize_filename()` strips reserved characters but preserves trailing periods (e.g., `M.I.A.` → `Avenged_Sevenfold_M.I.A..md`). | Can produce awkward double dots or invalid paths on Windows when filenames end with `.` or spaces. |
| **Non-Standard CLI Flag** | `-file` is registered as a short flag alongside `--song-file`. | Violates POSIX conventions (`argparse` treats `-file` inconsistently with single-char short flags). |
| **No Test Suite or Packaging** | No `tests/` directory, no `pyproject.toml`, no linter/formatter configuration. | Regressions in regex cleaning or exporters go undetected. |

---

## 4. Target Architecture (v2.0 — Polished)

The v2.0 architecture separates **Presentation (CLI/Interactive)**, **Application Services (Scraping/Orchestration)**, **Domain Models & Processing (Cleaning/Parsing)**, and **Infrastructure (Genius Adapter & Exporters)** using clean, one-way dependencies.

```mermaid
flowchart LR
    subgraph Presentation["Presentation Layer"]
        CLI["cli.py (argparse / entry)"]
        TUI["interactive.py (menu prompts)"]
    end

    subgraph Application["Application Layer"]
        Service["ScraperService (single / batch / artist)"]
        Config["ConfigLoader (.env / env / flags)"]
    end

    subgraph Domain["Domain Layer"]
        Models["models.py (SongData, BatchReport)"]
        Parser["query_parser.py"]
        Cleaner["lyrics_cleaner.py"]
    end

    subgraph Infrastructure["Infrastructure Layer"]
        Adapter["GeniusClientAdapter (wraps lyricsgenius)"]
        Exporters["Exporters (JSON / MD / TXT Registry)"]
    end

    CLI --> Config
    CLI --> Service
    CLI --> TUI
    TUI --> Service
    Service --> Parser
    Service --> Cleaner
    Service --> Adapter
    Service --> Models
    Service --> Exporters
    Exporters --> Models
```

### Target Package Layout

```text
genius-scrapper/
├── docs/
│   ├── PRD.md
│   ├── ARCHITECTURE.md
│   ├── SYSTEM_DESIGN.md
│   ├── WEB_DESIGN_SPEC.md
│   ├── ROADMAP.md
│   ├── CLI_REFERENCE.md
│   └── DEVELOPMENT.md
├── src/
│   └── genius_scraper/         # Python CLI package (v2.0)
│       ├── __init__.py
│       ├── __main__.py         # Allows `python -m genius_scraper`
│       ├── cli.py              # Argument parsing & command dispatch
│       ├── interactive.py      # Interactive terminal menu
│       ├── config.py           # Token & settings resolution
│       ├── models.py           # SongData, ScrapeResult, BatchSummary dataclasses
│       ├── client.py           # Genius API wrapper (retry, delay, fallback)
│       ├── cleaner.py          # Lyrics artifact cleaning pipeline
│       ├── parser.py           # Query parsing & batch file loading
│       ├── exporters/
│       │   ├── __init__.py     # Exporter registry & format normalization
│       │   ├── base.py         # BaseExporter protocol
│       │   ├── json_exporter.py
│       │   ├── markdown_exporter.py
│       │   └── text_exporter.py
│       └── utils.py            # Filename sanitization, logging setup
├── web/                        # Netlify Web Edition (Vite + React + TS + Tailwind)
│   ├── index.html
│   ├── package.json
│   └── src/
│       ├── App.tsx
│       ├── config/
│       │   └── previewConfig.ts # Feature flags & 1-line default preview/motion revert switch
│       ├── components/         # TopBar, TokenDrawer, SearchCard, PreviewStage, ExportBar
│       ├── previews/           # Decoupled live HTML/Tailwind template previews (reversible)
│       │   ├── MinimalistPreview.tsx
│       │   ├── VinylLinerPreview.tsx
│       │   └── StudioSongbookPreview.tsx
│       ├── pdf/                # Canonical @react-pdf/renderer vector PDF templates
│       │   ├── MinimalistTemplate.tsx
│       │   ├── VinylLinerTemplate.tsx
│       │   └── StudioSongbookTemplate.tsx
│       ├── lib/                # API client, filename sanitizer, md/txt/json downloads
│       └── types/              # Shared SongData & TemplateId TypeScript types
├── netlify/
│   └── functions/              # Stateless TypeScript serverless endpoints
│       ├── scrape.ts           # POST /api/scrape (search + URL + cheerio lyrics)
│       ├── validate-token.ts   # POST /api/validate-token
│       └── lib/                # Shared Genius API & cleanLyrics helpers
├── netlify.toml                # Build command, publish dir, /api/* function routing
├── tests/
│   ├── test_cleaner.py
│   ├── test_parser.py
│   ├── test_exporters.py
│   ├── test_client.py
│   └── fixtures/               # Sample raw lyrics & mock Genius responses
├── scraper.py                  # Thin backward-compatible CLI entrypoint shim
├── pyproject.toml              # Python packaging, console script, pytest/ruff config
├── requirements.txt            # Python runtime dependencies
├── .env.example                # Safe token template
├── songs.example.txt           # Sample batch input file
└── README.md
```

### Dependency Rules

1. **Domain Layer (`models.py`, `cleaner.py`, `parser.py`)** has **zero** external network or I/O dependencies — 100% pure Python, trivial to unit test.
2. **Infrastructure Layer (`client.py`, `exporters/`)** depends only on the Domain Layer and third-party libraries (`lyricsgenius`).
3. **Application Layer (`config.py`, service orchestration)** coordinates Domain and Infrastructure without calling `input()` or `sys.exit()` directly.
4. **Presentation Layer (`cli.py`, `interactive.py`)** handles user I/O, formatting console output, and mapping exceptions to exit codes.

---

## 5. Web Edition Architecture (Netlify Jamstack)

To expose the scraper as a hosted web application on **Netlify** without over-engineering a database-backed stack (such as MERN), the Web Edition uses a **stateless Jamstack architecture**: a static React/TypeScript SPA paired with lightweight TypeScript Netlify Functions.

```mermaid
flowchart LR
    subgraph Browser["Client Browser"]
        UI["React + Vite + Tailwind UI"]
        Storage["localStorage (Optional BYOK Token)"]
        PDF["@react-pdf/renderer (3 PDF Templates)"]
        UI <--> Storage
        UI --> PDF
    end

    subgraph Netlify["Netlify Platform"]
        CDN["Netlify Edge CDN (Static web/dist)"]
        FnScrape["Netlify Function: POST /api/scrape"]
        FnVal["Netlify Function: POST /api/validate-token"]
    end

    subgraph External["Genius.com"]
        API["Genius REST API (api.genius.com)"]
        HTML["Genius Song Web Page (HTML)"]
    end

    Browser -->|Loads SPA| CDN
    UI -->|HTTPS JSON + X-Genius-Token| FnScrape
    UI -->|HTTPS + X-Genius-Token| FnVal
    FnScrape -->|Search & Song Metadata| API
    FnScrape -->|Fetch & Parse Lyrics via cheerio| HTML
    FnVal -->|Lightweight Auth Check| API
    FnScrape -->|Normalized SongData JSON| UI
```

### Why This Architecture Fits Netlify

1. **Zero Database Overhead**: The app is stateless—users bring their own Genius API token (BYOK), stored only in browser memory or `localStorage`.
2. **CORS & HTML Scraping Solved Cleanly**: Browsers cannot call `api.genius.com` or scrape `genius.com` HTML directly due to CORS. Netlify Functions handle both server-side in TypeScript using native `fetch` + `cheerio`.
3. **Zero Serverless PDF Bloat**: PDF generation runs 100% client-side with `@react-pdf/renderer`, avoiding heavy headless Chromium/Puppeteer bundles and serverless timeout limits.
4. **Coexists with Python CLI**: Both the Python CLI (`src/genius_scraper/`) and Web Edition (`web/` + `netlify/functions/`) live cleanly in one repo and share the exact same `SongData` schema and cleaning rules.

---

## 6. Architecture Decision Records (ADRs)

### ADR-001: Keep `lyricsgenius` as the Scraping Engine
- **Context**: Genius's official API provides search and metadata endpoints, but does not return lyrics text directly; lyrics must be scraped from song HTML pages.
- **Decision**: Continue using `lyricsgenius` behind an internal `GeniusClientAdapter` rather than writing a custom HTML scraper from scratch.
- **Consequences**: Saves maintenance on Genius DOM scraping, while the adapter isolates our codebase from upstream `lyricsgenius` API quirks and enables easy mocking in tests.

### ADR-002: Standard Library `argparse` + `dataclasses` Over Heavy Frameworks
- **Context**: The tool is a lightweight CLI utility with minimal runtime dependencies.
- **Decision**: Keep `argparse` and standard `dataclasses` for v2.0 (optionally enhancing terminal UX with `rich` later if desired).
- **Consequences**: Fast startup, minimal dependency footprint, and zero risk of framework churn.

### ADR-003: Backward-Compatible `scraper.py` Shim
- **Context**: Existing users and scripts invoke `python scraper.py ...`.
- **Decision**: After migrating code into `src/genius_scraper/`, keep a thin root `scraper.py` that delegates to `genius_scraper.cli.main()`, while also exposing a `genius-scraper` entry point via `pyproject.toml`.
- **Consequences**: Zero breaking changes for existing users while unlocking modern Python packaging.

### ADR-004: Strategy / Registry Pattern for Exporters
- **Context**: Output formats (`json`, `md`, `txt`) share identical `SongData` input and filename generation, and future formats (e.g., `csv`, `html`, `yaml`) may be added.
- **Decision**: Define a `BaseExporter` protocol (`extension: str`, `export(song: SongData, path: Path) -> None`) registered in a format map.
- **Consequences**: Adding a new output format requires creating one class and registering it—no changes to core scraping logic.

### ADR-005: Static SPA + Netlify Functions (TypeScript) Over MERN Stack
- **Context**: The web version needs to be hosted on Netlify with a user-supplied Genius API token, song search/URL scraping, and PDF downloads. Netlify Functions natively support TypeScript/JavaScript and Go (not Python).
- **Decision**: Use **Vite + React + TypeScript + Tailwind CSS** for the frontend and **TypeScript Netlify Functions** (`fetch` + `cheerio`) for `/api/scrape`, instead of a MERN stack (MongoDB/Express/React/Node).
- **Consequences**: Eliminates unnecessary database provisioning and server hosting costs, deploys natively on Netlify's free tier, and keeps backend code under ~200 lines. Trade-off: scraping/cleaning logic is maintained in both Python (CLI) and TypeScript (Web), kept in sync via shared fixtures and schema contracts.

### ADR-006: Client-Side Vector PDF Generation Over Server-Side Puppeteer
- **Context**: Users need to download scraped lyrics in 3 distinct PDF templates. Running headless Chrome/Puppeteer inside a Netlify Function exceeds typical bundle size limits and adds multi-second cold starts.
- **Decision**: Generate selectable-text vector PDFs in the browser using `@react-pdf/renderer` (with live template preview in React).
- **Consequences**: Instant downloads, crisp typography, multi-page flow for long songs, and zero serverless compute cost for PDF rendering.

### ADR-007: Decoupled Dual Preview Mode (`live` HTML + `<PDFViewer>`) with Revert Switch
- **Context**: Native browser PDF iframes (`<PDFViewer>`) can feel slow on template switching and behave inconsistently on mobile browsers, yet we want an effortless safety valve to adjust or revert to pure `<PDFViewer>` if the live HTML preview diverges or isn't preferred.
- **Decision**: Isolate live HTML template mirrors in `web/src/previews/` and canonical PDF documents in `web/src/pdf/`, controlled by `web/src/config/previewConfig.ts` (`defaultMode`, `enableLiveHtmlPreview`, `enableMotionEffects`) inside `PreviewStage.tsx`.
- **Consequences**: Users get instant responsive previews with an optional "Real PDF" tab, and reverting or disabling the live HTML preview or motion effects is a 1-line config change with zero impact on scraping or PDF exports.
