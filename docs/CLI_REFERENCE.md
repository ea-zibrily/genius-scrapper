# CLI & Output Format Reference

Complete reference for running **Genius Lyrics Scraper** in both CLI and Interactive modes, along with exact input and output format specifications.

---

## 1. Command-Line Flags

```bash
python scraper.py [OPTIONS]
```

| Flag | Short | Type | Default | Description |
|------|-------|------|---------|-------------|
| `--song` | `-s` | `str` | `None` | Scrape a single song title (supports `"Title - Artist"` or `"Title by Artist"`). |
| `--songs` | — | `str+` | `None` | Space-separated list of song queries to scrape in batch. |
| `--song-file` | `-i` | `path` | `None` | Path to a `.txt` file with one song query per line. |
| `--artist` | `-a` | `str` | `None` | Artist name for single song, default artist for batch, or target artist for discography mode. |
| `--max-songs` | `-m` | `int` | `5` | Maximum number of top songs to fetch when scraping by `--artist`. |
| `--sort` | — | `choice` | `popularity` | Sort order for artist mode: `popularity` or `title`. |
| `--format` | `-f` | `str` | `all` | Output format(s): `json`, `md`, `txt`, `all`, or combinations like `"json,md"`. |
| `--output-dir` | `-o` | `path` | `output` | Directory where exported files are saved (created automatically if missing). |
| `--skip-existing` | — | `flag` | `False` | Skip songs whose target output files already exist on disk. |
| `--delay` | — | `float` | `0.0` | Delay in seconds between batch requests to respect rate limits. |
| `--failed-log` | — | `path` | `None` | Write failed or not-found batch queries (one per line) to a file for retries. |
| `--token` | — | `str` | `None` | Genius Client Access Token (overrides `GENIUS_ACCESS_TOKEN` env var / `.env`). |
| `--no-clean` | — | `flag` | `False` | Keep raw Genius lyrics text without stripping contributor headers or embed tags. |
| `--verbose` | `-v` | `flag` | `False` | Enable debug-level logging. |
| `--quiet` | `-q` | `flag` | `False` | Suppress non-warning output. |

---

## 2. Mode Resolution Rules

The CLI selects its execution mode in the following priority order:

1. **`--song` is set** → Single song mode (uses `--artist` if provided).
2. **`--songs` or `--song-file` is set** → Batch mode (combines both if both are passed; uses `--artist` as default artist).
3. **`--artist` is set (without `--song`/`--songs`/`--song-file`)** → Artist discography / top songs mode (sorted by popularity, up to `--max-songs`).
4. **None of the above flags are set** → Launches **Interactive Menu Mode**.

---

## 3. Input Formats

### 3.1 Query String Syntax

Every song query passed to `--song`, `--songs`, `--song-file`, or Interactive Mode supports:

| Format | Example | Parsed As |
|--------|---------|-----------|
| `Title - Artist` | `Afterlife - Avenged Sevenfold` | Title: `Afterlife`, Artist: `Avenged Sevenfold` |
| `Title by Artist` | `Bohemian Rhapsody by Queen` | Title: `Bohemian Rhapsody`, Artist: `Queen` |
| `Title` | `Yellow` (with `--artist "Coldplay"`) | Title: `Yellow`, Artist: `Coldplay` |

### 3.2 Batch Input File (`.txt`)

- UTF-8 plain text, one song per line.
- Blank lines are ignored.
- Lines starting with `#` are treated as comments and ignored.

Example ([songs.avenged.txt](file:///c:/Users/INV-IT-LAP-039/Documents/Personal/Code/genius-scrapper/songs.avenged.txt)):
```text
# Avenged Sevenfold favorites
Nightmare - Avenged Sevenfold
Afterlife - Avenged Sevenfold
Buried Alive - Avenged Sevenfold
```

### 3.3 Format Specifier Normalization

`--format` and interactive format prompts accept flexible aliases:

| Accepted Inputs | Resolved Formats |
|-----------------|------------------|
| `all`, `*`, `4`, *(empty)* | `json`, `md`, `txt` |
| `json`, `1` | `json` |
| `md`, `markdown`, `2` | `md` |
| `txt`, `text`, `3` | `txt` |
| `json, md` or `1 2` | `json`, `md` |

---

## 4. Output Naming & Schemas

Files are written to `<output-dir>/<Sanitized_Artist>_<Sanitized_Title>.<ext>` in UTF-8 encoding.

### 4.1 JSON Schema (`.json`)

```json
{
  "id": 68657,
  "title": "Afterlife",
  "artist": "Avenged Sevenfold",
  "album": "Avenged Sevenfold",
  "release_date": "October 30, 2007",
  "url": "https://genius.com/Avenged-sevenfold-afterlife-lyrics",
  "featured_artists": [],
  "lyrics": "[Verse 1: M. Shadows]\nLike walkin' into a dream..."
}
```

| Field | Type | Nullable | Description |
|-------|------|----------|-------------|
| `id` | `integer` | Yes | Genius internal song ID. |
| `title` | `string` | No | Song title (`"Unknown Title"` fallback). |
| `artist` | `string` | No | Primary artist name (`"Unknown Artist"` fallback). |
| `album` | `string` | Yes | Album title if associated with an album. |
| `release_date` | `string` | Yes | Display release date from album metadata or song year. |
| `url` | `string` | No | Canonical Genius song URL (`""` if unavailable). |
| `featured_artists` | `string[]` | No | List of featured artist names (empty array if none). |
| `lyrics` | `string` | No | Cleaned (or raw with `--no-clean`) lyrics text. |

### 4.2 Markdown Format (`.md`)

```markdown
# Afterlife

- **Artist:** Avenged Sevenfold
- **Album:** Avenged Sevenfold
- **Release Date:** October 30, 2007
- **Genius Link:** [Afterlife](https://genius.com/Avenged-sevenfold-afterlife-lyrics)

---

## Lyrics

[Verse 1: M. Shadows]
...
```

- `Featured Artists` bullet is included only when `featured_artists` is non-empty.
- Missing `album` renders as `Single / Unknown`; missing `release_date` renders as `N/A`.

### 4.3 Plain Text Format (`.txt`)

```text
Title:        Afterlife
Artist:       Avenged Sevenfold
Album:        Avenged Sevenfold
Release Date: October 30, 2007
URL:          https://genius.com/Avenged-sevenfold-afterlife-lyrics
----------------------------------------

[Verse 1: M. Shadows]
...
```

- Optional header lines (`Album`, `Release Date`, `URL`) are omitted if empty.
