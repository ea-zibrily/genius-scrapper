"""Unit tests for genius_scraper.parser."""

from __future__ import annotations

import tempfile
import unittest
from pathlib import Path

from genius_scraper.parser import load_songs_from_file, parse_song_query


class TestParser(unittest.TestCase):
    def test_parse_dash_separator(self) -> None:
        self.assertEqual(
            parse_song_query("Afterlife - Avenged Sevenfold"),
            ("Afterlife", "Avenged Sevenfold"),
        )

    def test_parse_by_separator_case_insensitive(self) -> None:
        self.assertEqual(
            parse_song_query("Imagine BY John Lennon"),
            ("Imagine", "John Lennon"),
        )

    def test_parse_hyphenated_title_does_not_split(self) -> None:
        self.assertEqual(
            parse_song_query("Anti-Hero", default_artist="Taylor Swift"),
            ("Anti-Hero", "Taylor Swift"),
        )

    def test_parse_title_only_without_default_artist(self) -> None:
        self.assertEqual(parse_song_query("  Yellow  "), ("Yellow", ""))

    def test_load_songs_from_file_skips_blanks_and_comments(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            p = Path(tmp) / "songs.txt"
            p.write_text(
                "# Comment line\n\nAfterlife - Avenged Sevenfold\n  # Indented comment\nYellow\n",
                encoding="utf-8",
            )
            self.assertEqual(
                load_songs_from_file(p),
                ["Afterlife - Avenged Sevenfold", "Yellow"],
            )

    def test_load_songs_from_missing_file_returns_empty(self) -> None:
        self.assertEqual(load_songs_from_file(Path("non_existent_songs_file_xyz.txt")), [])


if __name__ == "__main__":
    unittest.main()
