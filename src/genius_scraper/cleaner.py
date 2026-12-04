"""Lyrics cleaning pipeline for stripping Genius.com scraping artifacts."""

from __future__ import annotations

import re


def clean_lyrics(raw_lyrics: str, song_title: str = "") -> str:
    """
    Clean artifacts commonly introduced by Genius scraping:
    - Leading '[N] Contributors' and '[Title] Lyrics' headers
    - Trailing 'Embed' or '[N]Embed' markers
    - Inline 'You might also like' recommendation blocks
    - Inline 'See <Artist> Live / Get tickets as low as ...' promo banners
    - Line ending normalization (CRLF -> LF)
    """
    if not raw_lyrics:
        return ""

    text = raw_lyrics.replace("\r\n", "\n").replace("\r", "\n").strip()

    # Strip contributor and header lines (e.g. '17 Contributors', 'Translations... Lyrics')
    text = re.sub(r"^\d+\s*Contributors?.*?[Ll]yrics\n?", "", text, flags=re.DOTALL)

    # In case title was at start before lyrics
    if song_title:
        escaped_title = re.escape(song_title)
        text = re.sub(rf"^{escaped_title}\s*[Ll]yrics\n?", "", text, flags=re.IGNORECASE)

    # Strip trailing embed numbers (e.g. '123Embed', 'Embed')
    text = re.sub(r"\d*Embed$", "", text)

    # Strip "You might also like" snippets
    text = re.sub(r"You might also like", "", text)

    # Strip "See <Artist> Live\nGet tickets as low as $..." promo snippets
    text = re.sub(r"See .+? Live\nGet tickets as low as \$\d+\n?", "", text)

    # Collapse excessive blank lines
    text = re.sub(r"\n{3,}", "\n\n", text)

    cleaned = text.strip()
    return cleaned if cleaned else raw_lyrics.strip()
