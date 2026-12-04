"""Unit tests for genius_scraper.exporters and genius_scraper.utils."""

from __future__ import annotations

import json
import tempfile
import unittest
from pathlib import Path

from genius_scraper.exporters import export_song, normalize_formats, song_files_exist
from genius_scraper.models import SongData
from genius_scraper.utils import sanitize_filename


class TestExportersAndUtils(unittest.TestCase):
    def setUp(self) -> None:
        self.sample_song = SongData(
            id=68657,
            title="M.I.A.",
            artist="Avenged Sevenfold",
            album="City of Evil",
            release_date="June 6, 2005",
            url="https://genius.com/Avenged-sevenfold-mia-lyrics",
            featured_artists=["Guest Vocalist"],
            lyrics="[Verse 1]\nStaring at the carnage",
        )

    def test_sanitize_filename_edge_cases(self) -> None:
        self.assertEqual(sanitize_filename("M.I.A."), "M.I.A")
        self.assertEqual(sanitize_filename("A / B : C? *"), "A_B_C")
        self.assertEqual(sanitize_filename("   ...   "), "untitled")
        self.assertEqual(len(sanitize_filename("a" * 300, max_length=50)), 50)

    def test_normalize_formats(self) -> None:
        self.assertEqual(normalize_formats("all"), ["json", "md", "txt"])
        self.assertEqual(normalize_formats(""), ["json", "md", "txt"])
        self.assertEqual(normalize_formats("md, json"), ["md", "json"])
        self.assertEqual(normalize_formats("1 3"), ["json", "txt"])
        self.assertEqual(normalize_formats("markdown"), ["md"])

    def test_export_all_formats_and_song_files_exist(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            out_dir = Path(tmp)
            self.assertFalse(song_files_exist("Avenged Sevenfold", "M.I.A.", out_dir, "all"))

            files = export_song(self.sample_song, out_dir, "all")
            self.assertEqual(len(files), 3)
            self.assertTrue(song_files_exist("Avenged Sevenfold", "M.I.A.", out_dir, "all"))

            json_path = out_dir / "Avenged_Sevenfold_M.I.A.json"
            md_path = out_dir / "Avenged_Sevenfold_M.I.A.md"
            txt_path = out_dir / "Avenged_Sevenfold_M.I.A.txt"
            self.assertTrue(json_path.exists())
            self.assertTrue(md_path.exists())
            self.assertTrue(txt_path.exists())

            payload = json.loads(json_path.read_text(encoding="utf-8"))
            self.assertEqual(payload["release_date"], "June 6, 2005")
            self.assertEqual(payload["featured_artists"], ["Guest Vocalist"])

            md_text = md_path.read_text(encoding="utf-8")
            self.assertIn("# M.I.A.", md_text)
            self.assertIn("**Featured Artists:** Guest Vocalist", md_text)

            txt_text = txt_path.read_text(encoding="utf-8")
            self.assertIn("Title:        M.I.A.", txt_text)
            self.assertIn("Staring at the carnage", txt_text)


if __name__ == "__main__":
    unittest.main()
