"""Plain text exporter."""

from __future__ import annotations

from pathlib import Path

from genius_scraper.models import SongData


class TextExporter:
    """Exports SongData as clean plain text with a metadata header."""

    extension = "txt"

    def export(self, song: SongData, filepath: Path) -> None:
        content = [
            f"Title:        {song.title}",
            f"Artist:       {song.artist}",
        ]
        if song.album:
            content.append(f"Album:        {song.album}")
        if song.release_date:
            content.append(f"Release Date: {song.release_date}")
        if song.url:
            content.append(f"URL:          {song.url}")
        content.append("-" * 40)
        content.append("")
        content.append(song.lyrics)

        with open(filepath, "w", encoding="utf-8") as f:
            f.write("\n".join(content))
