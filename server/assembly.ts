import type { ServerEnv } from "./env";
import { UPSTREAM_TIMEOUT } from "./guard";
import { ProviderError } from "./providerError";

const BASE = "https://api.assemblyai.com/v2";
const POLL_INTERVAL_MS = 800;
const POLL_TIMEOUT_MS = 60_000;

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

interface CreatedTranscript {
  id?: string;
  error?: string;
}

interface PolledTranscript {
  status?: "queued" | "processing" | "completed" | "error";
  text?: string | null;
  error?: string;
}

async function readJson<T>(response: Response): Promise<T> {
  try {
    return (await response.json()) as T;
  } catch {
    return {} as T;
  }
}

function failure(stage: string, response: Response, detail: string): ProviderError {
  return new ProviderError(
    "assemblyai",
    response.status,
    `AssemblyAI ${stage} ${response.status}: ${detail.slice(0, 240) || response.statusText}`,
  );
}

/**
 * AssemblyAI batch transcription for short push-to-talk clips.
 * Upload the bytes, submit a transcript, then poll until it completes.
 * Docs: https://www.assemblyai.com/docs/api-reference/transcripts/submit
 */
export async function assemblyTranscribe(audio: Uint8Array, env: ServerEnv): Promise<string> {
  const apiKey = env.ASSEMBLYAI_API_KEY;
  if (!apiKey) throw new ProviderError("assemblyai", 0, "ASSEMBLYAI_API_KEY set nahi hai.");
  const auth = { authorization: apiKey };
  const timeout = () => AbortSignal.timeout(UPSTREAM_TIMEOUT);

  const upload = await fetch(`${BASE}/upload`, {
    method: "POST",
    headers: { ...auth, "content-type": "application/octet-stream" },
    body: audio,
    signal: timeout(),
  });
  if (!upload.ok) throw failure("upload", upload, await upload.text().catch(() => ""));

  const { upload_url } = await readJson<{ upload_url?: string }>(upload);
  if (!upload_url) throw new ProviderError("assemblyai", 502, "AssemblyAI ne upload URL nahi diya.");

  const created = await fetch(`${BASE}/transcript`, {
    method: "POST",
    headers: { ...auth, "content-type": "application/json" },
    body: JSON.stringify({
      audio_url: upload_url,
      language_code: env.ASSEMBLYAI_LANGUAGE || "hi",
      punctuate: true,
      format_text: true,
      ...(env.ASSEMBLYAI_MODEL ? { speech_model: env.ASSEMBLYAI_MODEL } : {}),
    }),
    signal: timeout(),
  });
  if (!created.ok) throw failure("transcript", created, await created.text().catch(() => ""));

  const { id, error } = await readJson<CreatedTranscript>(created);
  if (!id) throw new ProviderError("assemblyai", 502, `Transcript id nahi mili. ${error ?? ""}`.trim());

  const deadline = Date.now() + POLL_TIMEOUT_MS;
  while (Date.now() < deadline) {
    await sleep(POLL_INTERVAL_MS);
    const poll = await fetch(`${BASE}/transcript/${id}`, { headers: auth, signal: timeout() });
    if (!poll.ok) throw failure("poll", poll, await poll.text().catch(() => ""));

    const data = await readJson<PolledTranscript>(poll);
    if (data.status === "completed") return (data.text ?? "").trim();
    if (data.status === "error") {
      throw new ProviderError("assemblyai", 502, `AssemblyAI: ${data.error ?? "transcription failed"}`);
    }
  }

  throw new ProviderError("assemblyai", 504, "AssemblyAI ne 60 second mein jawab nahi diya.");
}
