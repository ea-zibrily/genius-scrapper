"""Unit tests for genius_scraper.cleaner."""

from __future__ import annotations

import unittest

from genius_scraper.cleaner import clean_lyrics


class TestCleanLyrics(unittest.TestCase):
    def test_empty_input(self) -> None:
        self.assertEqual(clean_lyrics(""), "")

    def test_strips_contributors_header_and_embed_footer(self) -> None:
        raw = "17 ContributorsAfterlife Lyrics\n[Verse 1]\nLike walkin' into a dream123Embed"
        cleaned = clean_lyrics(raw, "Afterlife")
        self.assertEqual(cleaned, "[Verse 1]\nLike walkin' into a dream")

    def test_strips_title_prefix_without_contributors(self) -> None:
        raw = "Afterlife Lyrics\n[Chorus]\nI don't belong hereEmbed"
        cleaned = clean_lyrics(raw, "Afterlife")
        self.assertEqual(cleaned, "[Chorus]\nI don't belong here")

    def test_strips_you_might_also_like_and_live_promo(self) -> None:
        raw = (
            "[Verse 1]\r\n"
            "See Avenged Sevenfold Live\r\n"
            "Get tickets as low as $45\r\n"
            "Hello world\r\n"
            "You might also like\r\n"
            "\r\n\r\n"
            "[Chorus]\r\n"
            "Goodbye"
        )
        cleaned = clean_lyrics(raw, "Test")
        self.assertNotIn("Get tickets", cleaned)
        self.assertNotIn("You might also like", cleaned)
        self.assertNotIn("\r", cleaned)
        self.assertNotIn("\n\n\n", cleaned)
        self.assertIn("[Verse 1]", cleaned)
        self.assertIn("[Chorus]", cleaned)

    def test_safety_fallback_when_cleaning_empties_text(self) -> None:
        raw = "42Embed"
        self.assertEqual(clean_lyrics(raw), "42Embed")


if __name__ == "__main__":
    unittest.main()
