"""Formatted Markdown exporter."""

from __future__ import annotations

from pathlib import Path

from genius_scraper.models import SongData


class MarkdownExporter:
    """Exports SongData as a readable Markdown document."""

    extension = "md"

    def export(self, song: SongData, filepath: Path) -> None:
        album = song.album or "Single / Unknown"
        release_date = song.release_date or "N/A"
        url = song.url or ""

        lines = [
            f"# {song.title}",
            "",
            f"- **Artist:** {song.artist}",
            f"- **Album:** {album}",
            f"- **Release Date:** {release_date}",
        ]
        if song.featured_artists:
            lines.append(f"- **Featured Artists:** {', '.join(song.featured_artists)}")
        if url:
            lines.append(f"- **Genius Link:** [{song.title}]({url})")

        lines.extend([
            "",
            "---",
            "",
            "## Lyrics",
            "",
            song.lyrics,
            "",
        ])

        with open(filepath, "w", encoding="utf-8") as f:
            f.write("\n".join(lines))
