import * as cheerio from "cheerio";
import { cleanLyrics, extractLyricsFromHtml } from "./cleaner.ts";
import type { ApiErrorCode, SongData } from "./types.ts";

const GENIUS_API_BASE = "https://api.genius.com";
const GENIUS_API_USER_AGENT = "genius-scraper/2.0";

export function normalizeToken(rawToken: string): string {
  return rawToken
    .trim()
    .replace(/^["']|["']$/g, "")
    .replace(/^Bearer\s+/i, "")
    .trim();
}

const WEB_FETCH_HEADERS: Record<string, string> = {
  "User-Agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
  Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
  "Accept-Language": "en-US,en;q=0.9",
};

export class GeniusApiError extends Error {
  status: number;
  code: ApiErrorCode;

  constructor(status: number, code: ApiErrorCode, message: string) {
    super(message);
    this.name = "GeniusApiError";
    this.status = status;
    this.code = code;
  }
}

interface GeniusSearchHit {
  type?: string;
  result?: {
    id?: number;
    title?: string;
    url?: string;
    primary_artist?: { name?: string };
    featured_artists?: Array<{ name?: string }>;
    release_date_for_display?: string;
  };
}

interface GeniusSongDetail {
  id?: number;
  title?: string;
  url?: string;
  release_date_for_display?: string;
  primary_artist?: { name?: string };
  featured_artists?: Array<{ name?: string }>;
  album?: {
    name?: string;
    release_date_for_display?: string;
  } | null;
}

/**
 * Parse "Title - Artist" or "Title by Artist" into [title, artist].
 * Mirrors src/genius_scraper/parser.py.
 */
export function parseSongQuery(query: string, defaultArtist = ""): [string, string] {
  const trimmed = query.trim();
  if (trimmed.includes(" - ")) {
    const idx = trimmed.indexOf(" - ");
    return [trimmed.slice(0, idx).trim(), trimmed.slice(idx + 3).trim()];
  }
  const byMatch = trimmed.match(/^(.*?)\s+by\s+(.+)$/i);
  if (byMatch) {
    return [byMatch[1].trim(), byMatch[2].trim()];
  }
  return [trimmed, defaultArtist.trim()];
}

export function validateGeniusUrl(rawUrl: string): URL {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    throw new GeniusApiError(400, "INVALID_INPUT", "Please provide a valid Genius song URL.");
  }

  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    throw new GeniusApiError(400, "INVALID_INPUT", "URL must start with https:// or http://.");
  }

  const host = parsed.hostname.toLowerCase();
  if (host !== "genius.com" && host !== "www.genius.com") {
    throw new GeniusApiError(
      400,
      "INVALID_INPUT",
      "Only genius.com song URLs are supported."
    );
  }

  parsed.protocol = "https:";
  return parsed;
}

async function geniusApiGet<T>(path: string, rawToken: string): Promise<T> {
  const token = normalizeToken(rawToken);
  let response: Response;
  try {
    response = await fetch(`${GENIUS_API_BASE}${path}`, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
        "User-Agent": GENIUS_API_USER_AGENT,
      },
    });
  } catch {
    throw new GeniusApiError(
      502,
      "UPSTREAM_ERROR",
      "Failed to connect to the Genius API."
    );
  }

  if (response.status === 401) {
    throw new GeniusApiError(
      401,
      "INVALID_TOKEN",
      "Your Genius API token was rejected (HTTP 401). Make sure you pasted the Client Access Token, not Client ID or Client Secret."
    );
  }
  if (response.status === 403) {
    const cfMitigated = response.headers.get("cf-mitigated");
    if (cfMitigated) {
      throw new GeniusApiError(
        403,
        "UPSTREAM_BLOCKED",
        "Cloudflare challenged the Genius API request (HTTP 403). Please try again shortly."
      );
    }
    throw new GeniusApiError(
      401,
      "INVALID_TOKEN",
      "Your Genius API token was rejected (HTTP 403)."
    );
  }
  if (response.status === 429) {
    throw new GeniusApiError(
      429,
      "RATE_LIMITED",
      "Genius API rate limit reached. Please wait a moment and try again."
    );
  }
  if (!response.ok) {
    throw new GeniusApiError(
      502,
      "UPSTREAM_ERROR",
      `Genius API returned HTTP ${response.status}.`
    );
  }

  const json = (await response.json()) as { response?: T };
  if (!json.response) {
    throw new GeniusApiError(502, "UPSTREAM_ERROR", "Unexpected Genius API payload.");
  }
  return json.response;
}

export async function validateToken(
  rawToken: string
): Promise<{ valid: boolean; error?: string }> {
  const cleanToken = normalizeToken(rawToken);
  if (!cleanToken) {
    return { valid: false, error: "Please enter a Genius Client Access Token." };
  }
  try {
    const response = await fetch(`${GENIUS_API_BASE}/search?q=test`, {
      headers: {
        Authorization: `Bearer ${cleanToken}`,
        Accept: "application/json",
        "User-Agent": GENIUS_API_USER_AGENT,
      },
    });
    if (response.status === 200) {
      return { valid: true };
    }
    if (response.status === 401) {
      return {
        valid: false,
        error:
          "Token rejected by Genius API (HTTP 401). Ensure you copied the Client Access Token (from 'Generate Access Token'), not Client ID or Client Secret.",
      };
    }
    if (response.status === 403) {
      const cfMitigated = response.headers.get("cf-mitigated");
      if (cfMitigated) {
        throw new GeniusApiError(
          403,
          "UPSTREAM_BLOCKED",
          "Cloudflare challenged the Genius API request (HTTP 403). Please try again shortly."
        );
      }
      return {
        valid: false,
        error: "Token rejected by Genius API (HTTP 403).",
      };
    }
    if (response.status === 429) {
      throw new GeniusApiError(
        429,
        "RATE_LIMITED",
        "Genius API rate limit reached while validating token."
      );
    }
    throw new GeniusApiError(
      502,
      "UPSTREAM_ERROR",
      `Unexpected Genius API response (${response.status}).`
    );
  } catch (err) {
    if (err instanceof GeniusApiError) {
      throw err;
    }
    throw new GeniusApiError(502, "UPSTREAM_ERROR", "Unable to reach Genius API.");
  }
}

async function fetchGeniusHtml(url: string): Promise<string> {
  let response: Response;
  try {
    response = await fetch(url, {
      headers: WEB_FETCH_HEADERS,
      redirect: "follow",
    });
  } catch {
    throw new GeniusApiError(
      502,
      "UPSTREAM_ERROR",
      "Failed to fetch the Genius song page."
    );
  }

  if (response.status === 404) {
    throw new GeniusApiError(404, "SONG_NOT_FOUND", "Genius song page was not found.");
  }
  if (response.status === 429) {
    throw new GeniusApiError(
      429,
      "RATE_LIMITED",
      "Genius web rate limit reached. Please retry shortly."
    );
  }
  if (response.status === 403) {
    throw new GeniusApiError(
      403,
      "UPSTREAM_BLOCKED",
      "Genius blocked the automated page request (HTTP 403). Try again shortly or use the Python CLI locally."
    );
  }
  if (!response.ok) {
    throw new GeniusApiError(
      502,
      "UPSTREAM_ERROR",
      `Genius page fetch returned HTTP ${response.status}.`
    );
  }

  const html = await response.text();
  if (
    html.includes("cf-browser-verification") ||
    html.includes("Attention Required! | Cloudflare")
  ) {
    throw new GeniusApiError(
      403,
      "UPSTREAM_BLOCKED",
      "Genius/Cloudflare challenged this serverless IP. Retry shortly or run via the local CLI."
    );
  }

  return html;
}

function normalizeText(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

function pickBestHit(
  hits: GeniusSearchHit[],
  targetTitle: string,
  targetArtist: string
): GeniusSearchHit["result"] | null {
  const songHits = hits.filter((h) => h.type === "song" && h.result?.url);
  if (songHits.length === 0) {
    return null;
  }

  if (targetArtist) {
    const normArtist = normalizeText(targetArtist);
    const normTitle = normalizeText(targetTitle);

    const exact = songHits.find((h) => {
      const hitArtist = normalizeText(h.result?.primary_artist?.name ?? "");
      const hitTitle = normalizeText(h.result?.title ?? "");
      return (
        (hitArtist.includes(normArtist) || normArtist.includes(hitArtist)) &&
        (hitTitle.includes(normTitle) || normTitle.includes(hitTitle))
      );
    });
    if (exact?.result) {
      return exact.result;
    }

    const artistMatch = songHits.find((h) => {
      const hitArtist = normalizeText(h.result?.primary_artist?.name ?? "");
      return hitArtist.includes(normArtist) || normArtist.includes(hitArtist);
    });
    if (artistMatch?.result) {
      return artistMatch.result;
    }
  }

  return songHits[0].result ?? null;
}

async function searchSongWithFallback(
  rawTitle: string,
  rawArtist: string,
  token: string
): Promise<GeniusSearchHit["result"] | null> {
  const [title, artist] = parseSongQuery(rawTitle, rawArtist);
  if (!title) {
    return null;
  }

  // Stage 1 & 2: title + artist combined search
  if (artist) {
    const res1 = await geniusApiGet<{ hits?: GeniusSearchHit[] }>(
      `/search?q=${encodeURIComponent(`${title} ${artist}`)}`,
      token
    );
    const match1 = pickBestHit(res1.hits ?? [], title, artist);
    if (match1) {
      return match1;
    }
  }

  // Stage 3: title-only fallback
  const res2 = await geniusApiGet<{ hits?: GeniusSearchHit[] }>(
    `/search?q=${encodeURIComponent(title)}`,
    token
  );
  return pickBestHit(res2.hits ?? [], title, artist);
}

function extractMetadataFromHtml(html: string, fallbackUrl: string): Omit<SongData, "lyrics"> {
  const $ = cheerio.load(html);

  let id: number | null = null;
  const pageDataMeta = $('meta[itemprop="page_data"]').attr("content");
  if (pageDataMeta) {
    try {
      const parsed = JSON.parse(pageDataMeta) as { song?: { id?: number } };
      if (typeof parsed.song?.id === "number") {
        id = parsed.song.id;
      }
    } catch {
      // Ignore malformed meta JSON
    }
  }

  if (id === null) {
    const newRelic = $('meta[name="newrelic-resource-path"]').attr("content");
    const idMatch = newRelic?.match(/\/songs\/(\d+)/);
    if (idMatch) {
      id = Number(idMatch[1]);
    }
  }

  if (id === null) {
    const appLink = $('meta[property="al:ios:url"]').attr("content");
    const iosMatch = appLink?.match(/songs\/(\d+)/);
    if (iosMatch) {
      id = Number(iosMatch[1]);
    }
  }

  let title =
    $('h1[class*="SongHeader"] span').first().text().trim() ||
    $('h1[class*="SongHeader"]').first().text().trim() ||
    $('meta[property="og:title"]').attr("content")?.trim() ||
    "";

  let artist =
    $('a[class*="HeaderArtist"]').first().text().trim() ||
    $('[class*="SongHeader"] a[href*="/artists/"]').first().text().trim() ||
    "";

  // og:title on Genius often looks like "Artist – Song Title"
  if ((!artist || title.includes(" – ")) && title.includes(" – ")) {
    const parts = title.split(" – ");
    if (parts.length >= 2) {
      if (!artist) {
        artist = parts[0].trim();
      }
      title = parts.slice(1).join(" – ").trim();
    }
  }

  // Clean trailing " Lyrics | Genius Lyrics" from <title> fallback if needed
  if (!title) {
    const docTitle = $("title").text().trim();
    title = docTitle.replace(/\s*Lyrics\s*\|\s*Genius.*$/i, "").trim() || "Unknown Title";
  }

  const canonicalUrl =
    $('link[rel="canonical"]').attr("href")?.trim() ||
    $('meta[property="og:url"]').attr("content")?.trim() ||
    fallbackUrl;

  let album: string | null = null;
  let releaseDate: string | null = null;
  const featuredArtists: string[] = [];

  // Inspect JSON-LD if available
  $('script[type="application/ld+json"]').each((_, el) => {
    try {
      const data = JSON.parse($(el).text()) as Record<string, unknown>;
      if (data["@type"] === "MusicComposition" || data["@type"] === "MusicRecording") {
        if (typeof data.name === "string" && !title) {
          title = data.name;
        }
        if (typeof data.datePublished === "string" && !releaseDate) {
          releaseDate = data.datePublished;
        }
        const inAlbum = data.inAlbum as { name?: string } | undefined;
        if (inAlbum?.name && !album) {
          album = inAlbum.name;
        }
      }
    } catch {
      // Ignore JSON-LD parse failures
    }
  });

  // Fallback release date / album hints from metadata sidebar
  if (!releaseDate) {
    $('[class*="MetadataStats"] [class*="Label"]').each((_, el) => {
      const text = $(el).text().trim();
      if (/\b\d{4}\b/.test(text) && text.length < 40 && !releaseDate) {
        releaseDate = text;
      }
    });
  }

  return {
    id,
    title: title || "Unknown Title",
    artist: artist || "Unknown Artist",
    album,
    release_date: releaseDate,
    url: canonicalUrl,
    featured_artists: featuredArtists,
  };
}

export async function scrapeBySearch(
  title: string,
  artist: string,
  token: string,
  clean: boolean
): Promise<SongData> {
  const hit = await searchSongWithFallback(title, artist, token);
  if (!hit || !hit.id || !hit.url) {
    throw new GeniusApiError(
      404,
      "SONG_NOT_FOUND",
      `Song not found on Genius for "${title}"${artist ? ` by "${artist}"` : ""}.`
    );
  }

  const detailResp = await geniusApiGet<{ song?: GeniusSongDetail }>(
    `/songs/${hit.id}`,
    token
  );
  const detail = detailResp.song;

  const songUrl = detail?.url || hit.url;
  const songTitle = detail?.title || hit.title || "Unknown Title";
  const songArtist =
    detail?.primary_artist?.name || hit.primary_artist?.name || "Unknown Artist";
  const albumName = detail?.album?.name ?? null;
  const releaseDate =
    detail?.album?.release_date_for_display ||
    detail?.release_date_for_display ||
    hit.release_date_for_display ||
    null;
  const featured = (detail?.featured_artists ?? hit.featured_artists ?? [])
    .map((a) => a.name)
    .filter((name): name is string => Boolean(name));

  const html = await fetchGeniusHtml(songUrl);
  const rawLyrics = extractLyricsFromHtml(html, clean);
  if (!rawLyrics) {
    throw new GeniusApiError(
      404,
      "SONG_NOT_FOUND",
      `Found "${songTitle}" on Genius, but no lyrics container was present on the page.`
    );
  }

  return {
    id: detail?.id ?? hit.id ?? null,
    title: songTitle,
    artist: songArtist,
    album: albumName,
    release_date: releaseDate,
    url: songUrl,
    featured_artists: featured,
    lyrics: clean ? cleanLyrics(rawLyrics, songTitle) : rawLyrics,
  };
}

export async function scrapeByUrl(
  rawUrl: string,
  token: string | undefined,
  clean: boolean
): Promise<SongData> {
  const parsedUrl = validateGeniusUrl(rawUrl);
  const html = await fetchGeniusHtml(parsedUrl.toString());
  const rawLyrics = extractLyricsFromHtml(html, clean);

  if (!rawLyrics) {
    throw new GeniusApiError(
      404,
      "SONG_NOT_FOUND",
      "Could not find a lyrics container on that Genius page."
    );
  }

  const meta = extractMetadataFromHtml(html, parsedUrl.toString());

  // Enrich with official Genius API metadata if both token and song ID are available
  if (token?.trim() && meta.id) {
    try {
      const detailResp = await geniusApiGet<{ song?: GeniusSongDetail }>(
        `/songs/${meta.id}`,
        token.trim()
      );
      const detail = detailResp.song;
      if (detail) {
        meta.title = detail.title || meta.title;
        meta.artist = detail.primary_artist?.name || meta.artist;
        meta.album = detail.album?.name ?? meta.album;
        meta.release_date =
          detail.album?.release_date_for_display ||
          detail.release_date_for_display ||
          meta.release_date;
        meta.url = detail.url || meta.url;
        if (detail.featured_artists?.length) {
          meta.featured_artists = detail.featured_artists
            .map((a) => a.name)
            .filter((name): name is string => Boolean(name));
        }
      }
    } catch {
      // Enrichment is optional in direct URL mode; preserve HTML-extracted metadata
    }
  }

  return {
    ...meta,
    lyrics: clean ? cleanLyrics(rawLyrics, meta.title) : rawLyrics,
  };
}
