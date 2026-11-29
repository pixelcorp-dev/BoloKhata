import { assemblyTranscribe } from "./assembly";
import type { ServerEnv } from "./env";
import { fishTts } from "./fish";
import {
  chargeTranscribe,
  chargeTts,
  guardRequest,
  transcribeBudgetLeft,
  ttsBudgetLeft,
  type ApiRoute,
} from "./guard";
import { ProviderError } from "./providerError";

const MAX_TEXT_CHARS = 600;
const MAX_AUDIO_BYTES = 12 * 1024 * 1024;

export interface Capabilities {
  tts: "fish" | null;
  asr: "assemblyai" | null;
  ttsModel: string;
  asrLanguage: string;
}

function json(body: unknown, status = 200, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
      "x-content-type-options": "nosniff",
      ...headers,
    },
  });
}

/** What the browser is allowed to know: which providers have a key on the server. */
export function capabilities(env: ServerEnv): Capabilities {
  return {
    tts: env.FISH_API_KEY ? "fish" : null,
    asr: env.ASSEMBLYAI_API_KEY ? "assemblyai" : null,
    ttsModel: env.FISH_MODEL || "s2.1-pro-free",
    asrLanguage: env.ASSEMBLYAI_LANGUAGE || "hi",
  };
}

function routeOf(pathname: string): ApiRoute | null {
  if (pathname === "/api/config") return "config";
  if (pathname === "/api/tts") return "tts";
  if (pathname === "/api/transcribe") return "transcribe";
  return null;
}

/** Logs the provider status only — never the transcript, the customer name or the provider body. */
function upstreamFailure(provider: "fish" | "assemblyai", error: unknown): void {
  const status = error instanceof ProviderError ? error.status : 0;
  console.warn(`[api] ${provider} failed status=${status}`);
}

/**
 * Provider-agnostic API used by both `vite dev` and `vite preview`
 * (see server/viteApiPlugin.ts). Keys never leave this process.
 */
export async function handleApi(request: Request, env: ServerEnv): Promise<Response> {
  const { pathname } = new URL(request.url);
  const route = routeOf(pathname);
  if (!route) return json({ code: "not_found", error: "Route nahi mila." }, 404);

  const blocked = guardRequest(request, route, env);
  if (blocked) {
    return json(
      blocked.body,
      blocked.status,
      blocked.retryAfter ? { "retry-after": String(blocked.retryAfter) } : {},
    );
  }

  if (route === "config") return json(capabilities(env));

  if (route === "tts") {
    if (!env.FISH_API_KEY) {
      return json(
        { provider: "fish", code: "not_configured", error: "FISH_API_KEY set nahi hai — browser voice chalega." },
        503,
      );
    }

    let payload: { text?: unknown; voice?: unknown };
    try {
      payload = (await request.json()) as { text?: unknown; voice?: unknown };
    } catch {
      return json({ code: "bad_json", error: "JSON body padhi nahi gayi." }, 400);
    }

    const text = typeof payload.text === "string" ? payload.text.trim() : "";
    if (!text) return json({ code: "empty_text", error: "text khali hai." }, 400);
    if (text.length > MAX_TEXT_CHARS) {
      return json({ code: "text_too_long", error: `text ${MAX_TEXT_CHARS} characters se bada hai.` }, 413);
    }
    const voice = typeof payload.voice === "string" && payload.voice.trim() ? payload.voice.trim() : undefined;

    if (!ttsBudgetLeft(env, text.length)) {
      return json(
        { provider: "fish", code: "daily_cap", error: "Aaj ki AI voice limit puri ho gayi — browser voice chalega." },
        429,
      );
    }

    try {
      const audio = await fishTts(text, voice, env);
      chargeTts(text.length);
      return audio;
    } catch (error) {
      upstreamFailure("fish", error);
      return json(
        {
          provider: "fish",
          code: "tts_upstream",
          error: "Fish Audio se audio nahi aaya — browser voice chalega.",
        },
        502,
      );
    }
  }

  // route === "transcribe"
  if (!env.ASSEMBLYAI_API_KEY) {
    return json(
      {
        provider: "assemblyai",
        code: "not_configured",
        error: "ASSEMBLYAI_API_KEY set nahi hai — browser recognition chalega.",
      },
      503,
    );
  }

  const declared = Number(request.headers.get("content-length") ?? 0);
  if (declared > MAX_AUDIO_BYTES) {
    return json({ code: "audio_too_large", error: "Audio bahut bada hai." }, 413);
  }
  const audio = new Uint8Array(await request.arrayBuffer());
  if (audio.length === 0) return json({ code: "empty_audio", error: "Audio khali hai." }, 400);
  if (audio.length > MAX_AUDIO_BYTES) {
    return json({ code: "audio_too_large", error: "Audio bahut bada hai." }, 413);
  }

  if (!transcribeBudgetLeft(env)) {
    return json(
      {
        provider: "assemblyai",
        code: "daily_cap",
        error: "Aaj ki transcription limit puri ho gayi — type karke likhiye.",
      },
      429,
    );
  }

  try {
    const text = await assemblyTranscribe(audio, env);
    chargeTranscribe();
    return json({ text });
  } catch (error) {
    upstreamFailure("assemblyai", error);
    return json(
      {
        provider: "assemblyai",
        code: "asr_upstream",
        error: "AssemblyAI se jawab nahi aaya — type karke likh sakte hain.",
      },
      502,
    );
  }
}
