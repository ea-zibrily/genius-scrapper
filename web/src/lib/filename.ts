import type { SongData } from "../types/song";

/**
 * Remove invalid characters for file systems across Windows, Linux, and macOS.
 * Mirrors src/genius_scraper/utils.py `sanitize_filename`.
 */
export function sanitizeFilename(filename: string, maxLength = 180): string {
  let clean = filename.replace(/[\\/*?:"<>|]/g, "");
  clean = clean.trim().replace(/^\.+|\.+$/g, "");
  clean = clean.replace(/\s+/g, "_");
  clean = clean.replace(/_+/g, "_").replace(/^[_.]+|[_.]+$/g, "");
  if (maxLength && clean.length > maxLength) {
    clean = clean.slice(0, maxLength).replace(/[_.]+$/g, "");
  }
  return clean || "untitled";
}

export function buildSongFilename(song: SongData, extension: string): string {
  const safeArtist = sanitizeFilename(song.artist || "Unknown Artist");
  const safeTitle = sanitizeFilename(song.title || "Unknown Title");
  return `${safeArtist}_${safeTitle}.${extension}`;
}
