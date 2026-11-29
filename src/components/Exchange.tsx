import { t } from "../lib/i18n";
import { Illustration } from "./Illustration";

export type Tone = "ok" | "ask" | "warn";

export interface ExchangeAction {
  label: string;
  href?: string;
  onClick?: () => void;
}

export interface Exchange {
  id: number;
  you: string;
  reply: string;
  tone: Tone;
  action?: ExchangeAction;
}

export function ExchangeLog({ items }: { items: Exchange[] }) {
  if (items.length === 0) {
    return (
      <section className="exchange exchange--empty">
        <span className="exchange-eyebrow">{t("exchange.ready")}</span>
        <p className="exchange-prompt">
          {t("exchange.prompt")} <strong>{t("exchange.example")}</strong>.
        </p>
        <p className="exchange-hint">{t("exchange.hint")}</p>
        <Illustration kind="voice" />
      </section>
    );
  }

  return (
    <section className="exchange" aria-live="polite">
      {items.map((item) => (
        <article key={item.id} className={`exchange-card tone-${item.tone}`}>
          <p className="said">
            <span className="said-label">{t("exchange.said")}</span>
            “{item.you}”
          </p>
          <p className="answer">
            <span className="answer-mark" aria-hidden="true">
              {item.tone === "warn" ? "!" : item.tone === "ask" ? "?" : "✓"}
            </span>
            {item.reply}
          </p>
          {item.action ? (
            item.action.href ? (
              <a className="exchange-action" href={item.action.href} target="_blank" rel="noreferrer">
                {item.action.label}
              </a>
            ) : (
              <button className="exchange-action" type="button" onClick={item.action.onClick}>
                {item.action.label}
              </button>
            )
          ) : null}
        </article>
      ))}
    </section>
  );
}
