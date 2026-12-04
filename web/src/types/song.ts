export interface SongData {
  id: number | null;
  title: string;
  artist: string;
  album: string | null;
  release_date: string | null;
  url: string;
  featured_artists: string[];
  lyrics: string;
}

export type TemplateId = "minimalist" | "vinyl" | "songbook";

export type ScrapeMode = "search" | "url";

export type TokenStatus = "empty" | "unchecked" | "validating" | "valid" | "invalid";

export type ApiErrorCode =
  | "INVALID_INPUT"
  | "INVALID_TOKEN"
  | "UPSTREAM_BLOCKED"
  | "SONG_NOT_FOUND"
  | "RATE_LIMITED"
  | "UPSTREAM_ERROR";
