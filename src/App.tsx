import { useEffect, useMemo, useRef, useState } from "react";
import { Composer, type QuickChip } from "./components/Composer";
import { ExchangeLog, type Exchange, type ExchangeAction, type Tone } from "./components/Exchange";
import { Entries } from "./components/Entries";
import { Intro } from "./components/Intro";
import { Khaata } from "./components/Khaata";
import { Legal } from "./components/Legal";
import { Restock } from "./components/Restock";
import { Settings } from "./components/Settings";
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
import { joinOr, speechLang, t, useLang } from "./lib/i18n";
import { acceptConsent, consentCurrent, useVoiceReplies } from "./lib/settings";
import type { LedgerGraph } from "./types";

type Tab = "khaata" | "restock" | "entries";
type Source = "voice" | "tap";

const ONBOARD_KEY = "bolokhata.onboarded.v1";

function readOnboarded(): boolean {
  // A stored consent is required, so an old install (or a policy change) asks again.
  if (!consentCurrent()) return false;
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

const TABS: Tab[] = ["khaata", "restock", "entries"];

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
  const { lang } = useLang();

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
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [intro, setIntro] = useState(false);
  const [exchanges, setExchanges] = useState<Exchange[]>([]);
  const [pending, setPending] = useState<PendingIntent | null>(null);
  const [remoteAsr, setRemoteAsr] = useState(false);
  const [, tick] = useState(0);
  const voiceReplies = useVoiceReplies();

  const exchangeId = useRef(0);
  const handsFreeRef = useRef(false);
  const pendingRef = useRef<PendingIntent | null>(null);
  const handleRef = useRef<(text: string, source: Source) => void>(() => {});

  const dictation = useDictation({
    lang: speechLang(lang),
    onFinal: (text) => handleRef.current(text, "voice"),
  });

  // AssemblyAI is only usable if the proxy has a key; the browser recognizer always is.
  useEffect(() => {
    void voiceConfig().then((config) => setRemoteAsr(Boolean(config.asr)));
  }, []);

  const micAvailable = speechSupported() || (remoteAsr && recorderSupported());

  const chips: QuickChip[] = [
    {
      label: t("chips.udhaar"),
      text: "Ramesh Sharma ke khaate mein 140 rupaye doodh aur chini likho",
    },
    { label: t("chips.correction"), text: "Sunita didi ka 200 nahi 250 rupaye jama kar lo" },
    { label: t("chips.restock"), text: "Kal ke liye 2 peti Fortune oil mangwana hai" },
    { label: t("chips.pending"), text: "Aaj kis kis ka udhaar baaki hai" },
    { label: t("chips.undo"), text: "Galti ho gayi, pichla hatao" },
  ];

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
    if (!voiceReplies) return;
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
            reply: t("reply.needName"),
            spoken: t("reply.needNameShort"),
            tone: "warn",
          };
        }
        const correction = cmd.corrected ? t("reply.correction") : "";

        if (cmd.direction === "udhaar") {
          const result = ledgerStore.addUdhaar(name, cmd.amount, cmd.items);
          const items = cmd.items.length ? ` — ${cmd.items.join(", ")}` : "";
          const advance =
            result.appliedFromAdvance > 0
              ? t("reply.appliedAdvance", { amount: rupees(result.appliedFromAdvance) })
              : "";
          const balanceText =
            result.balance > 0
              ? t("reply.stillDue", { balance: rupees(result.balance) })
              : t("reply.allClear");
          const reply = `${correction}${t("reply.udhaar", {
            name,
            amount: rupees(cmd.amount),
            items,
            balanceText,
            advance,
          })}`;
          return { reply, spoken: reply, tone: "ok" };
        }

        const jama = ledgerStore.addJama(name, cmd.amount);
        const cleared = jama.cleared.length ? t("reply.cleared", { n: jama.cleared.length }) : "";
        const advance =
          jama.leftover > 0 ? t("reply.advanceLeft", { amount: rupees(jama.leftover) }) : "";
        const balanceText =
          jama.balance > 0
            ? t("reply.stillDue", { balance: rupees(jama.balance) })
            : t("reply.allClear");
        const reply = `${correction}${t("reply.jama", {
          name,
          amount: rupees(cmd.amount),
          cleared,
          balanceText,
          advance,
        })}`
          .replace(/\s+/g, " ")
          .trim();
        return { reply, spoken: reply, tone: "ok" };
      }

      case "restock": {
        ledgerStore.addRestock(cmd.name, cmd.qty, cmd.unit);
        const reply = t("reply.restock", { qty: cmd.qty, unit: cmd.unit, name: cmd.name });
        return {
          reply,
          spoken: reply,
          tone: "ok",
          action: { label: t("reply.restockAction"), onClick: () => setTab("restock") },
        };
      }

      case "query": {
        const current = ledgerStore.getSnapshot().graph;
        const found = cmd.customerName ? balanceByLooseName(current, cmd.customerName) : null;

        if (cmd.customerName && !found) {
          return {
            reply: t("reply.noCustomer", { name: cmd.customerName }),
            spoken: t("reply.noCustomerShort", { name: cmd.customerName }),
            tone: "warn",
          };
        }

        if (found) {
          if (found.balance <= 0) {
            const reply = t("reply.clearAccount", { name: found.customer.name });
            return { reply, spoken: reply, tone: "ok" };
          }
          return {
            reply: t("reply.dueAccount", {
              name: found.customer.name,
              amount: rupees(found.balance),
            }),
            spoken: t("reply.dueAccountShort", {
              name: found.customer.name,
              amount: rupees(found.balance),
            }),
            tone: "ok",
            action: { label: t("reply.whatsappAction"), href: whatsappLink(found) },
          };
        }

        const pendingList = customerViews(current).filter((b) => b.balance > 0);
        if (pendingList.length === 0) {
          const reply = t("reply.nothingPending");
          return { reply, spoken: reply, tone: "ok" };
        }
        const total = pendingList.reduce((sum, b) => sum + b.balance, 0);
        const top = pendingList
          .slice(0, 3)
          .map((b) => `${b.customer.name} ${rupees(b.balance)}`)
          .join(", ");
        const vars = {
          n: pendingList.length,
          total: rupees(total),
          top,
          more: pendingList.length > 3 ? t("reply.more") : "",
        };
        const reply = t("reply.pendingList", vars);
        const spoken = t("reply.pendingList", { ...vars, top: "", more: "" }).trim();
        return {
          reply,
          spoken,
          tone: "ok",
          action: { label: t("reply.openLedger"), onClick: () => setTab("khaata") },
        };
      }

      case "undo": {
        const undone = ledgerStore.undo();
        const reply = undone
          ? t("reply.undone", { label: undone.label })
          : t("reply.nothingToUndo");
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
        const names = joinOr(waiting.candidates.map(String));
        const ask =
          waiting.kind === "customer"
            ? t("reply.whichCustomer", { names })
            : t("reply.whichAmount", { names });
        const reply = `${t("reply.notUnderstood")} ${ask}`;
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
    const id = window.setInterval(() => {
      // Stop the countdown once the window is over instead of re-rendering forever.
      if (Date.now() >= snapshot.undoUntil) window.clearInterval(id);
      tick((v) => v + 1);
    }, 250);
    return () => window.clearInterval(id);
  }, [snapshot.undoUntil]);

  const undoLeft = snapshot.undoUntil
    ? Math.max(0, Math.ceil((snapshot.undoUntil - Date.now()) / 1000))
    : 0;

  function toggleTalk() {
    // The switch, the ref and the recognizer must always agree. Pressing talk
    // while hands-free is on used to stop the mic but leave the mode latched,
    // so the next spoken command was still filtered out as counter chatter.
    if (dictation.listening || handsFreeRef.current) {
      handsFreeRef.current = false;
      setHandsFree(false);
      dictation.stop();
      return;
    }
    stopSpeaking();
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
    acceptConsent();
    try {
      localStorage.setItem(ONBOARD_KEY, "1");
    } catch {
      // Private mode: the screen just won't persist across reloads.
    }
    setOnboarded(true);
  }

  function exportBackup() {
    const payload = {
      app: "BoloKhata",
      version: graph.version,
      exportedAt: new Date().toISOString(),
      graph,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `bolokhata-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    // Revoking straight away can cancel the download in some browsers.
    window.setTimeout(() => URL.revokeObjectURL(url), 1_000);
  }

  function clearAll() {
    if (!window.confirm(t("settings.clearConfirm"))) return;
    ledgerStore.clearAll();
    setSettingsOpen(false);
  }

  if (!onboarded) {
    return (
      <>
        {intro ? (
          <Intro
            onBack={() => setIntro(false)}
            onStart={() => setIntro(false)}
            onLegal={setLegal}
          />
        ) : (
          <Welcome onStart={startApp} onIntro={() => setIntro(true)} onLegal={setLegal} />
        )}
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
            <span className="brand-tag">{t("brand.tag")}</span>
          </span>
        </div>
        <div className="topbar-actions">
          <span className={`mic-chip ${dictation.listening ? "is-live" : ""}`}>
            <span className="mic-dot" aria-hidden="true" />
            {!micAvailable
              ? t("mic.type")
              : dictation.listening
                ? handsFree
                  ? t("mic.handsFree")
                  : t("mic.live")
                : t("mic.ready")}
          </span>
          <button
            type="button"
            className="icon-btn"
            onClick={() => setSettingsOpen(true)}
            aria-label={t("settings.open")}
          >
            <GearIcon />
          </button>
        </div>
      </header>

      <main className="app-main">
        <section className="stats" aria-label={t("app.statsAria")}>
          <div className="stat stat--due">
            <span className="stat-label">{t("stat.due")}</span>
            <strong className="stat-value">{rupees(due)}</strong>
            <span className="stat-note">{t("stat.customers", { n: dueCount })}</span>
          </div>
          <div className="stat stat--jama">
            <span className="stat-label">{t("stat.jama")}</span>
            <strong className="stat-value">{rupees(totals.jama)}</strong>
            <span className="stat-note">{t("stat.entries", { n: totals.count })}</span>
            <span className="stat-meter" aria-hidden="true">
              <i style={{ width: `${jamaShare}%` }} />
            </span>
          </div>
        </section>

        <ExchangeLog items={exchanges} />

        <nav className="tabs" role="tablist" aria-label={t("app.sectionsAria")}>
          {TABS.map((id) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={tab === id}
              className={`tab ${tab === id ? "is-active" : ""}`}
              onClick={() => setTab(id)}
            >
              <TabIcon name={id} />
              {t(`tab.${id}`)}
              {id === "restock" && graph.restock.some((r) => !r.done) ? (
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

        <p className="offline-note">{t("app.offline")}</p>

        <footer className="app-foot">
          <nav aria-label={t("welcome.legalAria")}>
            <button type="button" onClick={() => setLegal("privacy")}>
              {t("legal.privacy")}
            </button>
            <button type="button" onClick={() => setLegal("terms")}>
              {t("legal.terms")}
            </button>
            <button type="button" onClick={() => setLegal("safety")}>
              {t("legal.safety")}
            </button>
          </nav>
          <p>{t("app.disclaimer")}</p>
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
        pendingQuestion={pending ? `${joinOr(pending.candidates.map(String))}?` : null}
        chips={chips}
        undo={
          undoLeft > 0
            ? {
                seconds: undoLeft,
                onUndo: () => {
                  const undone = ledgerStore.undo();
                  if (!undone) return;
                  // The exchange log is the only feedback surface on screen, so
                  // show the reversal there as well as speaking it.
                  record(t("chips.undo"), {
                    reply: t("reply.undone", { label: undone.label }),
                    spoken: "",
                    tone: "ok",
                  });
                  announce(t("reply.undoneShort"));
                },
              }
            : null
        }
        onTalk={toggleTalk}
        onHandsFree={changeHandsFree}
        onSubmitText={(text) => handleInput(text, "tap")}
        onCancelPending={() => updatePending(null)}
      />

      <Settings
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        onLegal={(next) => {
          setSettingsOpen(false);
          setLegal(next);
        }}
        onExport={exportBackup}
        onClear={clearAll}
      />

      <Legal tab={legal} onChange={setLegal} />
    </div>
  );
}

function GearIcon() {
  return (
    <svg viewBox="0 0 24 24" width="19" height="19" aria-hidden="true" focusable="false">
      <path
        d="M12 15.2a3.2 3.2 0 1 0 0-6.4 3.2 3.2 0 0 0 0 6.4Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.7"
      />
      <path
        d="M19.4 13.2a7.8 7.8 0 0 0 0-2.4l2-1.5-2-3.4-2.3 1a7.7 7.7 0 0 0-2-1.2L14.8 3H9.2l-.3 2.7a7.7 7.7 0 0 0-2 1.2l-2.3-1-2 3.4 2 1.5a7.8 7.8 0 0 0 0 2.4l-2 1.5 2 3.4 2.3-1c.6.5 1.3.9 2 1.2l.3 2.7h5.6l.3-2.7c.7-.3 1.4-.7 2-1.2l2.3 1 2-3.4-2-1.5Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </svg>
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
