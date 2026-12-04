# System Design Document — Genius Lyrics Scraper

| Field | Value |
|-------|-------|
| **Project** | Genius Lyrics Scraper (`genius-scrapper`) |
| **Document Version** | 1.2 |
| **Last Updated** | 2026-12-04 |

---

## 1. Overview

This document specifies the internal data flows, component interfaces, data models, algorithms, error-handling strategies, and testing design for **Genius Lyrics Scraper**. It covers both the verified v1.0 behavior in [scraper.py](file:///c:/Users/INV-IT-LAP-039/Documents/Personal/Code/genius-scrapper/scraper.py) and the target v2.0 polish design.

---

## 2. Core Data Models

### 2.1 `SongData` (Canonical Internal Representation)

All scrapers produce a normalized `SongData` record consumed by every exporter.

```python
@dataclass(slots=True)
class SongData:
    id: int | None
    title: str
    artist: str
    album: str | None
    release_date: str | None
    url: str
    featured_artists: list[str]
    lyrics: str
```

#### Field Extraction Rules
- `album`: `lyricsgenius` may return `song.album` as either a `dict` (`{"name": "...", "release_date_for_display": "..."}`) or a plain `str` or `None`.
  - If `dict`: extract `album.get("name")` and prefer `album.get("release_date_for_display")` over `song.year`.
  - If `str`: use directly.
- `featured_artists`: filter `getattr(song, "featured_artists", [])` for `dict` items containing `"name"`.
- `lyrics`: processed through `clean_lyrics(raw_lyrics, song.title)` unless `--no-clean` is set.

### 2.2 `ScrapeResult` & `BatchSummary` (v2.0 Target)

```python
@dataclass(slots=True)
class ScrapeResult:
    query: str
    status: Literal["success", "skipped", "not_found", "error"]
    song: SongData | None = None
    files: list[Path] = field(default_factory=list)
    error_message: str | None = None

@dataclass(slots=True)
class BatchSummary:
    total: int
    succeeded: int
    skipped: int
    not_found: int
    failed: int
    results: list[ScrapeResult]
```

---

## 3. Execution Flows & Sequence Diagrams

### 3.1 Single Song Multi-Stage Fallback Flow

To maximize match recall against Genius search quirks, single-song scraping (and v2.0 batch scraping) uses a 4-stage fallback pipeline:

```mermaid
sequenceDiagram
    actor User
    participant Service as ScraperService
    participant Client as GeniusClient (lyricsgenius)
    participant Cleaner as LyricsCleaner
    participant Exporter as ExporterRegistry

    User->>Service: scrape_single_song(title, artist)
    Service->>Service: parse_song_query(title, artist)

    alt Artist provided
        Service->>Client: Stage 1: search_song(title, artist)
        Client-->>Service: Song | None | Exception
    end

    alt Song not found
        Service->>Client: Stage 2: search_song("title artist") or search_song(title)
        Client-->>Service: Song | None | Exception
    end

    alt Song still not found & Artist provided
        Service->>Client: Stage 3: search_song(title)
        Client-->>Service: Song | None | Exception
    end

    alt Song found but lyrics empty & URL exists
        Service->>Client: Stage 4: lyrics(song_url=song.url)
        Client-->>Service: raw_lyrics | None
    end

    alt Song found
        Service->>Cleaner: clean_lyrics(raw_lyrics, song.title)
        Cleaner-->>Service: cleaned_lyrics
        Service->>Exporter: export_song(SongData, output_dir, formats)
        Exporter-->>User: Saved file paths
    else Not found
        Service-->>User: ScrapeResult(status="not_found")
    end
```

### 3.2 Batch Scraping Flow (v2.0 Resilient Design)

```mermaid
flowchart TD
    Start["Inputs: --songs and/or --song-file"] --> Merge["Merge & Deduplicate Queries"]
    Merge --> Loop{"Next Query"}
    Loop -->|Done| Summary["Emit BatchSummary + Optional --failed-log"]
    Loop -->|Has Query| Parse["parse_song_query(query, default_artist)"]
    Parse --> SkipCheck{"--skip-existing AND files exist?"}
    SkipCheck -->|Yes| RecordSkip["Record status='skipped'"] --> Loop
    SkipCheck -->|No| Fallback["Run 4-Stage Fallback (wrapped in try/except)"]
    Fallback -->|Success| Export["Export to Requested Formats"]
    Export --> Delay["Politeness Sleep (--delay)"] --> Loop
    Fallback -->|Not Found| RecordNF["Record status='not_found'"] --> Delay
    Fallback -->|Exception| RecordErr["Log & Record status='error'"] --> Delay
```

> **Note (v1.0 vs v2.0):** In v1.0, `scrape_song_list()` calls `genius.search_song()` once without the 4-stage fallback or per-item `try/except`. Unifying batch mode to delegate to `scrape_single_song()` is a P0 polish item.

### 3.3 Artist Discography Flow

1. Resolve `artist_name`, `max_songs` (default `5`), and `sort` (`"popularity"` default, `"title"` optional).
2. Call `genius.search_artist(artist_name, max_songs=max_songs, sort=sort)`.
3. Validate `artist` and `artist.songs` are non-empty.
4. For each song: extract `SongData`, optionally clean lyrics, and export to requested formats.

---

## 4. Subsystems & Algorithms

### 4.1 Configuration & Secret Resolution

Token resolution follows strict precedence so CI/CLI scripts never hang unexpectedly while interactive users get a smooth onboarding flow:

```text
1. --token CLI argument              (Highest priority)
2. GENIUS_ACCESS_TOKEN env variable
3. .env file in working directory    (Loaded via python-dotenv)
4. Interactive prompt + optional .env save  (Only when stdin is a TTY)
```

- **Security invariant**: Never log or print the token value; `.env` remains in `.gitignore`.

### 4.2 Query Parsing (`parse_song_query`)

Transforms raw user strings into `(title, artist)`:

| Input Example | Default Artist | Parsed Output `(title, artist)` |
|---------------|----------------|---------------------------------|
| `"Afterlife - Avenged Sevenfold"` | `""` | `("Afterlife", "Avenged Sevenfold")` |
| `"Bohemian Rhapsody by Queen"` | `""` | `("Bohemian Rhapsody", "Queen")` |
| `"Yellow"` | `"Coldplay"` | `("Yellow", "Coldplay")` |
| `"Imagine"` | `""` | `("Imagine", "")` |

- `" - "` is checked first (with `maxsplit=1`) so hyphenated words like `"Anti-Hero"` are not falsely split.
- `" by "` uses case-insensitive regex `\s+by\s+` with `maxsplit=1`.

### 4.3 Lyric Cleaning Pipeline (`clean_lyrics`)

When `clean=True` (default), raw lyrics pass through sequential regex stages:

1. **Strip Contributor & Lyrics Header**:
   `r"^\d+\s*Contributors?.*?[Ll]yrics\n?"` (`re.DOTALL`) — removes Genius's top contributor count, translations list, and `<Title> Lyrics` banner.
2. **Strip Leading Title Prefix**:
   `rf"^{re.escape(song_title)}\s*[Ll]yrics\n?"` (`re.IGNORECASE`) — catches headers without contributor counts.
3. **Strip Trailing Embed Marker**:
   `r"\d*Embed$"` — removes trailing `Embed` or `123Embed`.
4. **Strip Inline Recommendation Artifacts**:
   `r"You might also like"` — removes injected Genius recommendation text.
5. **Safety Fallback**:
   If cleaning produces an empty string, fall back to `raw_lyrics.strip()` so valid lyrics are never accidentally wiped out.

**Planned v2.0 Cleaning Improvements**:
- Collapse excessive blank lines (`\n{3,}` → `\n\n`) and normalize `\r\n` to `\n`.
- Handle Genius `"See <Artist> Live\nGet tickets as low as $..."` promo banners that appear inside some scraped pages.

### 4.4 Format Normalization (`normalize_formats`)

Maps flexible user inputs (CLI flags or interactive menu choices) into a deduplicated canonical list from `["json", "md", "txt"]`:

| Input | Normalized Output |
|-------|-------------------|
| `""`, `"all"`, `"*"`, `"4"` | `["json", "md", "txt"]` |
| `"json"`, `"1"` | `["json"]` |
| `"md"`, `"markdown"`, `"2"` | `["md"]` |
| `"txt"`, `"text"`, `"3"` | `["txt"]` |
| `"json, md"`, `"1 2"` | `["json", "md"]` |
| Unrecognized string | `["json", "md", "txt"]` (fallback; v2.0 should warn or validate strictly in CLI mode) |

### 4.5 Cross-Platform Filename Sanitization (`sanitize_filename`)

Generates deterministic, filesystem-safe names using `<Artist>_<Title>.<ext>`:

1. Remove OS-reserved characters: `[\\/*?:"<>|]`.
2. Strip leading/trailing whitespace and replace spaces with `_`.
3. Fallback to `"untitled"` if empty.

**Planned v2.0 Hardening**:
- Strip trailing `.` characters (e.g., `M.I.A.` → `M.I.A` so the file becomes `Avenged_Sevenfold_M.I.A.md` instead of `Avenged_Sevenfold_M.I.A..md`, avoiding Windows trailing-dot quirks).
- Collapse repeated underscores (`_+` → `_`) and enforce a safe max filename length (e.g., 180 chars) to avoid `MAX_PATH` issues on Windows.

---

## 5. Error Handling, Rate Limiting & Resilience

| Failure Mode | Strategy |
|--------------|----------|
| **Missing / Invalid Genius Token** | Prompt interactively if TTY; exit with code `1` and actionable setup link if non-interactive or HTTP 401. |
| **Song Not Found (404 / empty result)** | Walk 4-stage fallback; if still missing, record `not_found` and continue batch. |
| **HTTP 429 (Rate Limit) / Network Timeout** | Configure `lyricsgenius.Genius(..., retries=3, sleep_time=0.5, timeout=15)` plus optional `--delay` between batch items. |
| **Empty Lyrics on Valid Song** | Trigger Stage 4 direct `genius.lyrics(song_url=song.url)` scrape. |
| **File I/O Error (Permissions / Path)** | Catch `OSError`, report clear path context, and record `error` without losing already-saved files. |

---

## 6. Observability & Logging Design (v2.0)

Replace raw `print()` calls in core modules with Python's `logging` module:
- **Default level (`INFO`)**: Clean user-facing progress lines (`[+]`, `[*]`, `[!]`).
- **`--verbose` (`DEBUG`)**: Shows fallback stages, HTTP retries, and raw vs. cleaned character counts.
- **`--quiet` (`WARNING`)**: Suppresses progress noise for cron/pipeline usage.

---

## 7. Testing Strategy (v2.0)

All automated tests must run **offline** (no real Genius API token or network required):

| Test Suite | Scope | Technique |
|------------|-------|-----------|
| `test_cleaner.py` | Contributor headers, `Embed`, `You might also like`, live ticket banners, empty fallback | Parametrized pytest cases + raw lyric fixtures |
| `test_parser.py` | `" - "`, `" by "`, hyphenated titles, `#` comments, blank lines, missing files | Pure unit tests + `tmp_path` |
| `test_exporters.py` | JSON schema validity, Markdown formatting, TXT headers, UTF-8 unicode, filename sanitization | `tmp_path` file assertions |
| `test_client.py` | 4-stage fallback order, Stage 4 URL scrape, batch exception isolation | `unittest.mock` mocking `lyricsgenius.Genius` |
| `test_cli.py` | Flag parsing, exit codes, token precedence, `--skip-existing` | `pytest` `monkeypatch` + `capsys` |

---

## 8. Web Edition System Design (Netlify)

### 8.1 Serverless API Contract (`netlify/functions/`)

All Web API endpoints are stateless JSON endpoints routed via `netlify.toml` (`/api/*` → `/.netlify/functions/:splat`).

#### `POST /api/scrape`

Scrapes a song either by **Title/Artist search** or by **Direct Genius URL**.

- **Headers**:
  - `Content-Type: application/json`
  - `X-Genius-Token: <user_genius_access_token>` *(required for search mode; optional for direct URL mode if metadata is parsed from page, though recommended for full album/release metadata)*
- **Request Body**:
  ```json
  {
    "mode": "search",
    "title": "Afterlife",
    "artist": "Avenged Sevenfold",
    "clean": true
  }
  ```
  *or Direct URL mode:*
  ```json
  {
    "mode": "url",
    "url": "https://genius.com/Avenged-sevenfold-afterlife-lyrics",
    "clean": true
  }
  ```
- **Success Response (`200 OK`)** — matches canonical `SongData` schema:
  ```json
  {
    "ok": true,
    "data": {
      "id": 68657,
      "title": "Afterlife",
      "artist": "Avenged Sevenfold",
      "album": "Avenged Sevenfold",
      "release_date": "October 30, 2007",
      "url": "https://genius.com/Avenged-sevenfold-afterlife-lyrics",
      "featured_artists": [],
      "lyrics": "[Verse 1: M. Shadows]\n..."
    }
  }
  ```
- **Error Responses**:
  | Status | Code | Meaning |
  |--------|------|---------|
  | `400` | `INVALID_INPUT` | Missing query/URL or non-`genius.com` URL provided. |
  | `401` | `INVALID_TOKEN` | Missing or rejected Genius API token. |
  | `403` | `UPSTREAM_BLOCKED` | Genius/Cloudflare blocked the serverless IP fetch; UI displays clear guidance. |
  | `404` | `SONG_NOT_FOUND` | No matching song or lyrics container found. |
  | `429` | `RATE_LIMITED` | Genius API rate limit exceeded; prompt user to retry shortly. |
  | `502` | `UPSTREAM_ERROR` | Network failure or unexpected HTML structure from Genius. |

#### `POST /api/validate-token`

Performs a lightweight request (`GET https://api.genius.com/search?q=test` with `Authorization: Bearer <token>`) and returns `{ "valid": true | false }` without storing or logging the token.

### 8.2 Web Scraping Sequence (Search vs. Direct URL)

```mermaid
sequenceDiagram
    actor User
    participant Web as React SPA (Browser)
    participant Fn as Netlify Function (/api/scrape)
    participant GeniusAPI as api.genius.com
    participant GeniusWeb as genius.com (HTML)

    User->>Web: Enters Genius Token + (Title/Artist OR Genius URL)
    Web->>Fn: POST /api/scrape (X-Genius-Token header)

    alt mode == "search"
        Fn->>GeniusAPI: GET /search (multi-stage query fallback)
        GeniusAPI-->>Fn: Top matching song hit (id, url, artist, title)
        Fn->>GeniusAPI: GET /songs/:id (album, release_date, featured_artists)
        GeniusAPI-->>Fn: Full song metadata
        Fn->>GeniusWeb: GET song.url (with browser-like headers)
    else mode == "url"
        Fn->>Fn: Validate hostname is genius.com
        Fn->>GeniusWeb: GET url directly
    end

    GeniusWeb-->>Fn: Song Page HTML
    Fn->>Fn: Parse [data-lyrics-container="true"] via cheerio + cleanLyrics()
    Fn-->>Web: 200 OK { ok: true, data: SongData }
    Web->>Web: Render Live Preview + Selected PDF Template
    User->>Web: Click "Download PDF"
    Web-->>User: <Artist>_<Title>.pdf (generated client-side)
```

### 8.3 BYOK Token Security Model

- **Client-Side Storage**: Token is kept in React state by default; users may opt into **"Remember in this browser"** (`localStorage` key `genius_scraper_token`) and clear it anytime with one click.
- **Transport**: Sent only over HTTPS in the `X-Genius-Token` request header (never in URL query parameters so it never leaks into access logs or browser history).
- **Serverless Hygiene**: Netlify Functions never log `request.headers["x-genius-token"]`, never echo the token in error responses, and persist zero state.

### 8.4 Client-Side PDF Export & 3 Templates Specification

PDF documents are rendered in the browser via `@react-pdf/renderer` (producing crisp, selectable vector text with automatic multi-page pagination and sanitized `<Artist>_<Title>.pdf` filenames).

| Template ID | Name | Visual Style & Target Use Case | Key Layout Elements |
|-------------|------|--------------------------------|---------------------|
| `minimalist` | **Minimalist Editorial** | Clean white sheet for effortless reading & low-ink home printing. | Serif/sans-serif hierarchy, clean title header, subtle metadata row (`Artist`, `Album`, `Release Date`), thin divider, single-column lyrics, subtle page numbers. |
| `vinyl` | **Vinyl Liner Notes** | Classic album lyric booklet / poster feel for collectors & sharing. | Bold typographic header band (accent bar / dark header card), warm or high-contrast styling, featured artists & album credits block, optional compact 2-column lyric flow, Genius source link footer. |
| `songbook` | **Studio Songbook** | Practical performance & practice sheet for vocalists and musicians. | Highlighted pill badges for `[Verse]`, `[Chorus]`, `[Bridge]` section markers, generous line spacing (`1.6+`) and a wide right-hand margin column for handwritten chords or cues. |

### 8.5 UI Design System, Motion & Reversible Preview Architecture

Full visual tokens, component wireframes, and motion timings are defined in [WEB_DESIGN_SPEC.md](WEB_DESIGN_SPEC.md). Key system contracts:

- **Visual Theme (Warm Analog Editorial)**: Warm oat canvas (`#FCF8F0`), deep espresso ink (`#3E2002`), white card surfaces (`#FFFFFF`), tactile coral (`#FF9D69`) for expanded drawers/active states, and acid lime (`#C8FDAB`) for verified/section pills.
- **Motion Language**: Lightweight CSS transitions (`120ms–250ms`) inspired by The Equator Company—smooth accordion token drawer (`white ↔ coral` with peeking bottom-right tab), directional `scaleX` link wipes, and subtle staggered stanza reveals on scrape success—with full `@media (prefers-reduced-motion: reduce)` fallback and zero blocking splash screens.
- **Preventive Preview Decoupling (`previewConfig.ts`)**: `PreviewStage.tsx` consumes a shared `{ song: SongData, template: TemplateId }` contract and switches between `web/src/previews/` (fast HTML mirror) and `web/src/pdf/` (`@react-pdf/renderer` `<PDFViewer>`) via `PREVIEW_CONFIG` (`defaultMode`, `enableLiveHtmlPreview`, `enableMotionEffects`). Reverting to pure `<PDFViewer>` or toggling animations off requires a 1-line config change without modifying scraping or PDF export code.
