"""Query parsing and batch input file loading."""

from __future__ import annotations

import logging
import re
from pathlib import Path

logger = logging.getLogger(__name__)


def parse_song_query(query: str, default_artist: str = "") -> tuple[str, str]:
    """
    Parse a song query string into (title, artist).

    Supports:
    - "Title - Artist"
    - "Title by Artist"
    - "Title" (uses default_artist if provided)
    """
    query = query.strip()
    if " - " in query:
        parts = query.split(" - ", 1)
        return parts[0].strip(), parts[1].strip()
    if " by " in query.lower():
        parts = re.split(r"\s+by\s+", query, maxsplit=1, flags=re.IGNORECASE)
        return parts[0].strip(), parts[1].strip()
    return query, default_artist.strip()


def load_songs_from_file(filepath: Path) -> list[str]:
    """Load song entries from a UTF-8 text file, ignoring empty lines and '#' comments."""
    if not filepath.exists():
        logger.warning("[!] File not found: %s", filepath)
        return []

    with open(filepath, "r", encoding="utf-8") as f:
        return [
            line.strip()
            for line in f
            if line.strip() and not line.strip().startswith("#")
        ]
