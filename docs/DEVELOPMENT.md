# Development & Testing Guide

Guide for setting up a local development environment, understanding code conventions, and extending **Genius Lyrics Scraper**.

---

## 1. Prerequisites

- **Python 3.10+** (CLI — uses modern union type syntax `str | None` and `list[str]`).
- **Node.js 20+ & npm** (Web Edition — Vite + React + TypeScript frontend & Netlify Functions).
- **Netlify CLI** (`npm i -g netlify-cli` or `npx netlify-cli`) for running the web app + serverless functions locally via `netlify dev`.
- A free **Genius Client Access Token** from [genius.com/api-clients](https://genius.com/api-clients) (only needed for live integration runs; unit tests run offline).

---

## 2. Local Setup

```bash
# 1. Create and activate a virtual environment
python -m venv .venv

# Windows (PowerShell)
.\.venv\Scripts\Activate.ps1

# macOS / Linux
source .venv/bin/activate

# 2. Install runtime dependencies
pip install -r requirements.txt

# 3. Configure your Genius token
# Create a .env file in the project root:
# GENIUS_ACCESS_TOKEN=your_actual_token_here
```

---

## 3. Running Locally

```bash
# Interactive menu
python scraper.py

# Single song quick smoke test
python scraper.py --song "Afterlife" --artist "Avenged Sevenfold" --format md

# Batch run from sample file
python scraper.py --song-file songs.avenged.txt --format md
```

---

## 4. Coding Conventions

- **Type Hints**: Annotate all public functions and return types using Python 3.10+ built-in generics (`list[str]`, `dict[str, Any]`, `str | None`).
- **Path Handling**: Always use `pathlib.Path` instead of string path concatenation.
- **Encoding**: Always pass `encoding="utf-8"` explicitly when reading or writing files (critical on Windows where default encoding may be `cp1252`).
- **Secrets Hygiene**: Never hardcode or log `GENIUS_ACCESS_TOKEN`. Verify `.env` is listed in `.gitignore`.
- **Pure Domain Functions**: Keep text cleaning, query parsing, format normalization, and filename sanitization pure (no network calls, no `print()`/`input()`).

---

## 5. Extending the Project

### Adding a New Export Format (e.g., `csv` or `html`)

1. **v1.0 (`scraper.py`)**:
   - Add `save_as_<format>(data: dict, filepath: Path) -> None`.
   - Register the format alias in `normalize_formats()`.
   - Wire it into `export_song()`.
2. **v2.0 (`src/genius_scraper/exporters/`)**:
   - Implement a new class adhering to `BaseExporter` (`extension` + `export(song: SongData, path: Path)`).
   - Register it in `EXPORTERS` inside `exporters/__init__.py`.
   - Add unit tests in `tests/test_exporters.py`.

### Adding a New Lyric Cleaning Rule

1. Capture a real raw lyrics snippet demonstrating the Genius artifact and save it under `tests/fixtures/`.
2. Add a targeted regex step in `clean_lyrics()` with a clear inline comment explaining the artifact.
3. Verify the safety fallback still prevents empty output on edge cases.

---

## 6. Web Edition Local Workflow (Planned — `development` branch)

Once `web/` and `netlify/functions/` are scaffolded in Phase 4:

```bash
# Install frontend & function dependencies
cd web && npm install

# Run full-stack locally (Vite frontend + Netlify Functions at /api/*)
netlify dev

# Type-check & production build
npm run build
```

---

## 7. Planned Verification Commands (v2.0)

Once `pyproject.toml` and `tests/` are added in Phases 2–3:

```bash
# Run offline unit tests
pytest

# Run linter & formatter checks
ruff check .
ruff format --check .
```
