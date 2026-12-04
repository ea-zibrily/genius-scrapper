#!/usr/bin/env python3
"""
Genius Lyrics Scraper
Scrapes song lyrics and metadata from Genius.com and exports to JSON, Markdown, or TXT.
"""

import os
import sys
import json
import re
import argparse
from pathlib import Path
from dotenv import load_dotenv
import lyricsgenius

# Load environment variables from .env file
load_dotenv()


def sanitize_filename(filename: str) -> str:
    """Remove invalid characters for file systems across Windows, Linux, and macOS."""
    clean = re.sub(r'[\\/*?:"<>|]', "", filename)
    clean = clean.strip().strip(".")
    clean = re.sub(r"\s+", "_", clean)
    clean = re.sub(r"_+", "_", clean).strip("_.")
    return clean or "untitled"


def clean_lyrics(raw_lyrics: str, song_title: str = "") -> str:
    """
    Cleans up artifacts commonly introduced by Genius scraping:
    - Leading '[N] Contributors' and '[Title] Lyrics' headers
    - Trailing 'Embed' or '[N]Embed' markers
    - Trailing 'You might also like' recommendation blocks
    """
    if not raw_lyrics:
        return ""

    text = raw_lyrics.strip()

    # Strip contributor and header lines (e.g. '17 Contributors', 'Translations... Lyrics')
    text = re.sub(r"^\d+\s*Contributors?.*?[Ll]yrics\n?", "", text, flags=re.DOTALL)

    # In case title was at start before lyrics
    if song_title:
        escaped_title = re.escape(song_title)
        text = re.sub(rf"^{escaped_title}\s*[Ll]yrics\n?", "", text, flags=re.IGNORECASE)

    # Strip trailing embed numbers (e.g. '123Embed', 'Embed')
    text = re.sub(r"\d*Embed$", "", text)

    # Strip "You might also like" snippets often found in Genius text
    text = re.sub(r"You might also like", "", text)

    cleaned = text.strip()
    return cleaned if cleaned else raw_lyrics.strip()


def normalize_formats(fmt_input: str | list) -> list[str]:
    """
    Normalizes format inputs into a list of valid formats ('json', 'md', 'txt').
    Handles:
    - 'all', '*', '', '4' -> ['json', 'md', 'txt']
    - 'md', 'markdown', '2' -> ['md']
    - 'txt', 'text', '3' -> ['txt']
    - 'json', '1' -> ['json']
    - Combinations like 'json, md' or '1 2'
    """
    if isinstance(fmt_input, list):
        fmt_input = " ".join(fmt_input)

    if not fmt_input or fmt_input.strip().lower() in ["all", "*", "4"]:
        return ["json", "md", "txt"]

    tokens = fmt_input.lower().replace(",", " ").split()
    matched = set()

    for token in tokens:
        if token in ["json", "1"]:
            matched.add("json")
        elif token in ["md", "markdown", "2"]:
            matched.add("md")
        elif token in ["txt", "text", "3"]:
            matched.add("txt")

    return list(matched) if matched else ["json", "md", "txt"]


def extract_song_data(song, clean: bool = True) -> dict:
    """Converts a lyricsgenius Song object to a structured dictionary."""
    lyrics = clean_lyrics(song.lyrics, song.title) if clean else song.lyrics

    # Extract clean album name and release date
    album_raw = getattr(song, "album", None)
    album_name = None
    release_date = getattr(song, "year", None)

    if isinstance(album_raw, dict):
        album_name = album_raw.get("name")
        release_date = album_raw.get("release_date_for_display") or release_date
    elif isinstance(album_raw, str):
        album_name = album_raw

    return {
        "id": getattr(song, "id", None),
        "title": getattr(song, "title", "Unknown Title"),
        "artist": getattr(song, "artist", "Unknown Artist"),
        "album": album_name,
        "release_date": release_date,
        "url": getattr(song, "url", ""),
        "featured_artists": [
            a.get("name")
            for a in getattr(song, "featured_artists", [])
            if isinstance(a, dict) and "name" in a
        ],
        "lyrics": lyrics,
    }


def save_as_json(data: dict, filepath: Path) -> None:
    """Saves song data as structured JSON."""
    with open(filepath, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)


def save_as_txt(data: dict, filepath: Path) -> None:
    """Saves song data as clean TXT with song metadata header."""
    content = [
        f"Title:        {data['title']}",
        f"Artist:       {data['artist']}",
    ]
    if data.get("album"):
        content.append(f"Album:        {data['album']}")
    if data.get("release_date"):
        content.append(f"Release Date: {data['release_date']}")
    if data.get("url"):
        content.append(f"URL:          {data['url']}")
    content.append("-" * 40)
    content.append("")
    content.append(data.get("lyrics", ""))

    with open(filepath, "w", encoding="utf-8") as f:
        f.write("\n".join(content))


def save_as_markdown(data: dict, filepath: Path) -> None:
    """Saves song data as formatted Markdown."""
    album = data.get("album") or "Single / Unknown"
    release_date = data.get("release_date") or "N/A"
    url = data.get("url") or ""

    lines = [
        f"# {data['title']}",
        "",
        f"- **Artist:** {data['artist']}",
        f"- **Album:** {album}",
        f"- **Release Date:** {release_date}",
    ]
    if data.get("featured_artists"):
        lines.append(f"- **Featured Artists:** {', '.join(data['featured_artists'])}")
    if url:
        lines.append(f"- **Genius Link:** [{data['title']}]({url})")

    lines.extend([
        "",
        "---",
        "",
        "## Lyrics",
        "",
        data.get("lyrics", ""),
        "",
    ])

    with open(filepath, "w", encoding="utf-8") as f:
        f.write("\n".join(lines))


def export_song(song_data: dict, output_dir: Path, formats: list[str]) -> list[Path]:
    """Exports song data to the requested formats."""
    output_dir.mkdir(parents=True, exist_ok=True)
    base_name = f"{sanitize_filename(song_data['artist'])}_{sanitize_filename(song_data['title'])}"
    saved_files = []

    normalized = normalize_formats(formats)

    if "json" in normalized:
        json_path = output_dir / f"{base_name}.json"
        save_as_json(song_data, json_path)
        saved_files.append(json_path)

    if "txt" in normalized:
        txt_path = output_dir / f"{base_name}.txt"
        save_as_txt(song_data, txt_path)
        saved_files.append(txt_path)

    if "md" in normalized:
        md_path = output_dir / f"{base_name}.md"
        save_as_markdown(song_data, md_path)
        saved_files.append(md_path)

    return saved_files


def parse_song_query(query: str, default_artist: str = "") -> tuple[str, str]:
    """
    Parses a string entry into (title, artist).
    Supports:
    - "Title - Artist"
    - "Title by Artist"
    - "Title" (uses default_artist if provided)
    """
    query = query.strip()
    if " - " in query:
        parts = query.split(" - ", 1)
        return parts[0].strip(), parts[1].strip()
    elif " by " in query.lower():
        # Case-insensitive split on ' by '
        parts = re.split(r"\s+by\s+", query, maxsplit=1, flags=re.IGNORECASE)
        return parts[0].strip(), parts[1].strip()
    return query, default_artist.strip()


def get_genius_client(token: str | None = None) -> lyricsgenius.Genius:
    """Initializes Genius API client with token verification."""
    token = token or os.getenv("GENIUS_ACCESS_TOKEN")

    if not token:
        print("\n" + "=" * 60)
        print("GENIUS ACCESS TOKEN NEEDED")
        print("=" * 60)
        print("To scrape lyrics using the official Genius API, you need a free")
        print("Client Access Token from Genius:")
        print("  1. Visit: https://genius.com/api-clients")
        print("  2. Create an API Client (App name & URL can be anything)")
        print("  3. Click 'Generate Access Token'")
        print("=" * 60)
        token = input("\nEnter your Genius Access Token: ").strip()

        if not token:
            print("[Error] No token provided. Exiting.")
            sys.exit(1)

        save_env = input("Do you want to save this token into a .env file? [y/N]: ").strip().lower()
        if save_env in ["y", "yes"]:
            env_path = Path(".env")
            with open(env_path, "w", encoding="utf-8") as f:
                f.write(f"GENIUS_ACCESS_TOKEN={token}\n")
            print("Token saved to .env")

    # Initialize Genius client
    genius = lyricsgenius.Genius(
        access_token=token,
        remove_section_headers=False,
        skip_non_songs=True,
        retries=3,
    )
    return genius


def scrape_single_song(genius: lyricsgenius.Genius, title: str, artist: str = "", clean: bool = True) -> dict | None:
    """Searches and scrapes a single song with multi-stage fallback."""
    title, artist = parse_song_query(title, artist)
    print(f"\nSearching for '{title}'" + (f" by '{artist}'" if artist else "") + "...")

    song = None

    # Step 1: Standard search with title and artist
    if artist:
        try:
            song = genius.search_song(title, artist)
        except Exception as e:
            print(f"  [Notice] Initial search error: {e}")

    # Step 2: Fallback without strict artist filter
    if not song:
        try:
            if artist:
                print(f"  [*] Retrying broader search: '{title} {artist}'...")
                song = genius.search_song(f"{title} {artist}")
            else:
                song = genius.search_song(title)
        except Exception:
            pass

    # Step 3: Fallback with title only
    if not song and artist:
        try:
            print(f"  [*] Retrying with title only: '{title}'...")
            song = genius.search_song(title)
        except Exception:
            pass

    if not song:
        print(f"[!] Song not found on Genius: '{title}'" + (f" by '{artist}'" if artist else ""))
        return None

    # Step 4: Verify lyrics are present, otherwise scrape directly from Genius song URL
    if not song.lyrics and getattr(song, "url", None):
        print("  [*] Fetching lyrics directly from song URL...")
        try:
            lyrics = genius.lyrics(song_url=song.url)
            if lyrics:
                song.lyrics = lyrics
        except Exception as e:
            print(f"  [Notice] Direct lyrics fetch failed: {e}")

    print(f"[+] Found: '{song.title}' by {song.artist}")
    return extract_song_data(song, clean=clean)


def load_songs_from_file(filepath: Path) -> list[str]:
    """Loads song entries from a text file, ignoring empty lines and comments (#)."""
    if not filepath.exists():
        print(f"[!] File not found: {filepath}")
        return []

    with open(filepath, "r", encoding="utf-8") as f:
        lines = [
            line.strip()
            for line in f
            if line.strip() and not line.strip().startswith("#")
        ]
    return lines


def scrape_song_list(
    genius: lyricsgenius.Genius,
    queries: list[str],
    default_artist: str = "",
    clean: bool = True,
) -> list[dict]:
    """Scrapes multiple songs using the unified multi-stage fallback with per-song error isolation."""
    results = []
    failed = []
    total = len(queries)
    print(f"\nProcessing {total} song(s)...")

    for idx, item in enumerate(queries, start=1):
        title, artist = parse_song_query(item, default_artist)
        print(f"\n[{idx}/{total}] Processing '{title}'" + (f" by '{artist}'" if artist else "") + "...")
        try:
            song_data = scrape_single_song(genius, title, artist, clean=clean)
            if song_data:
                results.append(song_data)
            else:
                failed.append(item)
        except Exception as e:
            print(f"  [!] Error scraping '{item}': {e}")
            failed.append(item)

    print(f"\n[Summary] Successfully retrieved {len(results)}/{total} songs.")
    if failed:
        print(f"[Summary] Failed or not found ({len(failed)}): {', '.join(failed)}")
    return results


def scrape_artist_songs(
    genius: lyricsgenius.Genius,
    artist_name: str,
    max_songs: int = 5,
    clean: bool = True,
    sort: str = "popularity",
) -> list[dict]:
    """Scrapes multiple songs by a given artist."""
    print(f"\nSearching for artist '{artist_name}' (up to {max_songs} songs)...")
    artist = genius.search_artist(artist_name, max_songs=max_songs, sort=sort)

    if not artist or not artist.songs:
        print(f"[!] No songs found for artist: '{artist_name}'")
        return []

    print(f"[+] Successfully fetched {len(artist.songs)} songs for {artist.name}")
    results = []
    for song in artist.songs:
        results.append(extract_song_data(song, clean=clean))
    return results


def run_interactive(genius: lyricsgenius.Genius, output_dir: Path, clean: bool = True) -> None:
    """Runs the CLI in interactive menu mode."""
    print("\n" + "=" * 50)
    print("      GENIUS LYRICS SCRAPPER CLI")
    print("=" * 50)
    print("1. Scrape single song")
    print("2. Scrape multiple songs (from list or file)")
    print("3. Scrape artist discography / top songs")
    print("4. Exit")

    choice = input("\nSelect an option [1-4]: ").strip()

    if choice == "1":
        title = input("Enter song title: ").strip()
        if not title:
            print("[!] Song title cannot be empty.")
            return
        artist = input("Enter artist name (optional, press Enter to skip): ").strip()

        fmt = input("Choose format (json, md, txt, all) [default: all]: ").strip()
        formats = normalize_formats(fmt)

        song_data = scrape_single_song(genius, title, artist, clean=clean)
        if song_data:
            files = export_song(song_data, output_dir, formats)
            if files:
                print("\n[+] Successfully saved files:")
                for f in files:
                    print(f"  - {f.resolve()}")
            else:
                print("\n[!] Warning: Could not save output files.")
        else:
            print(f"\n[!] Could not find or retrieve lyrics for '{title}'.")

    elif choice == "2":
        print("\nHow would you like to provide the song list?")
        print("  a. Enter titles directly (comma-separated, e.g.: Imagine - John Lennon, Hey Jude)")
        print("  b. Load from a text file (.txt)")
        sub_choice = input("Select option [a/b]: ").strip().lower()

        queries = []
        if sub_choice == "a":
            raw_input = input("\nEnter songs (separated by commas): ").strip()
            if raw_input:
                queries = [q.strip() for q in raw_input.split(",") if q.strip()]
        elif sub_choice == "b":
            filepath_str = input("\nEnter path to .txt file (e.g. songs.example.txt): ").strip()
            if filepath_str:
                queries = load_songs_from_file(Path(filepath_str))
        else:
            print("[!] Invalid choice.")
            return

        if not queries:
            print("[!] No songs provided.")
            return

        default_artist = input("Enter default artist name (optional, press Enter to skip): ").strip()
        fmt = input("Choose format (json, md, txt, all) [default: all]: ").strip()
        formats = normalize_formats(fmt)

        songs = scrape_song_list(genius, queries, default_artist=default_artist, clean=clean)
        if songs:
            print(f"\nExporting {len(songs)} song(s)...")
            total_saved = 0
            for song in songs:
                files = export_song(song, output_dir, formats)
                total_saved += len(files)
            print(f"Done! {total_saved} files created in {output_dir.resolve()}/")

    elif choice == "3":
        artist_name = input("Enter artist name: ").strip()
        if not artist_name:
            print("[!] Artist name cannot be empty.")
            return

        max_input = input("How many songs to scrape? [default: 5]: ").strip()
        max_songs = int(max_input) if max_input.isdigit() else 5

        fmt = input("Choose format (json, md, txt, all) [default: all]: ").strip()
        formats = normalize_formats(fmt)

        songs = scrape_artist_songs(genius, artist_name, max_songs=max_songs, clean=clean)
        if songs:
            print(f"\nExporting {len(songs)} songs...")
            total_saved = 0
            for song in songs:
                files = export_song(song, output_dir, formats)
                total_saved += len(files)
            print(f"Done! {total_saved} files created in {output_dir.resolve()}/")

    elif choice == "4":
        print("Goodbye!")
        sys.exit(0)
    else:
        print("[!] Invalid option selected.")


def main():
    parser = argparse.ArgumentParser(
        description="Scrape lyrics and metadata from Genius.com and save to JSON, Markdown, or TXT."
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
    parser.add_argument("-m", "--max-songs", type=int, default=5, help="Maximum number of songs when scraping by artist (default: 5)")
    parser.add_argument("-f", "--format", default="all", help="Output format: json, md, txt, all (default: all)")
    parser.add_argument("-o", "--output-dir", type=str, default="output", help="Output directory path (default: output)")
    parser.add_argument("--token", type=str, help="Genius Client Access Token (or set GENIUS_ACCESS_TOKEN in .env)")
    parser.add_argument("--no-clean", action="store_true", help="Do not clean up Genius metadata artifacts from raw lyrics")

    args = parser.parse_args()

    clean = not args.no_clean
    output_dir = Path(args.output_dir)
    formats = normalize_formats(args.format)

    # Determine execution mode from flags
    has_flags = args.song or args.songs or args.song_file or (args.artist and not args.song)

    if has_flags:
        genius = get_genius_client(args.token)

        if args.song:
            # Single song search
            song_data = scrape_single_song(genius, args.song, args.artist or "", clean=clean)
            if song_data:
                files = export_song(song_data, output_dir, formats)
                print("\nExported files:")
                for f in files:
                    print(f"  - {f.resolve()}")
            else:
                print(f"[!] Could not find or export song: {args.song}")

        elif args.songs or args.song_file:
            # Batch song search
            queries = []
            if args.songs:
                queries.extend(args.songs)
            if args.song_file:
                file_queries = load_songs_from_file(Path(args.song_file))
                queries.extend(file_queries)

            songs = scrape_song_list(genius, queries, default_artist=args.artist or "", clean=clean)
            if songs:
                print(f"\nExporting {len(songs)} songs...")
                total_files = 0
                for song in songs:
                    files = export_song(song, output_dir, formats)
                    total_files += len(files)
                print(f"Done! {total_files} files saved to {output_dir.resolve()}/")

        elif args.artist:
            # Artist songs search
            songs = scrape_artist_songs(genius, args.artist, max_songs=args.max_songs, clean=clean)
            if songs:
                print(f"\nExporting {len(songs)} songs...")
                for song in songs:
                    export_song(song, output_dir, formats)
                print(f"Done! Saved to {output_dir.resolve()}/")
    else:
        # Interactive mode
        genius = get_genius_client(args.token)
        run_interactive(genius, output_dir, clean=clean)


if __name__ == "__main__":
    main()
