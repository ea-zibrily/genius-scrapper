"""Genius API client adapter and scraping orchestration."""

from __future__ import annotations

import logging
import time
from pathlib import Path
from typing import Any

import lyricsgenius

from genius_scraper.cleaner import clean_lyrics
from genius_scraper.exporters import song_files_exist
from genius_scraper.models import BatchSummary, ScrapeResult, SongData
from genius_scraper.parser import parse_song_query

logger = logging.getLogger(__name__)


def extract_song_data(song: Any, clean: bool = True) -> SongData:
    """Convert a lyricsgenius Song object into a normalized SongData dataclass."""
    raw_lyrics = getattr(song, "lyrics", "") or ""
    title = getattr(song, "title", "Unknown Title") or "Unknown Title"
    lyrics = clean_lyrics(raw_lyrics, title) if clean else raw_lyrics

    album_raw = getattr(song, "album", None)
    album_name: str | None = None
    release_date: str | None = getattr(song, "year", None)

    if isinstance(album_raw, dict):
        album_name = album_raw.get("name")
        release_date = album_raw.get("release_date_for_display") or release_date
    elif isinstance(album_raw, str):
        album_name = album_raw

    featured = [
        a["name"]
        for a in getattr(song, "featured_artists", []) or []
        if isinstance(a, dict) and "name" in a
    ]

    return SongData(
        id=getattr(song, "id", None),
        title=title,
        artist=getattr(song, "artist", "Unknown Artist") or "Unknown Artist",
        album=album_name,
        release_date=release_date,
        url=getattr(song, "url", "") or "",
        featured_artists=featured,
        lyrics=lyrics,
    )


class GeniusClientAdapter:
    """Wraps lyricsgenius.Genius with multi-stage fallback and resilient batch scraping."""

    def __init__(
        self,
        access_token: str | None = None,
        client: Any | None = None,
        retries: int = 3,
    ) -> None:
        if client is not None:
            self._client = client
        else:
            if not access_token:
                raise ValueError("A Genius access token is required to initialize GeniusClientAdapter.")
            self._client = lyricsgenius.Genius(
                access_token=access_token,
                remove_section_headers=False,
                skip_non_songs=True,
                retries=retries,
            )

    def scrape_single_song(
        self,
        title: str,
        artist: str = "",
        clean: bool = True,
    ) -> SongData | None:
        """Search and scrape a single song using a 4-stage fallback pipeline."""
        title, artist = parse_song_query(title, artist)
        artist_suffix = f" by '{artist}'" if artist else ""
        logger.info("\nSearching for '%s'%s...", title, artist_suffix)

        song = None

        # Stage 1: Standard search with title and artist
        if artist:
            try:
                song = self._client.search_song(title, artist)
            except Exception as e:
                logger.debug("  [Notice] Initial search error: %s", e)

        # Stage 2: Broader search without strict artist filter
        if not song:
            try:
                if artist:
                    logger.info("  [*] Retrying broader search: '%s %s'...", title, artist)
                    song = self._client.search_song(f"{title} {artist}")
                else:
                    song = self._client.search_song(title)
            except Exception as e:
                logger.debug("  [Notice] Broad search error: %s", e)

        # Stage 3: Fallback with title only
        if not song and artist:
            try:
                logger.info("  [*] Retrying with title only: '%s'...", title)
                song = self._client.search_song(title)
            except Exception as e:
                logger.debug("  [Notice] Title-only search error: %s", e)

        if not song:
            logger.warning("[!] Song not found on Genius: '%s'%s", title, artist_suffix)
            return None

        # Stage 4: Direct lyrics scrape if search returned metadata without lyrics
        if not getattr(song, "lyrics", None) and getattr(song, "url", None):
            logger.info("  [*] Fetching lyrics directly from song URL...")
            try:
                direct_lyrics = self._client.lyrics(song_url=song.url)
                if direct_lyrics:
                    song.lyrics = direct_lyrics
            except Exception as e:
                logger.debug("  [Notice] Direct lyrics fetch failed: %s", e)

        logger.info("[+] Found: '%s' by %s", song.title, song.artist)
        return extract_song_data(song, clean=clean)

    def scrape_song_list(
        self,
        queries: list[str],
        default_artist: str = "",
        clean: bool = True,
        delay: float = 0.0,
        skip_existing: bool = False,
        output_dir: Path | None = None,
        formats: str | list[str] = "all",
    ) -> BatchSummary:
        """Scrape multiple songs with unified fallback, optional skip-existing, delay, and error isolation."""
        results: list[ScrapeResult] = []
        total = len(queries)
        succeeded = 0
        skipped = 0
        not_found = 0
        failed = 0

        logger.info("\nProcessing %d song(s)...", total)

        for idx, item in enumerate(queries, start=1):
            title, artist = parse_song_query(item, default_artist)
            artist_suffix = f" by '{artist}'" if artist else ""

            if (
                skip_existing
                and output_dir is not None
                and song_files_exist(artist, title, output_dir, formats)
            ):
                skipped += 1
                logger.info("\n[%d/%d] Skipping existing: '%s'%s", idx, total, title, artist_suffix)
                results.append(ScrapeResult(query=item, status="skipped"))
                continue

            logger.info("\n[%d/%d] Processing '%s'%s...", idx, total, title, artist_suffix)
            try:
                song_data = self.scrape_single_song(title, artist, clean=clean)
                if song_data:
                    succeeded += 1
                    results.append(ScrapeResult(query=item, status="success", song=song_data))
                else:
                    not_found += 1
                    results.append(ScrapeResult(query=item, status="not_found"))
            except Exception as e:
                failed += 1
                logger.warning("  [!] Error scraping '%s': %s", item, e)
                results.append(ScrapeResult(query=item, status="error", error_message=str(e)))

            if delay > 0 and idx < total:
                time.sleep(delay)

        summary = BatchSummary(
            total=total,
            succeeded=succeeded,
            skipped=skipped,
            not_found=not_found,
            failed=failed,
            results=results,
        )

        logger.info(
            "\n[Summary] Retrieved %d/%d songs (skipped: %d, not found: %d, errors: %d).",
            succeeded,
            total,
            skipped,
            not_found,
            failed,
        )
        if summary.failed_queries:
            logger.warning(
                "[Summary] Failed or not found (%d): %s",
                len(summary.failed_queries),
                ", ".join(summary.failed_queries),
            )
        return summary

    def scrape_artist_songs(
        self,
        artist_name: str,
        max_songs: int = 5,
        clean: bool = True,
        sort: str = "popularity",
    ) -> list[SongData]:
        """Scrape top songs for a given artist."""
        logger.info("\nSearching for artist '%s' (up to %d songs)...", artist_name, max_songs)
        artist = self._client.search_artist(artist_name, max_songs=max_songs, sort=sort)

        if not artist or not getattr(artist, "songs", None):
            logger.warning("[!] No songs found for artist: '%s'", artist_name)
            return []

        logger.info("[+] Successfully fetched %d songs for %s", len(artist.songs), artist.name)
        return [extract_song_data(song, clean=clean) for song in artist.songs]
