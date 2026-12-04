# Genius Lyrics Scraper 🎶

A Python tool to scrape song lyrics and metadata from **Genius.com** and export them into **JSON**, **Markdown (.md)**, or **Plain Text (.txt)** files.

Built with [LyricsGenius](https://github.com/johnwmillr/lyricsgenius).

---

## 🚀 Features

- **Multiple Output Formats**: Export lyrics as `.json`, `.md`, `.txt`, or all three at once.
- **Dual Mode**:
  - **Interactive Mode**: Guided terminal prompts.
  - **CLI Flags Mode**: Run direct commands for automation/scripting.
- **Single Song & Artist Discography**: Search for an individual track or bulk scrape top songs by an artist.
- **Smart Lyric Cleaning**: Automatically cleans Genius metadata artifacts (e.g. contributor headers, trailing embed tags) while preserving lyrics and section headers (`[Chorus]`, `[Verse 1]`, etc.).
- **Metadata Included**: Captures Title, Artist, Featured Artists, Album, Release Year, and Genius URL.

---

## 🔑 Getting Your Genius Access Token

Genius API requires a free Client Access Token:

1. Go to the [Genius API Clients Page](https://genius.com/api-clients).
2. Sign up or log in.
3. Click **"New API Client"**.
4. Fill in:
   - **App Name**: e.g. `MyLyricsScraper`
   - **App Website URL**: e.g. `http://localhost:8000` (can be any valid URL)
5. Click **"Save"**.
6. On the next screen, click **"Generate Access Token"** and copy the token.

---

## 🛠️ Setup

1. **Install dependencies:**
   ```bash
   pip install -r requirements.txt
   ```

2. **Configure your Token:**
   Copy `.env.example` to `.env` and paste your token:
   ```bash
   cp .env.example .env
   ```
   Edit `.env`:
   ```env
   GENIUS_ACCESS_TOKEN=your_actual_token_here
   ```
   *(Note: If you run without `.env`, the script will ask for your token on first run and offer to save it for you.)*

---

## 📖 Usage

### 1. Interactive Mode
Run without arguments to launch the interactive menu:
```bash
python scraper.py
```
You can choose:
1. **Scrape single song**
2. **Scrape multiple songs** (type comma-separated titles or load from a `.txt` file)
3. **Scrape artist discography / top songs**
4. Choose format (`json`, `md`, `txt`, or `all`)

---

### 2. Command-Line Arguments Mode

#### Scrape a single song:
```bash
# Scrape a song into Markdown
python scraper.py --song "Bohemian Rhapsody" --artist "Queen" --format md

# Scrape into all formats (JSON, MD, TXT)
python scraper.py --song "Hotel California" --artist "Eagles" --format all
```

#### Scrape multiple songs:
```bash
# Provide a list directly
python scraper.py --songs "Imagine - John Lennon" "Yesterday - The Beatles" "Bohemian Rhapsody" --format md

# Provide a list with a default artist
python scraper.py --songs "Yellow" "Fix You" "The Scientist" --artist "Coldplay" --format json

# Provide songs from a text file (see songs.example.txt)
python scraper.py --song-file songs.example.txt --format all
```

#### Scrape top songs by an artist:
```bash
# Scrape top 5 songs by Kendrick Lamar into JSON
python scraper.py --artist "Kendrick Lamar" --max-songs 5 --format json

# Scrape top 3 songs by Adele into Markdown
python scraper.py --artist "Adele" --max-songs 3 --format md
```

#### CLI Options:
| Flag | Description | Default |
|------|-------------|---------|
| `-s`, `--song` | Single song title to scrape | None |
| `--songs` | List of song titles (e.g. `--songs "Song 1" "Song 2"`) | None |
| `-i`, `--song-file` | Path to text file containing song titles (one per line) | None |
| `-a`, `--artist` | Artist name (or default artist for song list) | None |
| `-m`, `--max-songs` | Max songs to scrape when searching by artist | `5` |
| `-f`, `--format` | Output format: `json`, `md`, `txt`, `all` | `all` |
| `-o`, `--output-dir` | Directory to save files | `output` |
| `--token` | Pass token directly (overrides `.env`) | None |
| `--no-clean` | Keep raw Genius metadata artifacts | `False` |

---

## 📁 Output Examples

Files are saved into the `output/` directory named by `<Artist>_<Title>.<ext>`:

- **`.txt`**: Clean text format with header metadata and lyrics.
- **`.md`**: Formatted Markdown document with bulleted metadata, Genius hyperlink, and lyrics.
- **`.json`**: Structured JSON object:
  ```json
  {
    "id": 12345,
    "title": "Song Title",
    "artist": "Artist Name",
    "album": "Album Name",
    "release_date": "October 30, 2007",
    "url": "https://genius.com/...",
    "featured_artists": [],
    "lyrics": "Lyrics here..."
  }
  ```

---

## 📚 Documentation

- **[Product Requirements Document (PRD)](docs/PRD.md)** — Vision, user personas, CLI & Netlify Web Edition requirements (BYOK token, URL/search scraping, 3 PDF templates).
- **[Architecture](docs/ARCHITECTURE.md)** — Current v1.0 CLI monolith, target v2.0 modular package, Netlify Jamstack Web Architecture, and ADRs.
- **[System Design](docs/SYSTEM_DESIGN.md)** — Data models, sequence diagrams, `/api/scrape` contract, lyric cleaning pipeline, and 3 PDF template specs.
- **[Polishing Roadmap](docs/ROADMAP.md)** — Phased checklist for CLI polish and Netlify Web Edition (`development` branch).
- **[CLI & Output Reference](docs/CLI_REFERENCE.md)** — Complete flag reference, input formats, and exact `.json` / `.md` / `.txt` schemas.
- **[Development & Testing Guide](docs/DEVELOPMENT.md)** — Local setup (Python CLI & Web/Netlify), coding conventions, and extension guides.
