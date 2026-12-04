"""Base protocol for Genius Lyrics Scraper exporters."""

from __future__ import annotations

from pathlib import Path
from typing import Protocol

from genius_scraper.models import SongData


class BaseExporter(Protocol):
    """Protocol that all song exporters must implement."""

    extension: str

    def export(self, song: SongData, filepath: Path) -> None:
        """Write song data to the target filepath."""
        ...
