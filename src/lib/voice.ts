/**
 * Client for the local voice proxy (/api/config, /api/tts, /api/transcribe).
 * Only provider *names* reach the browser — keys stay in the server process.
 */

export type TtsProvider = "fish" | null;
export type AsrProvider = "assemblyai" | null;
export type AsrPreference = "auto" | "browser" | "assemblyai";

export interface VoiceConfig {
  tts: TtsProvider;
  asr: AsrProvider;
  ttsModel?: string;
  asrLanguage?: string;
}

const NONE: VoiceConfig = { tts: null, asr: null };

/** A hung provider request must not leave the mic paused forever. */
function timeout(ms: number): AbortSignal {
  const controller = new AbortController();
  setTimeout(() => controller.abort(), ms);
  return controller.signal;
}

let cached: VoiceConfig | null = null;
let cachedAt = 0;
let pending: Promise<VoiceConfig> | null = null;

/** Re-ask the proxy periodically so adding a key does not require a page rewrite. */
const CACHE_TTL_MS = 60_000;

function normalize(value: unknown): VoiceConfig {
  if (!value || typeof value !== "object") return NONE;
  const raw = value as Partial<VoiceConfig>;
  return {
    tts: raw.tts === "fish" ? "fish" : null,
    asr: raw.asr === "assemblyai" ? "assemblyai" : null,
    ttsModel: typeof raw.ttsModel === "string" ? raw.ttsModel : undefined,
    asrLanguage: typeof raw.asrLanguage === "string" ? raw.asrLanguage : undefined,
  };
}

/** Cached capability lookup; resolves to "nothing configured" if the proxy is absent. */
export function voiceConfig(): Promise<VoiceConfig> {
  if (cached && Date.now() - cachedAt < CACHE_TTL_MS) return Promise.resolve(cached);
  if (!pending) {
    pending = fetch("/api/config", {
      headers: { accept: "application/json" },
      signal: timeout(4_000),
    })
      .then((response) => (response.ok ? response.json() : NONE))
      .then((value) => {
        cached = normalize(value);
        cachedAt = Date.now();
        return cached;
      })
      .catch(() => NONE)
      .finally(() => {
        pending = null;
      });
  }
  return pending;
}

/** `VITE_ASR_PROVIDER` is public and build-time: browser | assemblyai | auto. */
export function asrPreference(): AsrPreference {
  const raw = (import.meta.env.VITE_ASR_PROVIDER as string | undefined)?.trim().toLowerCase();
  return raw === "browser" || raw === "assemblyai" ? raw : "auto";
}

/** Fish Audio via the proxy. Returns null so the caller can fall back to speechSynthesis. */
export async function synthesizeSpeech(text: string): Promise<Blob | null> {
  const response = await fetch("/api/tts", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ text }),
    signal: timeout(20_000),
  });
  if (!response.ok) return null;
  const blob = await response.blob();
  return blob.size > 0 ? blob : null;
}

/** AssemblyAI via the proxy. Throws on failure so the caller can show a spoken error. */
export async function transcribeAudio(blob: Blob): Promise<string> {
  const response = await fetch("/api/transcribe", {
    method: "POST",
    headers: { "content-type": blob.type || "audio/webm" },
    body: blob,
    signal: timeout(90_000),
  });
  const data = (await response.json().catch(() => ({}))) as { text?: string; error?: string };
  if (!response.ok) throw new Error(data.error ?? `Transcribe fail (${response.status})`);
  return (data.text ?? "").trim();
}
