"""Command-line interface entrypoint for Genius Lyrics Scraper."""

from __future__ import annotations

import argparse
import logging
import sys
from pathlib import Path

from genius_scraper.client import GeniusClientAdapter
from genius_scraper.config import resolve_token
from genius_scraper.exporters import export_song, normalize_formats, song_files_exist
from genius_scraper.interactive import prompt_for_token, run_interactive
from genius_scraper.parser import load_songs_from_file, parse_song_query
from genius_scraper.utils import setup_logging

logger = logging.getLogger(__name__)


def build_parser() -> argparse.ArgumentParser:
    """Create and configure the CLI argument parser."""
    parser = argparse.ArgumentParser(
        prog="genius-scraper",
        description="Scrape lyrics and metadata from Genius.com and save to JSON, Markdown, or TXT.",
    )
    parser.add_argument("-s", "--song", type=str, help="Single song title to search and scrape")
    parser.add_argument(
        "--songs",
        nargs="+",
        help="List of song titles to scrape (e.g. --songs 'Imagine - John Lennon' 'Hotel California')",
    )
    parser.add_argument(
        "-i",
        "--song-file",
        type=str,
        help="Path to text file containing song titles (one per line, e.g. songs.example.txt)",
    )
    parser.add_argument("-a", "--artist", type=str, help="Artist name (or default artist for song list)")
    parser.add_argument(
        "-m",
        "--max-songs",
        type=int,
        default=5,
        help="Maximum number of songs when scraping by artist (default: 5)",
    )
    parser.add_argument(
        "--sort",
        choices=["popularity", "title"],
        default="popularity",
        help="Sort order when scraping by artist: popularity or title (default: popularity)",
    )
    parser.add_argument(
        "-f",
        "--format",
        default="all",
        help="Output format: json, md, txt, all (default: all)",
    )
    parser.add_argument(
        "-o",
        "--output-dir",
        type=str,
        default="output",
        help="Output directory path (default: output)",
    )
    parser.add_argument(
        "--skip-existing",
        action="store_true",
        help="Skip songs whose target output files already exist on disk",
    )
    parser.add_argument(
        "--delay",
        type=float,
        default=0.0,
        help="Delay in seconds between batch requests to respect rate limits (default: 0)",
    )
    parser.add_argument(
        "--failed-log",
        type=str,
        help="Optional path to write failed/not-found batch queries for later retry",
    )
    parser.add_argument(
        "--token",
        type=str,
        help="Genius Client Access Token (or set GENIUS_ACCESS_TOKEN in .env)",
    )
    parser.add_argument(
        "--no-clean",
        action="store_true",
        help="Do not clean up Genius metadata artifacts from raw lyrics",
    )
    verbosity = parser.add_mutually_exclusive_group()
    verbosity.add_argument("-v", "--verbose", action="store_true", help="Enable debug logging")
    verbosity.add_argument("-q", "--quiet", action="store_true", help="Suppress non-warning output")
    return parser


def _init_scraper(cli_token: str | None) -> GeniusClientAdapter:
    """Resolve Genius token (prompting if interactive) and return an initialized adapter."""
    token = resolve_token(cli_token)
    if not token:
        if sys.stdin.isatty():
            token = prompt_for_token()
        else:
            logger.error(
                "[Error] GENIUS_ACCESS_TOKEN not set. Pass --token or set GENIUS_ACCESS_TOKEN in .env."
            )
            sys.exit(1)
    return GeniusClientAdapter(access_token=token)


def main(argv: list[str] | None = None) -> int:
    """Main CLI execution entrypoint."""
    parser = build_parser()
    args = parser.parse_args(argv)

    setup_logging(verbose=args.verbose, quiet=args.quiet)

    clean = not args.no_clean
    output_dir = Path(args.output_dir)
    formats = normalize_formats(args.format)

    has_flags = bool(args.song or args.songs or args.song_file or (args.artist and not args.song))

    scraper = _init_scraper(args.token)

    if not has_flags:
        run_interactive(scraper, output_dir, clean=clean)
        return 0

    if args.song:
        parsed_title, parsed_artist = parse_song_query(args.song, args.artist or "")
        if args.skip_existing and song_files_exist(parsed_artist, parsed_title, output_dir, formats):
            logger.info("[*] Skipping existing song: '%s' by '%s'", parsed_title, parsed_artist)
            return 0

        song_data = scraper.scrape_single_song(args.song, args.artist or "", clean=clean)
        if song_data:
            files = export_song(song_data, output_dir, formats)
            logger.info("\nExported files:")
            for f in files:
                logger.info("  - %s", f.resolve())
            return 0
        logger.warning("[!] Could not find or export song: %s", args.song)
        return 1

    if args.songs or args.song_file:
        queries: list[str] = []
        if args.songs:
            queries.extend(args.songs)
        if args.song_file:
            queries.extend(load_songs_from_file(Path(args.song_file)))

        summary = scraper.scrape_song_list(
            queries,
            default_artist=args.artist or "",
            clean=clean,
            delay=max(0.0, args.delay),
            skip_existing=args.skip_existing,
            output_dir=output_dir,
            formats=formats,
        )

        if args.failed_log and summary.failed_queries:
            failed_path = Path(args.failed_log)
            failed_path.parent.mkdir(parents=True, exist_ok=True)
            with open(failed_path, "w", encoding="utf-8") as f:
                f.write("\n".join(summary.failed_queries) + "\n")
            logger.info("[*] Wrote %d failed query(ies) to %s", len(summary.failed_queries), failed_path)

        if summary.songs:
            logger.info("\nExporting %d song(s)...", len(summary.songs))
            total_files = 0
            for song in summary.songs:
                files = export_song(song, output_dir, formats)
                total_files += len(files)
            logger.info("Done! %d files saved to %s/", total_files, output_dir.resolve())
            return 0
        return 0 if summary.skipped > 0 and not summary.failed_queries else 1

    if args.artist:
        songs = scraper.scrape_artist_songs(
            args.artist,
            max_songs=args.max_songs,
            clean=clean,
            sort=args.sort,
        )
        if songs:
            logger.info("\nExporting %d songs...", len(songs))
            for song in songs:
                if args.skip_existing and song_files_exist(song.artist, song.title, output_dir, formats):
                    logger.info("  [*] Skipping existing: '%s' by %s", song.title, song.artist)
                    continue
                export_song(song, output_dir, formats)
            logger.info("Done! Saved to %s/", output_dir.resolve())
            return 0
        return 1

    return 0
