import { useEffect } from "react";
import { LEGAL, type LegalTab } from "../lib/legal";

interface Props {
  tab: LegalTab | null;
  onChange: (tab: LegalTab | null) => void;
}

export function Legal({ tab, onChange }: Props) {
  useEffect(() => {
    if (!tab) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onChange(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [tab, onChange]);

  if (!tab) return null;
  const doc = LEGAL[tab];
  const tabs = Object.keys(LEGAL) as LegalTab[];

  return (
    <div className="legal-backdrop" role="presentation" onClick={() => onChange(null)}>
      <div
        className="legal-sheet"
        role="dialog"
        aria-modal="true"
        aria-labelledby="legal-title"
        onClick={(event) => event.stopPropagation()}
      >
        <header className="legal-head">
          <div>
            <h2 id="legal-title">{doc.title}</h2>
            <p>{doc.updated}</p>
          </div>
          <button
            type="button"
            className="legal-close"
            onClick={() => onChange(null)}
            aria-label="Band karo"
          >
            ✕
          </button>
        </header>

        <nav className="legal-tabs" aria-label="Legal sections">
          {tabs.map((key) => (
            <button
              key={key}
              type="button"
              className={`legal-tab ${key === tab ? "is-active" : ""}`}
              aria-selected={key === tab}
              onClick={() => onChange(key)}
            >
              {LEGAL[key].short}
            </button>
          ))}
        </nav>

        <div className="legal-body">
          {doc.sections.map((section) => (
            <section key={section.heading} className="legal-section">
              <h3>{section.heading}</h3>
              {section.paragraphs?.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
              {section.bullets ? (
                <ul>
                  {section.bullets.map((bullet) => (
                    <li key={bullet}>{bullet}</li>
                  ))}
                </ul>
              ) : null}
            </section>
          ))}
          <p className="legal-contact">{doc.footer}</p>
        </div>
      </div>
    </div>
  );
}
