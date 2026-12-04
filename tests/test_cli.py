"""Unit tests for genius_scraper.cli."""

from __future__ import annotations

import tempfile
import unittest
from pathlib import Path
from unittest.mock import MagicMock, patch

from genius_scraper.cli import build_parser, main
from genius_scraper.models import BatchSummary, ScrapeResult, SongData


class TestCli(unittest.TestCase):
    def test_parser_accepts_phase3_flags(self) -> None:
        parser = build_parser()
        args = parser.parse_args(
            [
                "-i",
                "songs.example.txt",
                "--skip-existing",
                "--delay",
                "1.5",
                "--sort",
                "title",
                "--failed-log",
                "failed.txt",
                "-f",
                "md",
                "-q",
            ]
        )
        self.assertEqual(args.song_file, "songs.example.txt")
        self.assertTrue(args.skip_existing)
        self.assertEqual(args.delay, 1.5)
        self.assertEqual(args.sort, "title")
        self.assertEqual(args.failed_log, "failed.txt")
        self.assertTrue(args.quiet)

    def test_batch_writes_failed_log_and_returns_zero_when_partial_success(self) -> None:
        sample_song = SongData(
            id=1,
            title="Afterlife",
            artist="Avenged Sevenfold",
            album="Avenged Sevenfold",
            release_date="2007",
            url="https://genius.com/afterlife",
            lyrics="[Verse 1]\nHello",
        )
        fake_summary = BatchSummary(
            total=2,
            succeeded=1,
            skipped=0,
            not_found=1,
            failed=0,
            results=[
                ScrapeResult(query="Afterlife - Avenged Sevenfold", status="success", song=sample_song),
                ScrapeResult(query="Unknown Song", status="not_found"),
            ],
        )

        mock_adapter = MagicMock()
        mock_adapter.scrape_song_list.return_value = fake_summary

        with tempfile.TemporaryDirectory() as tmp:
            out_dir = Path(tmp) / "out"
            failed_log = Path(tmp) / "failed.txt"

            with patch("genius_scraper.cli._init_scraper", return_value=mock_adapter):
                code = main(
                    [
                        "--songs",
                        "Afterlife - Avenged Sevenfold",
                        "Unknown Song",
                        "-f",
                        "md",
                        "-o",
                        str(out_dir),
                        "--failed-log",
                        str(failed_log),
                    ]
                )

            self.assertEqual(code, 0)
            self.assertTrue((out_dir / "Avenged_Sevenfold_Afterlife.md").exists())
            self.assertEqual(failed_log.read_text(encoding="utf-8").strip(), "Unknown Song")


if __name__ == "__main__":
    unittest.main()
