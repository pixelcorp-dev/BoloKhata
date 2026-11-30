import { useMemo, useState } from "react";
import type { LegalTab } from "../lib/legal";
import type { LedgerGraph } from "../types";
import { addCredit, addPayment, customerView } from "../lib/graph";
import { t, useLang } from "../lib/i18n";
import { rupees } from "../lib/numbers";
import { parseCommands, type Command } from "../lib/parser";
import { reminderMessage } from "../lib/store";

interface Props {
  onBack: () => void;
  onStart: () => void;
  onLegal: (tab: LegalTab) => void;
}

const SAMPLES = [
  "intro.sample1",
  "intro.sample2",
  "intro.sample3",
  "intro.sample4",
  "intro.sample5",
] as const;

/** A throwaway ledger, so the demo can show real computed balances without
 *  touching the shopkeeper's own data. */
function emptyGraph(): LedgerGraph {
  return { version: 2, customers: [], nodes: [], restock: [] };
}

export function Intro({ onBack, onStart, onLegal }: Props) {
  const { lang } = useLang();
  const [text, setText] = useState("");

  // The demo runs the real parser. Nothing here reads or writes the store.
  const commands = useMemo<Command[]>(() => {
    const value = text.trim();
    if (!value) return [];
    return parseCommands(value, [], { requireVerb: false });
    // `lang` is a dependency because the parser quotes translated messages.
  }, [text, lang]);

  const demo = useMemo(() => {
    const cmd = commands[0];
    if (!cmd) return null;
    if (cmd.type !== "log") return { cmd, view: null, reminder: null };

    const base = emptyGraph();
    const result =
      cmd.direction === "udhaar"
        ? addCredit(base, {
            customerName: cmd.customerName,
            amount: cmd.amount,
            items: cmd.items,
            source: "tap",
          })
        : addPayment(base, {
            customerName: cmd.customerName,
            amount: cmd.amount,
            source: "tap",
          });
    const view = customerView(result.graph, result.customer);
    // A reminder only makes sense when something is actually due.
    return { cmd, view, reminder: view.balance > 0 ? reminderMessage(view) : null };
  }, [commands]);

  return (
    <div className="intro">
      <div className="welcome-glow" aria-hidden="true" />

      <div className="intro-inner">
        <div className="intro-top">
          <header className="welcome-brand">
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
          </header>
          <button type="button" className="intro-back" onClick={onBack}>
            <span aria-hidden="true">←</span> {t("intro.back")}
          </button>
        </div>

        <section className="intro-hero">
          <span className="welcome-eyebrow">{t("intro.eyebrow")}</span>
          <h1>
            {t("intro.h1a")}
            <em>{t("intro.h1e")}</em>
            {t("intro.h1b")}
          </h1>
          <p className="intro-lede">{t("intro.body")}</p>
        </section>

        <section className="intro-two">
          <article className="intro-card">
            <h3>{t("intro.problemTitle")}</h3>
            <p>{t("intro.problemBody")}</p>
          </article>
          <article className="intro-card intro-card--accent">
            <h3>{t("intro.answerTitle")}</h3>
            <p>{t("intro.answerBody")}</p>
          </article>
        </section>

        <section className="intro-demo" aria-labelledby="intro-demo-title">
          <header className="intro-demo-head">
            <span className="intro-live">
              <span className="intro-live-dot" aria-hidden="true" />
              {t("intro.live")}
            </span>
            <h2 id="intro-demo-title">{t("intro.demoTitle")}</h2>
            <p>{t("intro.demoNote")}</p>
          </header>

          <input
            className="intro-ask"
            type="text"
            value={text}
            onChange={(event) => setText(event.target.value)}
            placeholder={t("intro.demoPlaceholder")}
            aria-label={t("intro.demoAria")}
            autoComplete="off"
            spellCheck={false}
          />

          <div className="intro-samples">
            <span className="intro-samples-label">{t("intro.demoSamples")}</span>
            {SAMPLES.map((key) => (
              <button
                key={key}
                type="button"
                className={`intro-sample ${text === t(key) ? "is-active" : ""}`}
                onClick={() => setText(t(key))}
              >
                {t(key)}
              </button>
            ))}
          </div>

          <div className="intro-result" aria-live="polite">
            {demo ? (
              <>
                <div className="intro-panel">
                  <span className="intro-panel-kicker">{t("intro.understood")}</span>
                  <Facts cmd={demo.cmd} />
                </div>

                {demo.view ? (
                  <div className="intro-panel intro-panel--preview">
                    <span className="intro-panel-kicker">{t("intro.result.balance")}</span>
                    <strong className="intro-big">{rupees(demo.view.balance)}</strong>
                    <span className="intro-sub">
                      {demo.view.customer.name}
                      {demo.view.advance > 0
                        ? ` · ${t("intro.result.advance")} ${rupees(demo.view.advance)}`
                        : ""}
                    </span>
                    {demo.reminder ? (
                      <>
                        <span className="intro-panel-kicker intro-panel-kicker--gap">
                          {t("intro.result.reminder")}
                        </span>
                        <p className="intro-reminder">{demo.reminder}</p>
                      </>
                    ) : null}
                  </div>
                ) : (
                  <div className="intro-panel intro-panel--preview">
                    <span className="intro-panel-kicker">{kindLabel(demo.cmd)}</span>
                    <p className="intro-note">{noteFor(demo.cmd)}</p>
                  </div>
                )}
              </>
            ) : (
              <p className="intro-empty">{t("intro.empty")}</p>
            )}
          </div>
        </section>

        <section className="intro-section">
          <h2>{t("intro.featuresTitle")}</h2>
          <p className="intro-section-lede">{t("intro.featuresLede")}</p>
          <ul className="intro-features">
            <Feature icon="mic" title={t("intro.f1t")} text={t("intro.f1d")} />
            <Feature icon="bill" title={t("intro.f2t")} text={t("intro.f2d")} />
            <Feature icon="coins" title={t("intro.f3t")} text={t("intro.f3d")} />
            <Feature icon="chat" title={t("intro.f4t")} text={t("intro.f4d")} />
            <Feature icon="box" title={t("intro.f5t")} text={t("intro.f5d")} />
            <Feature icon="shield" title={t("intro.f6t")} text={t("intro.f6d")} />
          </ul>
        </section>

        <section className="intro-section">
          <h2>{t("intro.usefulTitle")}</h2>
          <p className="intro-section-lede">{t("intro.usefulLede")}</p>
          <ul className="intro-useful">
            <Useful title={t("intro.u1t")} text={t("intro.u1d")} tone="green" />
            <Useful title={t("intro.u2t")} text={t("intro.u2d")} tone="amber" />
            <Useful title={t("intro.u3t")} text={t("intro.u3d")} tone="indigo" />
            <Useful title={t("intro.u4t")} text={t("intro.u4d")} tone="green" />
          </ul>
        </section>

        <section className="intro-privacy">
          <div>
            <h2>{t("intro.privacyTitle")}</h2>
            <p>{t("intro.privacyBody")}</p>
          </div>
          <button type="button" className="intro-privacy-link" onClick={() => onLegal("privacy")}>
            {t("intro.privacyLink")} <span aria-hidden="true">→</span>
          </button>
        </section>

        <div className="intro-cta-row">
          <button type="button" className="intro-cta" onClick={onStart}>
            {t("intro.cta")} <span aria-hidden="true">→</span>
          </button>
          <p>{t("intro.ctaNote")}</p>
        </div>
      </div>
    </div>
  );
}

function kindLabel(cmd: Command): string {
  switch (cmd.type) {
    case "restock":
      return t("intro.type.restock");
    case "query":
      return t("intro.type.query");
    case "undo":
      return t("intro.type.undo");
    case "clarify":
      return t("intro.type.clarify");
    case "ignored":
      return t("intro.type.ignored");
    default:
      return "";
  }
}

function noteFor(cmd: Command): string {
  switch (cmd.type) {
    case "restock":
      return t("intro.result.restock");
    case "query":
      return t("intro.result.query");
    case "undo":
      return t("intro.result.undo");
    case "clarify":
      return `${cmd.question} ${t("intro.result.clarify")}`;
    case "ignored":
      return cmd.reason;
    default:
      return "";
  }
}

/** The parsed command, rendered from real parser output. */
function Facts({ cmd }: { cmd: Command }) {
  if (cmd.type === "log") {
    return (
      <ul className="intro-facts">
        <li>
          <span>{t("intro.field.type")}</span>
          <strong>
            {cmd.direction === "udhaar" ? t("intro.type.udhaar") : t("intro.type.jama")}
          </strong>
        </li>
        <li>
          <span>{t("intro.field.customer")}</span>
          <strong>{cmd.customerName}</strong>
        </li>
        <li>
          <span>{t("intro.field.amount")}</span>
          <strong>{rupees(cmd.amount)}</strong>
        </li>
        {cmd.items.length > 0 ? (
          <li>
            <span>{t("intro.field.items")}</span>
            <strong>{cmd.items.join(", ")}</strong>
          </li>
        ) : null}
      </ul>
    );
  }

  if (cmd.type === "restock") {
    return (
      <ul className="intro-facts">
        <li>
          <span>{t("intro.field.type")}</span>
          <strong>{t("intro.type.restock")}</strong>
        </li>
        <li>
          <span>{t("intro.field.name")}</span>
          <strong>{cmd.name}</strong>
        </li>
        <li>
          <span>{t("intro.field.qty")}</span>
          <strong>
            {cmd.qty} {cmd.unit}
          </strong>
        </li>
      </ul>
    );
  }

  if (cmd.type === "query") {
    return (
      <ul className="intro-facts">
        <li>
          <span>{t("intro.field.type")}</span>
          <strong>{t("intro.type.query")}</strong>
        </li>
        {cmd.customerName ? (
          <li>
            <span>{t("intro.field.customer")}</span>
            <strong>{cmd.customerName}</strong>
          </li>
        ) : null}
      </ul>
    );
  }

  return (
    <ul className="intro-facts">
      <li>
        <span>{t("intro.field.type")}</span>
        <strong>{kindLabel(cmd)}</strong>
      </li>
    </ul>
  );
}

function Feature({ icon, title, text }: { icon: IconName; title: string; text: string }) {
  return (
    <li className="intro-feature">
      <span className="intro-feature-icon" aria-hidden="true">
        <Icon name={icon} />
      </span>
      <span>
        <strong>{title}</strong>
        <small>{text}</small>
      </span>
    </li>
  );
}

function Useful({ title, text, tone }: { title: string; text: string; tone: string }) {
  return (
    <li className="intro-useful-item">
      <span className={`point-dot point-dot--${tone}`} aria-hidden="true" />
      <span>
        <strong>{title}</strong>
        <small>{text}</small>
      </span>
    </li>
  );
}

type IconName = "mic" | "bill" | "coins" | "chat" | "box" | "shield";

function Icon({ name }: { name: IconName }) {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" focusable="false">
      {name === "mic" ? (
        <>
          <rect x="9" y="3" width="6" height="11" rx="3" stroke="currentColor" strokeWidth="1.7" />
          <path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
        </>
      ) : null}
      {name === "bill" ? (
        <>
          <path d="M6 3h12v18l-3-2-3 2-3-2-3 2z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
          <path d="M9 8h6M9 12h6" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
        </>
      ) : null}
      {name === "coins" ? (
        <>
          <ellipse cx="12" cy="6.5" rx="7" ry="3" stroke="currentColor" strokeWidth="1.7" />
          <path d="M5 6.5v5c0 1.7 3.1 3 7 3s7-1.3 7-3v-5M5 11.5v5c0 1.7 3.1 3 7 3s7-1.3 7-3v-5" stroke="currentColor" strokeWidth="1.7" />
        </>
      ) : null}
      {name === "chat" ? (
        <path
          d="M4 5.5h16v10H9l-5 4z"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinejoin="round"
        />
      ) : null}
      {name === "box" ? (
        <>
          <path d="M3.5 8 12 3.5 20.5 8v9L12 21l-8.5-4z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
          <path d="M3.5 8 12 12.5 20.5 8M12 12.5V21" stroke="currentColor" strokeWidth="1.7" />
        </>
      ) : null}
      {name === "shield" ? (
        <path
          d="M12 3l7 3v6c0 4.2-3 7.2-7 9-4-1.8-7-4.8-7-9V6z"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinejoin="round"
        />
      ) : null}
    </svg>
  );
}
