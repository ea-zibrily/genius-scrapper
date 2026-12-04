import type { SongData } from "../types/song";

export interface LyricStanza {
  section: string | null;
  lines: string[];
}

/**
 * Split lyrics text into stanzas and detect Genius section headers like [Verse 1].
 */
export function splitLyricsStanzas(lyrics: string): LyricStanza[] {
  const normalized = lyrics.replace(/\r\n/g, "\n").trim();
  if (!normalized) {
    return [];
  }

  const rawBlocks = normalized.split(/\n{2,}/);
  const stanzas: LyricStanza[] = [];

  for (const block of rawBlocks) {
    const rawLines = block.split("\n");
    let currentSection: string | null = null;
    let currentLines: string[] = [];

    for (const line of rawLines) {
      const trimmed = line.trim();
      if (/^\[[^\]]+\]$/.test(trimmed)) {
        if (currentSection !== null || currentLines.length > 0) {
          stanzas.push({ section: currentSection, lines: currentLines });
          currentLines = [];
        }
        currentSection = trimmed;
      } else {
        currentLines.push(line);
      }
    }

    if (currentSection !== null || currentLines.length > 0) {
      stanzas.push({ section: currentSection, lines: currentLines });
    }
  }

  return stanzas;
}

export function formatMarkdown(song: SongData): string {
  const album = song.album || "Single / Unknown";
  const releaseDate = song.release_date || "N/A";
  const lines = [
    `# ${song.title}`,
    "",
    `- **Artist:** ${song.artist}`,
    `- **Album:** ${album}`,
    `- **Release Date:** ${releaseDate}`,
  ];

  if (song.featured_artists.length > 0) {
    lines.push(`- **Featured Artists:** ${song.featured_artists.join(", ")}`);
  }
  if (song.url) {
    lines.push(`- **Genius Link:** [${song.title}](${song.url})`);
  }

  lines.push("", "---", "", "## Lyrics", "", song.lyrics, "");
  return lines.join("\n");
}

export function formatText(song: SongData): string {
  const content = [`Title:        ${song.title}`, `Artist:       ${song.artist}`];
  if (song.album) {
    content.push(`Album:        ${song.album}`);
  }
  if (song.release_date) {
    content.push(`Release Date: ${song.release_date}`);
  }
  if (song.url) {
    content.push(`URL:          ${song.url}`);
  }
  content.push("-".repeat(40), "", song.lyrics);
  return content.join("\n");
}

export function formatJson(song: SongData): string {
  return JSON.stringify(song, null, 2);
}

export function downloadFile(
  content: Blob | string,
  filename: string,
  mimeType = "text/plain;charset=utf-8"
): void {
  const blob = content instanceof Blob ? content : new Blob([content], { type: mimeType });
  const objectUrl = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = objectUrl;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
}
