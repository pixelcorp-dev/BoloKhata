import type { ServerEnv } from "./env";

export type ApiRoute = "config" | "tts" | "transcribe";

export interface GuardFailure {
  status: number;
  body: Record<string, unknown>;
  retryAfter?: number;
}

const WINDOW_MS = 60_000;

/** Requests per IP per minute. TTS and transcription cost money, /api/config does not. */
const RATE_LIMITS: Record<ApiRoute, number> = {
  config: 60,
  tts: 20,
  transcribe: 12,
};

const TTS_DAILY_CHARS_DEFAULT = 40_000;
const TRANSCRIBE_DAILY_DEFAULT = 200;
const UPSTREAM_TIMEOUT_MS = 20_000;

const hits = new Map<string, number[]>();

function clientIp(request: Request): string {
  const direct = request.headers.get("cf-connecting-ip");
  if (direct) return direct.trim();
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]?.trim() || "unknown";
  return "direct";
}

function rateLimit(key: string, limit: number): { ok: boolean; retryAfter: number } {
  const now = Date.now();
  const recent = (hits.get(key) ?? []).filter((at) => now - at < WINDOW_MS);
  if (recent.length >= limit) {
    // Drop stale buckets so a long-running dev server does not grow forever.
    if (hits.size > 2_000) {
      for (const [bucket, stamps] of hits) {
        if (stamps.every((at) => now - at >= WINDOW_MS)) hits.delete(bucket);
      }
    }
    hits.set(key, recent);
    return {
      ok: false,
      retryAfter: Math.max(1, Math.ceil((WINDOW_MS - (now - recent[0]!)) / 1000)),
    };
  }
  recent.push(now);
  hits.set(key, recent);
  return { ok: true, retryAfter: 0 };
}

/**
 * Only this app may call the cost-bearing routes:
 * same-origin browser requests, an allowlisted Origin, or a caller holding API_TOKEN.
 * A bare `curl` with no Origin and no token is rejected.
 */
function isTrustedCaller(request: Request, env: ServerEnv): boolean {
  const token = request.headers.get("x-api-token");
  const expected = env.API_TOKEN;
  if (expected && token && token === expected) return true;

  const origin = request.headers.get("origin");
  const site = request.headers.get("sec-fetch-site");
  const self = new URL(request.url).origin;
  const extra = (env.ALLOWED_ORIGINS ?? "")
    .split(",")
    .map((value) => value.trim())
    .filter(Boolean);
  const allowed = new Set([self, ...extra]);

  if (site === "same-origin") return true;
  if (origin && allowed.has(origin)) return true;
  return false;
}

export function guardRequest(
  request: Request,
  route: ApiRoute,
  env: ServerEnv,
): GuardFailure | null {
  const expectedMethod = route === "config" ? "GET" : "POST";
  if (request.method !== expectedMethod) {
    return { status: 405, body: { code: "method", error: `${expectedMethod} chahiye.` } };
  }

  if (route !== "config") {
    const contentType = (request.headers.get("content-type") ?? "").toLowerCase();
    const accepted =
      route === "tts"
        ? contentType.startsWith("application/json")
        : contentType.startsWith("audio/") || contentType.startsWith("application/octet-stream");
    if (!accepted) {
      return {
        status: 415,
        body: { code: "content_type", error: "Content-Type galat hai." },
      };
    }
  }

  if (!isTrustedCaller(request, env)) {
    return {
      status: 403,
      body: {
        code: "browser_only",
        error: "Yeh API sirf is app se chalti hai. Scripts ke liye x-api-token header bhejiye.",
      },
    };
  }

  const limited = rateLimit(`${clientIp(request)}|${route}`, RATE_LIMITS[route]);
  if (!limited.ok) {
    return {
      status: 429,
      retryAfter: limited.retryAfter,
      body: {
        code: "rate_limited",
        error: `Bahut zyada requests — ${limited.retryAfter} second baad try kijiye.`,
        retryAfter: limited.retryAfter,
      },
    };
  }

  return null;
}

export const UPSTREAM_TIMEOUT = UPSTREAM_TIMEOUT_MS;

// ---------------------------------------------------------------- daily caps
// Best-effort, in-process: restart clears them. They bound the damage a public
// deployment can do to the owner's Fish/AssemblyAI balance.

let day = new Date().toISOString().slice(0, 10);
let ttsCharsToday = 0;
let transcribeToday = 0;

function rollDay(): void {
  const today = new Date().toISOString().slice(0, 10);
  if (today !== day) {
    day = today;
    ttsCharsToday = 0;
    transcribeToday = 0;
  }
}

function positiveNumber(value: string | undefined, fallback: number): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

export function ttsBudgetLeft(env: ServerEnv, chars: number): boolean {
  rollDay();
  const cap = positiveNumber(env.API_MAX_TTS_CHARS_PER_DAY, TTS_DAILY_CHARS_DEFAULT);
  return ttsCharsToday + chars <= cap;
}

export function chargeTts(chars: number): void {
  rollDay();
  ttsCharsToday += chars;
}

export function transcribeBudgetLeft(env: ServerEnv): boolean {
  rollDay();
  const cap = positiveNumber(env.API_MAX_TRANSCRIBE_PER_DAY, TRANSCRIBE_DAILY_DEFAULT);
  return transcribeToday < cap;
}

export function chargeTranscribe(): void {
  rollDay();
  transcribeToday += 1;
}
