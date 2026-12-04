"""Unit tests for genius_scraper.client (offline with mocked Genius client)."""

from __future__ import annotations

import tempfile
import unittest
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import patch

from genius_scraper.client import GeniusClientAdapter, extract_song_data


class _MockGenius:
    def __init__(self) -> None:
        self.calls: list[tuple[str, str]] = []

    def search_song(self, title: str, artist: str = "") -> SimpleNamespace | None:
        self.calls.append((title, artist))
        if title == "CrashSong":
            raise RuntimeError("Simulated timeout")
        if title == "FallbackSong" and artist:
            return None  # force Stage 2 fallback
        if "FallbackSong" in title:
            return SimpleNamespace(
                id=101,
                title="FallbackSong",
                artist="TestArtist",
                album={"name": "Test Album", "release_date_for_display": "January 1, 2020"},
                year="2020",
                url="https://genius.com/test-fallback-lyrics",
                featured_artists=[{"name": "Feat Artist"}],
                lyrics="",
            )
        return None

    def lyrics(self, song_url: str) -> str:
        return "10 ContributorsFallbackSong Lyrics\n[Verse 1]\nDirect URL lyrics5Embed"

    def search_artist(self, artist_name: str, max_songs: int = 5, sort: str = "popularity"):
        return SimpleNamespace(
            name=artist_name,
            songs=[
                SimpleNamespace(
                    id=1,
                    title="Top Track",
                    artist=artist_name,
                    album="Greatest Hits",
                    year="2021",
                    url="https://genius.com/top-track",
                    featured_artists=[],
                    lyrics="[Chorus]\nLa la la",
                )
            ],
        )


class TestGeniusClientAdapter(unittest.TestCase):
    def test_extract_song_data_handles_dict_and_str_album(self) -> None:
        raw = SimpleNamespace(
            id=5,
            title="Song",
            artist="Artist",
            album={"name": "My Album", "release_date_for_display": "May 2, 2022"},
            year="2022",
            url="https://genius.com/x",
            featured_artists=[{"name": "A"}, {"invalid": "B"}],
            lyrics="1 ContributorsSong Lyrics\nLine one1Embed",
        )
        data = extract_song_data(raw, clean=True)
        self.assertEqual(data.album, "My Album")
        self.assertEqual(data.release_date, "May 2, 2022")
        self.assertEqual(data.featured_artists, ["A"])
        self.assertEqual(data.lyrics, "Line one")

    def test_four_stage_fallback_and_batch_isolation(self) -> None:
        mock = _MockGenius()
        adapter = GeniusClientAdapter(client=mock)

        with patch("genius_scraper.client.time.sleep") as mock_sleep:
            summary = adapter.scrape_song_list(
                ["CrashSong - Artist", "FallbackSong - TestArtist", "MissingSong"],
                delay=0.25,
            )

        self.assertEqual(summary.total, 3)
        self.assertEqual(summary.succeeded, 1)
        self.assertEqual(summary.not_found, 2)
        self.assertEqual(summary.failed, 0)
        self.assertEqual(summary.songs[0].lyrics, "[Verse 1]\nDirect URL lyrics")
        self.assertEqual(mock_sleep.call_count, 2)

    def test_skip_existing_in_batch_mode(self) -> None:
        mock = _MockGenius()
        adapter = GeniusClientAdapter(client=mock)

        with tempfile.TemporaryDirectory() as tmp:
            out_dir = Path(tmp)
            (out_dir / "TestArtist_FallbackSong.md").write_text("# cached", encoding="utf-8")

            summary = adapter.scrape_song_list(
                ["FallbackSong - TestArtist"],
                skip_existing=True,
                output_dir=out_dir,
                formats=["md"],
            )

        self.assertEqual(summary.skipped, 1)
        self.assertEqual(summary.succeeded, 0)
        self.assertEqual(mock.calls, [])

    def test_scrape_artist_songs(self) -> None:
        adapter = GeniusClientAdapter(client=_MockGenius())
        songs = adapter.scrape_artist_songs("Coldplay", max_songs=1, sort="title")
        self.assertEqual(len(songs), 1)
        self.assertEqual(songs[0].title, "Top Track")


if __name__ == "__main__":
    unittest.main()
