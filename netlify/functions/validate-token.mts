import type { Context } from "@netlify/functions";
import { GeniusApiError, validateToken } from "./lib/genius.ts";

export default async (req: Request, _context: Context): Promise<Response> => {
  if (req.method !== "POST") {
    return Response.json(
      { ok: false, error: "Method not allowed. Use POST." },
      { status: 405 }
    );
  }

  let token = req.headers.get("x-genius-token")?.trim() ?? "";
  if (!token) {
    try {
      const body = (await req.json()) as { token?: string };
      token = body.token?.trim() ?? "";
    } catch {
      // No JSON body provided
    }
  }

  if (!token) {
    return Response.json({ valid: false }, { status: 200 });
  }

  try {
    const valid = await validateToken(token);
    return Response.json({ valid }, { status: 200 });
  } catch (err) {
    if (err instanceof GeniusApiError) {
      return Response.json(
        { valid: false, code: err.code, error: err.message },
        { status: err.status }
      );
    }
    return Response.json(
      { valid: false, code: "UPSTREAM_ERROR", error: "Token validation failed." },
      { status: 502 }
    );
  }
};
