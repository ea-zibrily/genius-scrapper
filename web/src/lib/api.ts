import type { ApiErrorCode, ScrapeMode, SongData } from "../types/song";

export class ScrapeClientError extends Error {
  code: ApiErrorCode | "NETWORK_ERROR";
  status: number;

  constructor(code: ApiErrorCode | "NETWORK_ERROR", message: string, status = 0) {
    super(message);
    this.name = "ScrapeClientError";
    this.code = code;
    this.status = status;
  }
}

export async function validateGeniusToken(
  token: string
): Promise<{ valid: boolean; error?: string }> {
  try {
    const response = await fetch("/api/validate-token", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Genius-Token": token.trim(),
      },
      body: JSON.stringify({}),
    });

    const payload = (await response.json()) as { valid?: boolean; error?: string };
    return {
      valid: Boolean(payload.valid),
      error: payload.error,
    };
  } catch {
    return {
      valid: false,
      error: "Unable to reach token validation endpoint.",
    };
  }
}

export interface ScrapeParams {
  mode: ScrapeMode;
  title?: string;
  artist?: string;
  url?: string;
  clean: boolean;
  token?: string;
}

export async function scrapeSong(params: ScrapeParams): Promise<SongData> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (params.token?.trim()) {
    headers["X-Genius-Token"] = params.token.trim();
  }

  let response: Response;
  try {
    response = await fetch("/api/scrape", {
      method: "POST",
      headers,
      body: JSON.stringify({
        mode: params.mode,
        title: params.title,
        artist: params.artist,
        url: params.url,
        clean: params.clean,
      }),
    });
  } catch {
    throw new ScrapeClientError(
      "NETWORK_ERROR",
      "Could not reach the scraping API. Check your connection or local dev server."
    );
  }

  let payload: { ok?: boolean; data?: SongData; code?: ApiErrorCode; error?: string };
  try {
    payload = (await response.json()) as typeof payload;
  } catch {
    throw new ScrapeClientError(
      "UPSTREAM_ERROR",
      `Unexpected non-JSON response (HTTP ${response.status}).`,
      response.status
    );
  }

  if (!response.ok || !payload.ok || !payload.data) {
    throw new ScrapeClientError(
      payload.code || "UPSTREAM_ERROR",
      payload.error || `Scrape failed with HTTP ${response.status}.`,
      response.status
    );
  }

  return payload.data;
}
