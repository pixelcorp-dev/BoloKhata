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
        <span className="exchange-eyebrow">Sunne ke liye taiyaar</span>
        <p className="exchange-prompt">
          Mic dabaiye aur boliye — jaise{" "}
          <strong>“Ramesh Sharma ke khaate mein 140 rupaye doodh aur chini likho”</strong>.
        </p>
        <p className="exchange-hint">
          3 second mein jawab, screen par bada khaata. Typing ki zaroorat nahi.
        </p>
      </section>
    );
  }

  return (
    <section className="exchange" aria-live="polite">
      {items.map((item) => (
        <article key={item.id} className={`exchange-card tone-${item.tone}`}>
          <p className="said">
            <span className="said-label">Aapne bola</span>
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
