# BoloKhata

**Bolo, likh do.** A voice-first udhaar khaata (credit ledger) and restock assistant for
neighbourhood kirana shopkeepers and street vendors. Speak Hinglish at the counter and the
entry is written, totalled and read back — no typing during the rush.

Built from the BoloKhata pitch deck: local-first, zero API key, no backend.

## Run it

```bash
bun install
bun run dev        # http://127.0.0.1:5173
bun run build      # typecheck + production build
```

## What it does

- **One-sentence compound entries** — “Ramesh Sharma ke khaate mein 140 rupaye doodh aur chini
  likho, aur kal ke liye 2 peti Fortune oil mangwana hai” writes a credit entry *and* a restock
  line, then reads both back.
- **Self-correction** — “Sunita didi ka 200, nahi 250 rupaye jama kar lo” keeps only ₹250.
- **End-of-day queries** — “Aaj kis kis ka udhaar baaki hai?” reads pending balances; “Ramesh
  Sharma ka hisaab bhej do” builds a one-tap WhatsApp reminder with pre-filled Hinglish summary.
- **Clarification instead of guessing** — two customers named Ramesh, or a blurred “pandra / pachas”,
  and it asks aloud rather than writing a wrong number.
- **Voice undo** — “Galti ho gayi, pichla hatao”, plus a 10-second floating Undo button after every write.
- **Hands-free rush mode** — continuous listening gated by a retail action verb, so bargaining and
  traffic chatter never become entries.
- **High-contrast ledger** — large balances readable from arm's length, per-customer entry history,
  restock list, and today's totals.

Quick-tap chips and a typed fallback cover phones where speech recognition is unavailable.

## Architecture

| Layer | Choice | Notes |
| --- | --- | --- |
| Speech in/out | Browser Web Speech API (`hi-IN`) + `speechSynthesis` | No key, no cost; degrades to type/tap |
| Intent parsing | `src/lib/parser.ts` | Deterministic Hinglish/Hindi/Bengali command grammar |
| Number & unit normalisation | `src/lib/numbers.ts` | Devanagari/Bengali digits, `dhai sau` → 250, `dedh kilo` → 1.5, `peti`/`basta`/`pao` units |
| Storage | `localStorage` via `src/lib/store.ts` | Offline-first; works with no network |
| Reminders | `wa.me` deep links | No WhatsApp Business API account needed |
| UI | React + Vite, no runtime dependencies beyond React | Installable PWA (`public/manifest.webmanifest`) |

`src/lib/parser.ts` returns typed commands (`log`, `restock`, `query`, `undo`, `clarify`,
`ignored`) and holds the disambiguation state machine; `src/App.tsx` executes them, speaks the
confirmation and logs the exchange.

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

## Limitations

- Speech recognition depends on the browser (Chromium on Android is the target); Firefox and some
  desktop builds fall back to typing.
- Recognition needs a network connection on most platforms even though the ledger itself does not.
- The parser is rule-based, tuned to the phrasings above; unusual word orders may need the typed
  fallback or a clarifying answer.
