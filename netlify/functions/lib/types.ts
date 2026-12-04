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

export type ScrapeMode = "search" | "url";

export interface ScrapeRequest {
  mode: ScrapeMode;
  title?: string;
  artist?: string;
  url?: string;
  clean?: boolean;
}

export type ApiErrorCode =
  | "INVALID_INPUT"
  | "INVALID_TOKEN"
  | "UPSTREAM_BLOCKED"
  | "SONG_NOT_FOUND"
  | "RATE_LIMITED"
  | "UPSTREAM_ERROR";

export interface ScrapeSuccessResponse {
  ok: true;
  data: SongData;
}

export interface ScrapeErrorResponse {
  ok: false;
  code: ApiErrorCode;
  error: string;
}

export type ScrapeResponse = ScrapeSuccessResponse | ScrapeErrorResponse;
