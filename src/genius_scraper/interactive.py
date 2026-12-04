"""Interactive terminal menu and token onboarding prompts."""

from __future__ import annotations

import sys
from pathlib import Path

from genius_scraper.client import GeniusClientAdapter
from genius_scraper.config import save_token_to_env
from genius_scraper.exporters import export_song, normalize_formats
from genius_scraper.parser import load_songs_from_file


def prompt_for_token() -> str:
    """Interactively prompt the user for a Genius Access Token and optionally save to .env."""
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
    if save_env in {"y", "yes"}:
        save_token_to_env(token)
        print("Token saved to .env")

    return token


def run_interactive(
    scraper: GeniusClientAdapter,
    output_dir: Path,
    clean: bool = True,
) -> None:
    """Run the CLI in interactive menu mode."""
    print("\n" + "=" * 50)
    print("      GENIUS LYRICS SCRAPER CLI")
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

        song_data = scraper.scrape_single_song(title, artist, clean=clean)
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

        queries: list[str] = []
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

        summary = scraper.scrape_song_list(queries, default_artist=default_artist, clean=clean)
        if summary.songs:
            print(f"\nExporting {len(summary.songs)} song(s)...")
            total_saved = 0
            for song in summary.songs:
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

        songs = scraper.scrape_artist_songs(artist_name, max_songs=max_songs, clean=clean)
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
