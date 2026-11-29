import { useEffect, useMemo, useRef, useState } from "react";
import { Composer, type QuickChip } from "./components/Composer";
import { ExchangeLog, type Exchange, type ExchangeAction, type Tone } from "./components/Exchange";
import { Entries } from "./components/Entries";
import { Khaata } from "./components/Khaata";
import { Legal } from "./components/Legal";
import { Restock } from "./components/Restock";
import { Welcome } from "./components/Welcome";
import type { LegalTab } from "./lib/legal";
import {
  customerViews,
  ledgerStore,
  pendingTotal,
  todayTotals,
  useLedger,
  whatsappLink,
} from "./lib/store";
import {
  hasActionVerb,
  normalizeName,
  parseCommands,
  resolvePending,
  type Command,
  type PendingIntent,
} from "./lib/parser";
import { rupees } from "./lib/numbers";
import {
  recorderSupported,
  speak,
  stopSpeaking,
  speechSupported,
  useDictation,
} from "./lib/speech";
import { voiceConfig } from "./lib/voice";
import type { LedgerGraph } from "./types";

type Tab = "khaata" | "restock" | "entries";
type Source = "voice" | "tap";

const ONBOARD_KEY = "bolokhata.onboarded.v1";

function readOnboarded(): boolean {
  try {
    return localStorage.getItem(ONBOARD_KEY) === "1";
  } catch {
    return false;
  }
}

interface Result {
  reply: string;
  spoken: string;
  tone: Tone;
  action?: ExchangeAction;
}

const CHIPS: QuickChip[] = [
  {
    label: "Ramesh ko 140 udhaar",
    text: "Ramesh Sharma ke khaate mein 140 rupaye doodh aur chini likho",
  },
  { label: "Sunita 200 nahi 250", text: "Sunita didi ka 200 nahi 250 rupaye jama kar lo" },
  { label: "2 peti oil mangwana", text: "Kal ke liye 2 peti Fortune oil mangwana hai" },
  { label: "Kaun baaki hai?", text: "Aaj kis kis ka udhaar baaki hai" },
  { label: "Galti — undo", text: "Galti ho gayi, pichla hatao" },
];

const TABS: { id: Tab; label: string }[] = [
  { id: "khaata", label: "Khaata" },
  { id: "restock", label: "Restock" },
  { id: "entries", label: "Entries" },
];

function balanceByLooseName(graph: LedgerGraph, name: string) {
  const target = normalizeName(name);
  if (!target) return null;
  const all = customerViews(graph);
  return (
    all.find((b) => normalizeName(b.customer.name) === target) ??
    all.find((b) => normalizeName(b.customer.name).startsWith(target)) ??
    all.find((b) => normalizeName(b.customer.name).includes(target)) ??
    null
  );
}

function App() {
  const snapshot = useLedger();
  const graph = snapshot.graph;

  const balances = useMemo(() => customerViews(graph), [graph]);
  const totals = useMemo(() => todayTotals(graph), [graph]);
  const due = useMemo(() => pendingTotal(graph), [graph]);
  const dueCount = balances.filter((b) => b.balance > 0).length;
  const moneyToday = totals.jama + totals.udhaar;
  const jamaShare = moneyToday > 0 ? Math.round((totals.jama / moneyToday) * 100) : 0;

  const [tab, setTab] = useState<Tab>("khaata");
  const [handsFree, setHandsFree] = useState(false);
  const [onboarded, setOnboarded] = useState(readOnboarded);
  const [legal, setLegal] = useState<LegalTab | null>(null);
  const [exchanges, setExchanges] = useState<Exchange[]>([]);
  const [pending, setPending] = useState<PendingIntent | null>(null);
  const [remoteAsr, setRemoteAsr] = useState(false);
  const [, tick] = useState(0);

  const exchangeId = useRef(0);
  const handsFreeRef = useRef(false);
  const pendingRef = useRef<PendingIntent | null>(null);
  const handleRef = useRef<(text: string, source: Source) => void>(() => {});

  const dictation = useDictation({
    onFinal: (text) => handleRef.current(text, "voice"),
  });


  // AssemblyAI is only usable if the proxy has a key; the browser recognizer always is.
  useEffect(() => {
    void voiceConfig().then((config) => setRemoteAsr(Boolean(config.asr)));
  }, []);

  const micAvailable = speechSupported() || (remoteAsr && recorderSupported());

  function updatePending(next: PendingIntent | null) {
    pendingRef.current = next;
    setPending(next);
  }

  function record(you: string, result: Result) {
    exchangeId.current += 1;
    const entry: Exchange = {
      id: exchangeId.current,
      you,
      reply: result.reply,
      tone: result.tone,
      action: result.action,
    };
    setExchanges((prev) => [entry, ...prev].slice(0, 3));
  }

  function announce(text: string) {
    if (!text) return;
    dictation.pause();
    speak(text, () => {
      if (handsFreeRef.current) dictation.resume();
    });
  }

  function runCommand(cmd: Command): Result | null {
    switch (cmd.type) {
      case "log": {
        const name = cmd.customerName;
        if (!name) {
          return {
            reply: "Kiska khaata? Naam boliye — jaise “Ramesh Sharma ke khaate mein 140”.",
            spoken: "Kiska khaata? Naam boliye.",
            tone: "warn",
          };
        }
        const correction = cmd.corrected ? "Correction pakdi. " : "";

        if (cmd.direction === "udhaar") {
          const result = ledgerStore.addUdhaar(name, cmd.amount, cmd.items);
          const items = cmd.items.length ? ` — ${cmd.items.join(", ")}` : "";
          const advance =
            result.appliedFromAdvance > 0
              ? ` ${rupees(result.appliedFromAdvance)} pehle ke jama se adjust ho gaya.`
              : "";
          const reply = `${correction}${name} ke khaate mein ${rupees(cmd.amount)} jud gaya${items}. Ab ${rupees(result.balance)} baaki hai.${advance}`;
          return { reply, spoken: reply, tone: "ok" };
        }

        const jama = ledgerStore.addJama(name, cmd.amount);
        const cleared = jama.cleared.length
          ? `${jama.cleared.length} purana bill clear ho gaya. `
          : "";
        const advance =
          jama.leftover > 0 ? `${rupees(jama.leftover)} advance jama hai. ` : "";
        const reply = `${correction}${name} ke ${rupees(cmd.amount)} jama ho gaye. ${cleared}Ab ${rupees(jama.balance)} baaki hai. ${advance}`
          .replace(/\s+/g, " ")
          .trim();
        return { reply, spoken: reply, tone: "ok" };
      }

      case "restock": {
        ledgerStore.addRestock(cmd.name, cmd.qty, cmd.unit);
        const reply = `${cmd.qty} ${cmd.unit} ${cmd.name} kal ki restock list mein daal diya.`;
        return {
          reply,
          spoken: reply,
          tone: "ok",
          action: { label: "Restock list dekho", onClick: () => setTab("restock") },
        };
      }

      case "query": {
        const current = ledgerStore.getSnapshot().graph;
        const found = cmd.customerName ? balanceByLooseName(current, cmd.customerName) : null;

        if (cmd.customerName && !found) {
          return {
            reply: `“${cmd.customerName}” naam ka koi khaata nahi mila. Naam dobara boliye.`,
            spoken: `${cmd.customerName} naam ka khaata nahi mila.`,
            tone: "warn",
          };
        }

        if (found) {
          if (found.balance <= 0) {
            const reply = `${found.customer.name} ka khaata clear hai — kuch baaki nahi.`;
            return { reply, spoken: reply, tone: "ok" };
          }
          return {
            reply: `${found.customer.name} ka ${rupees(found.balance)} baaki hai. WhatsApp reminder taiyaar hai.`,
            spoken: `${found.customer.name} ka ${rupees(found.balance)} baaki hai.`,
            tone: "ok",
            action: { label: "WhatsApp reminder bhejo", href: whatsappLink(found) },
          };
        }

        const pendingList = customerViews(current).filter((b) => b.balance > 0);
        if (pendingList.length === 0) {
          const reply = "Sab clear hai — kisi ka udhaar baaki nahi.";
          return { reply, spoken: reply, tone: "ok" };
        }
        const total = pendingList.reduce((sum, b) => sum + b.balance, 0);
        const top = pendingList
          .slice(0, 3)
          .map((b) => `${b.customer.name} ${rupees(b.balance)}`)
          .join(", ");
        const reply = `${pendingList.length} logon ka udhaar baaki hai, total ${rupees(total)}. ${top}${
          pendingList.length > 3 ? " aur baaki." : ""
        }`;
        return {
          reply,
          spoken: `${pendingList.length} logon ka udhaar baaki hai, total ${rupees(total)}.`,
          tone: "ok",
          action: { label: "Pura khaata kholo", onClick: () => setTab("khaata") },
        };
      }

      case "undo": {
        const undone = ledgerStore.undo();
        const reply = undone
          ? `Pichli entry hata di gayi — ${undone.label}.`
          : "Hatane ke liye koi pichli entry nahi hai.";
        return { reply, spoken: reply, tone: undone ? "ok" : "warn" };
      }

      case "clarify":
        updatePending(cmd.pending);
        return { reply: cmd.question, spoken: cmd.question, tone: "ask" };

      case "ignored":
        return { reply: cmd.reason, spoken: "", tone: "warn" };
    }
  }

  function handleInput(raw: string, source: Source) {
    const text = raw.trim();
    if (!text) return;
    const current = ledgerStore.getSnapshot().graph;

    const waiting = pendingRef.current;
    if (waiting) {
      const resolved = resolvePending(waiting, text, current.customers);
      if (resolved) {
        updatePending(null);
        const result = runCommand(resolved);
        if (result) {
          record(text, result);
          announce(result.spoken);
        }
        return;
      }
      if (!hasActionVerb(text)) {
        const ask =
          waiting.kind === "customer"
            ? `${waiting.candidates.join(" ya ")}? Kaun sa?`
            : `${waiting.candidates.join(" ya ")}? Kaun si rakam?`;
        const reply = `Samajh nahi aaya. ${ask}`;
        record(text, { reply, spoken: ask, tone: "ask" });
        announce(ask);
        return;
      }
      updatePending(null);
    }

    const commands = parseCommands(text, current.customers, {
      requireVerb: source === "voice" && handsFreeRef.current,
    });

    const replies: string[] = [];
    const spokenParts: string[] = [];
    let tone: Tone = "ok";
    let action: ExchangeAction | undefined;

    for (const cmd of commands) {
      const result = runCommand(cmd);
      if (!result) continue;
      replies.push(result.reply);
      if (result.spoken) spokenParts.push(result.spoken);
      if (result.action) action = result.action;
      if (result.tone !== "ok") tone = result.tone;
    }

    if (replies.length === 0) return;
    record(text, { reply: replies.join(" "), spoken: "", tone, action });
    announce(spokenParts.join(" "));
  }

  handleRef.current = handleInput;

  useEffect(() => {
    if (!snapshot.undoUntil) return;
    const id = window.setInterval(() => tick((v) => v + 1), 250);
    return () => window.clearInterval(id);
  }, [snapshot.undoUntil]);

  const undoLeft = snapshot.undoUntil
    ? Math.max(0, Math.ceil((snapshot.undoUntil - Date.now()) / 1000))
    : 0;

  function toggleTalk() {
    if (dictation.listening) {
      dictation.stop();
      return;
    }
    stopSpeaking();
    if (handsFreeRef.current) {
      handsFreeRef.current = false;
      setHandsFree(false);
    }
    dictation.start(false);
  }

  function changeHandsFree(value: boolean) {
    handsFreeRef.current = value;
    setHandsFree(value);
    if (value) {
      stopSpeaking();
      dictation.start(true);
    } else {
      dictation.stop();
    }
  }

  function startApp() {
    try {
      localStorage.setItem(ONBOARD_KEY, "1");
    } catch {
      // Private mode: the screen just won't persist across reloads.
    }
    setOnboarded(true);
  }

  if (!onboarded) {
    return (
      <>
        <Welcome onStart={startApp} onLegal={setLegal} />
        <Legal tab={legal} onChange={setLegal} />
      </>
    );
  }

  return (
    <div className={`app ${dictation.listening ? "is-listening" : ""}`}>
      <header className="topbar">
        <div className="brand">
          <span className="brand-mark" aria-hidden="true">
            <span className="brand-dot" />
            <span className="brand-bars">
              <i />
              <i />
              <i />
            </span>
          </span>
          <span className="brand-text">
            <span className="brand-name">BoloKhata</span>
            <span className="brand-tag">Bolo, likh do.</span>
          </span>
        </div>
        <span className={`mic-chip ${dictation.listening ? "is-live" : ""}`}>
          <span className="mic-dot" aria-hidden="true" />
          {!micAvailable
            ? "Type mode"
            : dictation.listening
              ? handsFree
                ? "Hands-free sun raha"
                : "Sun raha hoon"
              : "Mic taiyaar"}
        </span>
      </header>

      <main className="app-main">
        <section className="stats" aria-label="Aaj ka hisaab">
          <div className="stat stat--due">
            <span className="stat-label">Udhaar baaki</span>
            <strong className="stat-value">{rupees(due)}</strong>
            <span className="stat-note">{dueCount} customer</span>
          </div>
          <div className="stat">
            <span className="stat-label">Aaj jama</span>
            <strong className="stat-value">{rupees(totals.jama)}</strong>
            <span className="stat-note">{totals.count} entry aaj</span>
            <span className="stat-meter" aria-hidden="true">
              <i style={{ width: `${jamaShare}%` }} />
            </span>
          </div>
        </section>

        <ExchangeLog items={exchanges} />

        <nav className="tabs" role="tablist" aria-label="BoloKhata sections">
          {TABS.map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={tab === item.id}
              className={`tab ${tab === item.id ? "is-active" : ""}`}
              onClick={() => setTab(item.id)}
            >
              <TabIcon name={item.id} />
              {item.label}
              {item.id === "restock" && graph.restock.some((r) => !r.done) ? (
                <span className="tab-badge">{graph.restock.filter((r) => !r.done).length}</span>
              ) : null}
            </button>
          ))}
        </nav>

        {tab === "khaata" ? <Khaata views={balances} /> : null}
        {tab === "restock" ? (
          <Restock items={graph.restock} onToggle={(id) => ledgerStore.toggleRestock(id)} />
        ) : null}
        {tab === "entries" ? <Entries graph={graph} /> : null}

        <p className="offline-note">
          Sab kuch isi phone mein save hota hai — market mein net ho ya na ho, khaata chalta rahega.
        </p>

        <footer className="app-foot">
          <nav aria-label="Legal">
            <button type="button" onClick={() => setLegal("privacy")}>
              Privacy
            </button>
            <button type="button" onClick={() => setLegal("terms")}>
              Terms
            </button>
            <button type="button" onClick={() => setLegal("safety")}>
              Data safety
            </button>
          </nav>
          <p>Hisaab likhne ka tool — financial yaa legal advice nahi.</p>
        </footer>
      </main>

      <Composer
        listening={dictation.listening}
        interim={dictation.interim}
        handsFree={handsFree}
        supported={micAvailable}
        handsFreeSupported={speechSupported()}
        busy={dictation.busy}
        error={dictation.error}
        pendingQuestion={pending ? `${pending.candidates.join(" ya ")}?` : null}
        chips={CHIPS}
        undo={
          undoLeft > 0
            ? {
                seconds: undoLeft,
                onUndo: () => {
                  const undone = ledgerStore.undo();
                  if (undone) announce("Pichli entry hata di gayi.");
                },
              }
            : null
        }
        onTalk={toggleTalk}
        onHandsFree={changeHandsFree}
        onSubmitText={(text) => handleInput(text, "tap")}
        onCancelPending={() => updatePending(null)}
      />

      <Legal tab={legal} onChange={setLegal} />
    </div>
  );
}

function TabIcon({ name }: { name: Tab }) {
  if (name === "khaata") {
    return (
      <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" focusable="false">
        <path
          d="M5 4.5A2.5 2.5 0 0 1 7.5 2H19v17H7.5A2.5 2.5 0 0 0 5 21.5z"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinejoin="round"
        />
        <path d="M5 18.5h14" fill="none" stroke="currentColor" strokeWidth="1.7" />
      </svg>
    );
  }
  if (name === "restock") {
    return (
      <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" focusable="false">
        <path
          d="M3.5 7.5 12 3l8.5 4.5V17L12 21l-8.5-4V7.5Z"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinejoin="round"
        />
        <path d="M3.5 7.5 12 12l8.5-4.5M12 12v9" fill="none" stroke="currentColor" strokeWidth="1.7" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" focusable="false">
      <path d="M5 6h14M5 12h14M5 18h9" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
      <circle cx="18.5" cy="18" r="1.6" fill="currentColor" />
    </svg>
  );
}

export default App;
