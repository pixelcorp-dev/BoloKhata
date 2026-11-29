import type { IncomingMessage, ServerResponse } from "node:http";
import type { Connect, Plugin } from "vite";
import { handleApi } from "./api";
import type { ServerEnv } from "./env";

const MAX_BODY_BYTES = 12 * 1024 * 1024;

function readBody(req: IncomingMessage): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let size = 0;
    req.on("data", (chunk: Buffer) => {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        reject(new Error("Request bahut badi hai."));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => resolve(Buffer.concat(chunks)));
    req.on("error", reject);
  });
}

/**
 * Rebuild the request URL from the Host and X-Forwarded-Proto headers, not from
 * the local listening address — otherwise the same-origin guard in guard.ts
 * would reject every request that arrives through a tunnel.
 */
function requestOrigin(req: IncomingMessage): string {
  const proto =
    (req.headers["x-forwarded-proto"] as string | undefined)?.split(",")[0]?.trim() || "http";
  const host = (req.headers.host as string | undefined)?.trim() || "127.0.0.1:5173";
  return `${proto}://${host}`;
}

function middleware(env: ServerEnv): Connect.NextHandleFunction {
  return (req: IncomingMessage, res: ServerResponse, next: Connect.NextFunction) => {
    const path = req.url ?? "";
    if (!path.startsWith("/api/")) {
      next();
      return;
    }

    void (async () => {
      try {
        const body = await readBody(req);
        const headers = new Headers();
        for (const [key, value] of Object.entries(req.headers)) {
          if (typeof value === "string") headers.set(key, value);
        }
        const request = new Request(`${requestOrigin(req)}${path}`, {
          method: req.method ?? "GET",
          headers,
          body: body.length > 0 ? new Uint8Array(body) : undefined,
        });
        const response = await handleApi(request, env);
        res.statusCode = response.status;
        response.headers.forEach((value, key) => res.setHeader(key, value));
        res.end(Buffer.from(await response.arrayBuffer()));
      } catch (error) {
        res.statusCode = 502;
        res.setHeader("content-type", "application/json; charset=utf-8");
        res.end(JSON.stringify({ code: "proxy_error", error: error instanceof Error ? error.message : "API error" }));
      }
    })();
  };
}

/**
 * Serves /api/config, /api/tts and /api/transcribe during `vite dev` and
 * `vite preview`, so no extra process is needed locally. For a deployed site
 * the same handlers belong in a Cloudflare Worker (see README).
 */
export function bolokhataApi(env: ServerEnv): Plugin {
  return {
    name: "bolokhata-api",
    configureServer(server) {
      server.middlewares.use(middleware(env));
    },
    configurePreviewServer(server) {
      server.middlewares.use(middleware(env));
    },
  };
}
