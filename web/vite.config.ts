import path from "node:path";
import type { IncomingMessage, ServerResponse } from "node:http";
import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

/**
 * Local dev bridge so `npm run dev` inside `web/` routes `/api/*`
 * directly to `../netlify/functions/*.mts` when not running under `netlify dev`.
 */
function localNetlifyFunctionsPlugin(): Plugin {
  return {
    name: "local-netlify-functions",
    apply: "serve",
    configureServer(server) {
      if (process.env.NETLIFY_DEV) {
        return;
      }

      const functionsDir = path.resolve(import.meta.dirname, "../netlify/functions");

      server.middlewares.use(async (req: IncomingMessage, res: ServerResponse, next) => {
        const urlPath = (req.url || "").split("?")[0];
        if (!urlPath.startsWith("/api/")) {
          next();
          return;
        }

        const fnName = urlPath.slice("/api/".length).replace(/\/+$/, "");
        if (!fnName || fnName.includes("/")) {
          next();
          return;
        }

        try {
          const fnPath = path.join(functionsDir, `${fnName}.mts`);
          const mod = (await server.ssrLoadModule(fnPath)) as {
            default?: (request: Request, context: Record<string, unknown>) => Promise<Response>;
          };

          if (typeof mod.default !== "function") {
            next();
            return;
          }

          const chunks: Buffer[] = [];
          for await (const chunk of req) {
            chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
          }
          const bodyBuffer = Buffer.concat(chunks);

          const headers = new Headers();
          for (const [key, value] of Object.entries(req.headers)) {
            if (Array.isArray(value)) {
              for (const v of value) headers.append(key, v);
            } else if (value !== undefined) {
              headers.set(key, value);
            }
          }

          const method = req.method || "GET";
          const requestUrl = `http://${req.headers.host || "localhost"}${req.url}`;
          const webReq = new Request(requestUrl, {
            method,
            headers,
            body: method === "GET" || method === "HEAD" ? undefined : bodyBuffer,
          });

          const webRes = await mod.default(webReq, {});
          res.statusCode = webRes.status;
          webRes.headers.forEach((value, key) => {
            res.setHeader(key, value);
          });
          const resBuf = Buffer.from(await webRes.arrayBuffer());
          res.end(resBuf);
        } catch (err) {
          res.statusCode = 500;
          res.setHeader("Content-Type", "application/json");
          res.end(
            JSON.stringify({
              ok: false,
              code: "UPSTREAM_ERROR",
              error: err instanceof Error ? err.message : "Local function execution error",
            })
          );
        }
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), localNetlifyFunctionsPlugin()],
});
