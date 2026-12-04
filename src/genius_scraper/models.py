"""Canonical data models for Genius Lyrics Scraper."""

from __future__ import annotations

from dataclasses import asdict, dataclass, field
from pathlib import Path
from typing import Literal


@dataclass(slots=True)
class SongData:
    """Normalized representation of a scraped Genius song."""

    id: int | None
    title: str
    artist: str
    album: str | None
    release_date: str | None
    url: str
    featured_artists: list[str] = field(default_factory=list)
    lyrics: str = ""

    def to_dict(self) -> dict:
        """Convert to a plain JSON-serializable dictionary."""
        return asdict(self)


@dataclass(slots=True)
class ScrapeResult:
    """Outcome of scraping a single query."""

    query: str
    status: Literal["success", "skipped", "not_found", "error"]
    song: SongData | None = None
    files: list[Path] = field(default_factory=list)
    error_message: str | None = None


@dataclass(slots=True)
class BatchSummary:
    """Aggregate summary of a batch scraping run."""

    total: int
    succeeded: int
    skipped: int
    not_found: int
    failed: int
    results: list[ScrapeResult] = field(default_factory=list)

    @property
    def songs(self) -> list[SongData]:
        """Return all successfully scraped SongData items."""
        return [r.song for r in self.results if r.status == "success" and r.song is not None]

    @property
    def failed_queries(self) -> list[str]:
        """Return queries that were not found or errored."""
        return [r.query for r in self.results if r.status in ("not_found", "error")]
