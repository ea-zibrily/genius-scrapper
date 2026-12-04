"""Structured JSON exporter."""

from __future__ import annotations

import json
from pathlib import Path

from genius_scraper.models import SongData


class JsonExporter:
    """Exports SongData as formatted UTF-8 JSON."""

    extension = "json"

    def export(self, song: SongData, filepath: Path) -> None:
        with open(filepath, "w", encoding="utf-8") as f:
            json.dump(song.to_dict(), f, ensure_ascii=False, indent=2)
