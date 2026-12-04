#!/usr/bin/env python3
"""
Backward-compatible CLI shim for Genius Lyrics Scraper.

Delegates execution to the modular `genius_scraper` package under `src/`.
"""

from __future__ import annotations

import sys
from pathlib import Path

# Ensure `src/` is importable even without `pip install -e .`
_SRC_DIR = Path(__file__).resolve().parent / "src"
if _SRC_DIR.exists() and str(_SRC_DIR) not in sys.path:
    sys.path.insert(0, str(_SRC_DIR))

from genius_scraper.cleaner import clean_lyrics  # noqa: E402, F401
from genius_scraper.cli import main  # noqa: E402
from genius_scraper.exporters import export_song, normalize_formats  # noqa: E402, F401
from genius_scraper.parser import load_songs_from_file, parse_song_query  # noqa: E402, F401
from genius_scraper.utils import sanitize_filename  # noqa: E402, F401

if __name__ == "__main__":
    sys.exit(main())
