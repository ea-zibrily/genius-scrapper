import type { Context } from "@netlify/functions";
import { GeniusApiError, normalizeToken, scrapeBySearch, scrapeByUrl } from "./lib/genius.ts";
import type { ScrapeRequest } from "./lib/types.ts";

export default async (req: Request, _context: Context): Promise<Response> => {
  if (req.method !== "POST") {
    return Response.json(
      { ok: false, code: "INVALID_INPUT", error: "Method not allowed. Use POST." },
      { status: 405 }
    );
  }

  let body: ScrapeRequest;
  try {
    body = (await req.json()) as ScrapeRequest;
  } catch {
    return Response.json(
      { ok: false, code: "INVALID_INPUT", error: "Invalid JSON request body." },
      { status: 400 }
    );
  }

  const token = normalizeToken(req.headers.get("x-genius-token") ?? "");
  const clean = body.clean !== false;

  try {
    if (body.mode === "url") {
      if (!body.url?.trim()) {
        return Response.json(
          { ok: false, code: "INVALID_INPUT", error: "Please enter a Genius song URL." },
          { status: 400 }
        );
      }
      const data = await scrapeByUrl(body.url, token || undefined, clean);
      return Response.json({ ok: true, data }, { status: 200 });
    }

    if (body.mode === "search") {
      if (!token) {
        return Response.json(
          {
            ok: false,
            code: "INVALID_TOKEN",
            error: "A Genius API Access Token is required for title/artist search.",
          },
          { status: 401 }
        );
      }
      const title = body.title?.trim() ?? "";
      const artist = body.artist?.trim() ?? "";
      if (!title) {
        return Response.json(
          { ok: false, code: "INVALID_INPUT", error: "Please enter a song title." },
          { status: 400 }
        );
      }
      const data = await scrapeBySearch(title, artist, token, clean);
      return Response.json({ ok: true, data }, { status: 200 });
    }

    return Response.json(
      { ok: false, code: "INVALID_INPUT", error: 'Invalid mode. Expected "search" or "url".' },
      { status: 400 }
    );
  } catch (err) {
    if (err instanceof GeniusApiError) {
      return Response.json(
        { ok: false, code: err.code, error: err.message },
        { status: err.status }
      );
    }
    return Response.json(
      {
        ok: false,
        code: "UPSTREAM_ERROR",
        error: "An unexpected upstream error occurred while scraping Genius.",
      },
      { status: 502 }
    );
  }
};
