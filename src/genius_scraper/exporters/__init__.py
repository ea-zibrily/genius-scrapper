"""Exporter registry, format normalization, and multi-format export helper."""

from __future__ import annotations

from pathlib import Path

from genius_scraper.exporters.base import BaseExporter
from genius_scraper.exporters.json_exporter import JsonExporter
from genius_scraper.exporters.markdown_exporter import MarkdownExporter
from genius_scraper.exporters.text_exporter import TextExporter
from genius_scraper.models import SongData
from genius_scraper.utils import sanitize_filename

EXPORTERS: dict[str, BaseExporter] = {
    "json": JsonExporter(),
    "md": MarkdownExporter(),
    "txt": TextExporter(),
}

FORMAT_ALIASES: dict[str, str] = {
    "json": "json",
    "1": "json",
    "md": "md",
    "markdown": "md",
    "2": "md",
    "txt": "txt",
    "text": "txt",
    "3": "txt",
}

DEFAULT_FORMATS: list[str] = ["json", "md", "txt"]


def normalize_formats(fmt_input: str | list[str]) -> list[str]:
    """
    Normalize format inputs into an ordered, deduplicated list of valid formats.

    Handles 'all', '*', '', '4', single formats, or combinations like 'json, md' or '1 2'.
    """
    if isinstance(fmt_input, list):
        fmt_input = " ".join(fmt_input)

    if not fmt_input or fmt_input.strip().lower() in {"all", "*", "4"}:
        return list(DEFAULT_FORMATS)

    tokens = fmt_input.lower().replace(",", " ").split()
    matched: list[str] = []

    for token in tokens:
        canonical = FORMAT_ALIASES.get(token)
        if canonical and canonical not in matched:
            matched.append(canonical)

    return matched if matched else list(DEFAULT_FORMATS)


def expected_output_paths(
    artist: str,
    title: str,
    output_dir: Path,
    formats: str | list[str],
) -> list[Path]:
    """Return the expected output file paths for a given artist, title, and formats."""
    base_name = f"{sanitize_filename(artist)}_{sanitize_filename(title)}"
    paths: list[Path] = []
    for fmt in normalize_formats(formats):
        exporter = EXPORTERS.get(fmt)
        if exporter is not None:
            paths.append(output_dir / f"{base_name}.{exporter.extension}")
    return paths


def song_files_exist(
    artist: str,
    title: str,
    output_dir: Path,
    formats: str | list[str],
) -> bool:
    """Return True if all expected output files for (artist, title) already exist on disk."""
    if not artist or not title:
        return False
    paths = expected_output_paths(artist, title, output_dir, formats)
    return bool(paths) and all(p.exists() for p in paths)


def export_song(
    song: SongData,
    output_dir: Path,
    formats: str | list[str],
) -> list[Path]:
    """Export a SongData object to all requested formats in output_dir."""
    output_dir.mkdir(parents=True, exist_ok=True)
    base_name = f"{sanitize_filename(song.artist)}_{sanitize_filename(song.title)}"
    saved_files: list[Path] = []

    for fmt in normalize_formats(formats):
        exporter = EXPORTERS.get(fmt)
        if exporter is None:
            continue
        target_path = output_dir / f"{base_name}.{exporter.extension}"
        exporter.export(song, target_path)
        saved_files.append(target_path)

    return saved_files


__all__ = [
    "BaseExporter",
    "EXPORTERS",
    "JsonExporter",
    "MarkdownExporter",
    "TextExporter",
    "expected_output_paths",
    "export_song",
    "normalize_formats",
    "song_files_exist",
]
