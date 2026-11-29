import type { ServerEnv } from "./env";
import { UPSTREAM_TIMEOUT } from "./guard";
import { ProviderError } from "./providerError";

const ENDPOINT = "https://api.fish.audio/v1/tts";

/**
 * Fish Audio text-to-speech.
 * Docs: https://docs.fish.audio/api-reference/endpoint/openapi-v1/text-to-speech
 * `model` is a header, not a body field. `s2.1-pro-free` works on a new account
 * before any credit is added.
 */
export async function fishTts(text: string, voice: string | undefined, env: ServerEnv): Promise<Response> {
  const apiKey = env.FISH_API_KEY;
  if (!apiKey) throw new ProviderError("fish", 0, "FISH_API_KEY set nahi hai.");

  const reference = voice || env.FISH_VOICE_ID;
  const upstream = await fetch(ENDPOINT, {
    method: "POST",
    headers: {
      authorization: `Bearer ${apiKey}`,
      "content-type": "application/json",
      model: env.FISH_MODEL || "s2.1-pro-free",
    },
    body: JSON.stringify({
      text,
      format: "mp3",
      ...(reference ? { reference_id: reference } : {}),
    }),
    signal: AbortSignal.timeout(UPSTREAM_TIMEOUT),
  });

  if (!upstream.ok) {
    const detail = await upstream.text().catch(() => "");
    throw new ProviderError(
      "fish",
      upstream.status,
      `Fish Audio ${upstream.status}: ${detail.slice(0, 240) || upstream.statusText}`,
    );
  }

  const contentType = upstream.headers.get("content-type") ?? "audio/mpeg";
  return new Response(upstream.body, {
    status: 200,
    headers: {
      "content-type": contentType,
      "cache-control": "no-store",
      "x-content-type-options": "nosniff",
      "x-voice-provider": "fish",
    },
  });
}
