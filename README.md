# Currently live in https://bolokhata-sigma.vercel.app (DEMO ONLY)
# BoloKhata self hosting guide (Fully functional)
# Android app not yet released

**Bolo, likh do.** A voice-first udhaar khaata (credit ledger) and restock assistant for
neighbourhood kirana shopkeepers and street vendors. Speak Hinglish at the counter and the
entry is written, totalled and read back — no typing during the rush.

Built from the BoloKhata pitch deck. The ledger is local-first and works with **no keys at all**;
natural voices and hosted speech-to-text are an optional upgrade.

| Layer | Default (no keys) | With keys |
| --- | --- | --- |
| Speech out | `speechSynthesis` (`hi-IN`) | **Fish Audio** TTS through `/api/tts` |
| Speech in | Web Speech API (`hi-IN`) | Web Speech, or **AssemblyAI** through `/api/transcribe` |
| Understanding | Deterministic rule parser | rules first, LLM fallback (not built yet) |
| Storage, reminders | `localStorage`, `wa.me` links | unchanged |

## Run it

```bash
bun install
cp .env.example .env   # optional: add FISH_API_KEY / ASSEMBLYAI_API_KEY
bun run dev            # http://127.0.0.1:5173
bun run build          # typecheck + production build
bun run preview        # serve dist/ + the same /api routes on http://127.0.0.1:4173
bun run typecheck      # types only
```

Node 20+ or Bun 1.1+. `vite dev` and `vite preview` both mount the voice API from
`server/viteApiPlugin.ts`, so there is no second process to start locally.

### Share a preview through a tunnel

```bash
bun run dev &
cloudflared tunnel --url http://127.0.0.1:5173
```

`vite.config.ts` already allows `*.trycloudflare.com` in `server.allowedHosts` and
`preview.allowedHosts`; other tunnel hosts must be added there or Vite answers
`403 Blocked request`. A quick tunnel is **public** — anyone with the link reaches the app, and
each visitor gets their own seeded ledger in their own browser storage. HTTPS from the tunnel is
also what lets the microphone work off-device.

## AI voice: Fish Audio + AssemblyAI

Both providers sit behind a tiny same-origin API, so no key ever reaches the browser.

| Route | Body | Returns |
| --- | --- | --- |
| `GET /api/config` | — | `{ tts: "fish" \| null, asr: "assemblyai" \| null, ttsModel, asrLanguage }` |
| `POST /api/tts` | `{ text, voice? }` | `audio/mpeg` stream |
| `POST /api/transcribe` | raw audio bytes (`audio/webm`) | `{ text }` |

The browser asks `/api/config` once. If `tts` is null it never calls `/api/tts` and uses
`speechSynthesis`; if a Fish request fails mid-run it falls back to the browser voice too.
Same for transcription: without `ASSEMBLYAI_API_KEY` the mic uses Web Speech.

### API guards

`server/guard.ts` runs before every route:

- **Same-origin only.** A request is trusted when the browser marks it
  `Sec-Fetch-Site: same-origin`, when its `Origin` is this app's origin (or an entry in
  `ALLOWED_ORIGINS`), or when it carries `x-api-token: $API_TOKEN`. A bare `curl` gets `403`, so a
  copied URL cannot spend your Fish or AssemblyAI balance.
- **Per-IP rate limits per minute:** 20 `/api/tts`, 12 `/api/transcribe`, 60 `/api/config`, answered
  with `429` and `Retry-After`. The IP comes from `cf-connecting-ip` or the first `x-forwarded-for`
  hop, so it still works behind the tunnel.
- **Daily caps:** 40,000 TTS characters and 200 transcriptions (`API_MAX_TTS_CHARS_PER_DAY`,
  `API_MAX_TRANSCRIBE_PER_DAY`), charged only on success.
- **Shape checks:** method, `Content-Type`, 600-character text ceiling, 12 MB audio ceiling.
- **No provider detail leaks.** Upstream failures return a generic Hinglish message plus a code;
  the provider status is logged, the transcript and customer names never are.

Two honest limits. The token is for scripts only — a human who opens a public tunnel URL *is*
same-origin, so live keys behind a public tunnel can still be spent by a visitor; don't do that
without auth. And the counters live in the process: they reset on restart and are not shared
between instances. A production deployment needs auth, edge rate limiting and a durable budget.

### Fish Audio (speech out)

```bash
FISH_API_KEY=...
FISH_MODEL=s2.1-pro-free   # free dev tier; s2.1-pro for production
FISH_VOICE_ID=             # optional reference_id of a saved voice
```

The proxy calls `POST https://api.fish.audio/v1/tts` with `Authorization: Bearer`, a `model`
**header** (not a body field) and `{ text, format: "mp3", reference_id? }`. `s2.1-pro-free` works
on a new account before credit is added; `s2.1-pro` is the paid production model. Fish reads
Hinglish text directly — you do not need to transliterate to Devanagari — but the default voice
is not tuned for an Indian counter, so pick a Hindi-capable voice from the voice library and put
its `reference_id` in `FISH_VOICE_ID`. Pricing is per UTF-8 byte, so short cached confirmations
are cheap; verify current rates on `fish.audio` before promising a price.

Reply strings are short and repeat all day, which makes a small audio cache the obvious next
optimisation (hash `text + voice`, keep blobs in IndexedDB).

### AssemblyAI (speech in)

```bash
ASSEMBLYAI_API_KEY=...
ASSEMBLYAI_LANGUAGE=hi     # en for Indian English, bn for Bengali
ASSEMBLYAI_MODEL=          # optional, e.g. universal
```

`server/assembly.ts` uploads the clip to `/v2/upload`, submits `/v2/transcript` with
`language_code`, then polls every 800 ms for up to 60 s. That is a **batch** flow: expect roughly
1–3 s after the shopkeeper stops talking, versus the instant streaming of Web Speech.

Which engine the mic uses is a public, build-time choice:

| `VITE_ASR_PROVIDER` | Behaviour |
| --- | --- |
| `auto` (default) | Web Speech when available, AssemblyAI when the browser has none |
| `browser` | Web Speech only |
| `assemblyai` | Record with `MediaRecorder`, transcribe with AssemblyAI — useful when Hindi recognition in the browser is poor |

**Hands-free mode stays on Web Speech.** It needs a continuous recognizer; the batch provider
would only hear a sentence after the shopkeeper stops and presses stop. The UI disables the
hands-free switch when the browser has no recognizer.

Costs and latency notes: AssemblyAI bills per audio hour and Fish per byte — check both
dashboards before a pilot, since a busy counter speaks far more than a demo. Both providers see
the audio or text you send them, so a shop that wants nothing off-device should run with no keys
(the default).

## What you need to supply

| Variable | Where it goes | Purpose |
| --- | --- | --- |
| `FISH_API_KEY` | server env (`.env`, host dashboard, Worker secret) | Fish Audio TTS. Get it at `fish.audio/developers` |
| `FISH_MODEL` | server env | `s2.1-pro-free` (free tier) or `s2.1-pro` |
| `FISH_VOICE_ID` | server env | Optional Hindi/Hinglish voice model id |
| `ASSEMBLYAI_API_KEY` | server env | AssemblyAI transcription. Get it at `assemblyai.com/dashboard` |
| `ASSEMBLYAI_LANGUAGE` | server env | `hi` (default), `en`, `bn` |
| `VITE_ASR_PROVIDER` | build env (public) | `auto` / `browser` / `assemblyai` |
| `API_TOKEN` | server env | Optional token for scripts calling `/api/*`; browsers are trusted by origin |
| `ALLOWED_ORIGINS` | server env | Comma-separated extra browser origins allowed to call `/api/*` |
| `API_MAX_TTS_CHARS_PER_DAY`, `API_MAX_TRANSCRIBE_PER_DAY` | server env | Best-effort daily spend caps |
| `OPENAI_API_KEY` | server env | Only for the future model-assisted parser |

Never prefix a secret with `VITE_` — Vite inlines those into `dist/`. `.env` is git-ignored;
`.env.example` documents every name.

## What it does

- **One-sentence compound entries** — “Ramesh Sharma ke khaate mein 140 rupaye doodh aur chini
  likho, aur kal ke liye 2 peti Fortune oil mangwana hai” writes a credit entry *and* a restock
  line, then reads both back.
- **Self-correction** — “Sunita didi ka 200, nahi 250 rupaye jama kar lo” keeps only ₹250.
- **End-of-day queries** — “Aaj kis kis ka udhaar baaki hai?” reads pending balances; “Ramesh
  Sharma ka hisaab bhej do” builds a one-tap WhatsApp reminder with a pre-filled Hinglish summary.
- **Clarification instead of guessing** — two customers named Ramesh, or a blurred “pandra / pachas”,
  and it asks aloud rather than writing a wrong number.
- **Bill-level memory** — every udhaar is a bill on the customer's graph, so a payment marks the actual outstanding bills as paid
  instead of adding an unrelated entry. Partly paid bills show `₹150 paid · ₹150 baaki`, and history is never rewritten.
- **Voice undo** — “Galti ho gayi, pichla hatao”, plus a 10-second Undo button above the talk control after every write.
- **Hands-free rush mode** — continuous listening gated by a retail action verb, so bargaining and
  traffic chatter never become entries.
- **High-contrast ledger** — large balances readable from arm's length, per-customer entry history,
  restock list, and today's totals.
- **Calm, modern UI** — near-white surfaces, one green accent, oversized circular talk control, and
  a docked composer that stays in reach while the ledger scrolls.

Quick-tap chips and a typed fallback cover phones where speech recognition is unavailable.

## Architecture

| Layer | Choice | Notes |
| --- | --- | --- |
| Speech in | Web Speech API (`hi-IN`) or AssemblyAI (`src/lib/speech.ts`, `server/assembly.ts`) | Batch fallback needs network; hands-free is Web Speech only |
| Speech out | Fish Audio (`server/fish.ts`) with `speechSynthesis` fallback (`src/lib/speech.ts`) | Key stays server-side; browser voice is the offline path |
| Voice proxy | `server/api.ts` + `server/viteApiPlugin.ts` | Serves `/api/*` in dev and preview; reuse in a Worker to deploy |
| Intent parsing | `src/lib/parser.ts` | Deterministic Hinglish/Hindi/Bengali command grammar |
| Data model | **Memory graph**, `src/lib/graph.ts` | Customer hub → credit/payment nodes, allocations as edges |
| Number & unit normalisation | `src/lib/numbers.ts` | Devanagari/Bengali digits, `dhai sau` → 250, `dedh kilo` → 1.5, `peti`/`basta`/`pao` |
| Storage | `localStorage` (`bolokhata.graph.v1`) via `src/lib/store.ts` | Offline-first; migrates the old flat ledger on first load |
| Reminders | `wa.me` deep links | No WhatsApp Business API account needed |
| UI | React + Vite, no runtime deps beyond React | Installable PWA (`public/manifest.webmanifest`); black/white/green system in `src/styles.css` |

`src/lib/parser.ts` returns typed commands (`log`, `restock`, `query`, `undo`, `clarify`,
`ignored`) and holds the disambiguation state machine; `src/App.tsx` executes them, speaks the
confirmation and logs the exchange. `src/lib/voice.ts` is the only browser code that talks to
`/api/*`.

## Memory graph

A flat transaction list answers “what happened”, not “what is still owed, and which bill paid it”.
BoloKhata keeps a small relationship graph per shop instead:

```
Ramesh Sharma (customer node)
├── credit  ₹300  26 Nov  items: Atta 5 kilo
│     └── allocation ₹150 ◄── payment ₹150 (29 Nov)   →  status: partial, ₹150 baaki
├── credit  ₹350  29 Nov  items: Tel 1 litre          →  status: open
└── payment ₹500  29 Nov  ──► clears ₹150 + ₹350      →  both bills now paid, history kept
```

**Rules the engine enforces (`src/lib/graph.ts`, pure functions):**

- **Payments allocate, they never overwrite.** A payment walks the customer's unsettled credits
  oldest-first and writes an `allocation` edge (amount + timestamp) on both the credit and the
  payment. Nothing is deleted, so every rupee is traceable for auditing.
- **Status is derived, not stored.** `open`, `partial`, `paid` come from
  `creditPaid()` / `creditStatus()`; the balance is the sum of remaining amounts.
- **Overpayment becomes an advance.** An unallocated payment stays on the graph and is applied
  automatically to the customer's next bill, so no money is lost or double-counted.
- **Only the allocation date changes meaning.** A credit keeps its original amount, items, date and
  source; settlements are additive edges.
- **Migration is lossless.** The old `bolokhata.ledger.v1` flat ledger is replayed in chronological
  order on first load: credits become nodes, `jama` rows become payments and are allocated the same
  way, then the legacy key is removed.
- **Undo is graph-level.** The 10-second undo restores the previous graph snapshot rather than
  computing an inverse operation.

This is the app's data layer; `src/lib/store.ts` only persists and announces changes. Because the
engine is isomorphic TypeScript with no browser APIs, the same functions can run inside the API
Worker when the shop moves to a shared database (`GET /api/graph`, writes through `addCredit` /
`addPayment`, persisted in D1) without changing the graph semantics.

## Model-assisted parsing (planned)

The rule parser is not a placeholder. It is free, offline, sub-millisecond, and cannot invent an
amount. A model should rescue the sentences it drops, not replace it:

```
mic → Web Speech / AssemblyAI → parseCommands()
                                  ├─ log / restock / query / undo / clarify → execute
                                  └─ ignored  ──► POST /api/parse ──► JSON command
                                                  └─ invalid / low confidence → ask aloud
```

Contract — return exactly the app's `Command` union, one object:

```json
{
  "type": "log",
  "direction": "udhaar",
  "customerName": "Ramesh Sharma",
  "amount": 140,
  "items": ["Doodh", "Chini"],
  "corrected": false
}
```

Rules that matter with money: `response_format: json_schema`, `temperature: 0`, and **the amount
must already appear in the transcript** — normalise it with `findNumbers()` and discard the
answer if it does not. No model arithmetic. Re-run `matchCustomers()` on the returned name so a
hallucinated name cannot create a ghost khata. Time out at ~1.5 s and fall through to the spoken
clarification.

## Voice examples

| Say | Result |
| --- | --- |
| “Ramesh Sharma ke khaate mein 140 rupaye doodh aur chini likho” | Udhaar ₹140 with items, new total read back |
| “Sunita didi ka 200 nahi 250 jama kar do” | Only ₹250 settled, remaining balance spoken |
| “Kal ke liye 2 peti Fortune oil mangwana hai” | Restock line: 2 peti Fortune Oil |
| “Ramesh Sharma ka hisaab bhej do” | WhatsApp reminder link with the ledger summary |
| “Galti ho gayi, pichla hatao” | Last write rolled back |

Demo data (six customers, a restock list) is seeded on first launch so the flows can be tried
immediately. Clearing site storage resets it.

## Deploying

`dist/` is static, but `/api/*` is not: `vite preview` runs the proxy locally only. To deploy with
Fish Audio or AssemblyAI you need something that executes the handlers — `server/api.ts` is
Web-standard `Request → Response`, so a Cloudflare Worker is a thin wrapper:

```ts
import { handleApi } from "./server/api";
export default { fetch: (request: Request, env: Env) => handleApi(request, env) };
```

Put the keys in the host's secret store, keep the static site on the same origin, and rate-limit
per IP at the edge as well — the in-process guards are a backstop, not a quota system. Without a
Worker, deploy the static build and the app runs in browser-voice-only mode.

## Repository status

In place: Vite + React + TypeScript app, the Fish/AssemblyAI proxy, `.gitignore`,
`.env.example`, an **MIT `LICENSE`**, GitHub Actions CI (`.github/workflows/ci.yml` — install,
typecheck, build).

Still needed:

- [ ] **Commit the removal of `node_modules/` and `dist/` from git.** They were tracked before
      `.gitignore` existed; `git rm -r --cached node_modules dist` is already staged. The old blobs
      remain in history until a rewrite, which is worth doing while the repo is young.
- [ ] **A service worker.** The manifest makes the app installable but nothing is cached, so it is
      not actually offline-first yet (`vite-plugin-pwa`).
- [ ] **Tests.** `vitest` over `src/lib/parser.ts`, `numbers.ts`, and the `/api` handlers.
- [ ] **Audio cache** for repeated TTS replies.
- [ ] **Real auth** (a shop PIN, or Sign in with Freebuff) before any public deployment that holds
      API keys — same-origin checks stop other websites, not a visitor.
- [ ] Screenshots or a demo clip, `CONTRIBUTING.md`, issue templates, Dependabot.
- [ ] Tag `v0.1.0`.

## Contributors

Built by the BoloKhata team:

| GitHub | |
| -- | --- |
| [Lakhshin CP](https://github.com/pixelcorp-dev) |
| [Priyanshu](https://github.com/priy7nshu) |
| [Prabeen Mallick](https://github.com/audejanal-cyber) |
| [Arna Nandi](https://github.com/Arna07Nandi) |
| [Shibendu](https://github.com/Shibendu-Bhowmik) |

Issues and pull requests are welcome. Please run `bun run typecheck && bun run build` before opening a PR.

## Privacy & security

- With no keys, nothing leaves the device except the browser's own speech recognition.
- With keys, spoken confirmations go to Fish Audio and clips go to AssemblyAI. Say so in a privacy
  note, keep request logs off, and offer the local-only mode.
- The ledger — names, amounts, phone numbers — sits unencrypted in `localStorage`. A shared counter
  device needs a PIN lock before launch; any hosted sync needs real auth and per-shop isolation.
- WhatsApp reminders open a public `wa.me` URL with the message in the query string.
- Customer data falls under India's DPDP Act 2023 — collect the minimum and allow deletion.
- Policy text: [`PRIVACY.md`](PRIVACY.md) and [`TERMS.md`](TERMS.md), mirrored in the app under
  **Privacy / Terms / Data safety** (first-run screen and the app footer). These are plain-language
  documents, not legal advice; have a lawyer review them before a commercial launch, and replace the
  GitHub-issues contact with a real address once you have one.

## Limitations

- Web Speech recognition depends on the browser (Chromium on Android is the target); Firefox and
  some desktop builds fall back to typing or to AssemblyAI.
- AssemblyAI transcription is batch, so push-to-talk replies land a second or two later, and
  hands-free mode cannot use it.
- Fish Audio's default voice is not an Indian shopkeeper voice; set `FISH_VOICE_ID` for a credible
  demo. Hindi quality varies by voice model.
- The parser is rule-based and tuned to the phrasings above; unusual word orders need the typed
  fallback or a clarifying answer.
- No model-assisted parsing ships yet — `/api/parse` does not exist.
