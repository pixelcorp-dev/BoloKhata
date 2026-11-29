import type { RestockItem } from "../types";
import { formatDate, formatTime } from "../lib/store";
import { formatQty } from "../lib/numbers";
import { t } from "../lib/i18n";
import { Illustration } from "./Illustration";

interface Props {
  items: RestockItem[];
  onToggle: (id: string) => void;
}

export function Restock({ items, onToggle }: Props) {
  const open = items.filter((i) => !i.done);
  const done = items.filter((i) => i.done);

  return (
    <div className="panel">
      <div className="panel-head">
        <h2>{t("restock.title")}</h2>
        <span className="panel-note">{t("restock.note", { n: open.length })}</span>
      </div>

      {items.length === 0 ? (
        <div className="panel-empty-block">
          <Illustration kind="restock" />
          <p className="panel-empty">{t("restock.empty")}</p>
        </div>
      ) : null}

      <ul className="restock-list">
        {[...open, ...done].map((item) => (
          <li key={item.id} className={`restock-row ${item.done ? "is-done" : ""}`}>
            <button
              type="button"
              className="restock-check"
              aria-pressed={item.done}
              aria-label={t("restock.mark", {
                name: item.name,
                state: item.done ? t("restock.pending") : t("restock.done"),
              })}
              onClick={() => onToggle(item.id)}
            >
              {item.done ? "✓" : ""}
            </button>
            <span className="restock-main">
              <span className="restock-name">{item.name}</span>
              <span className="restock-meta">
                {formatDate(item.at)} {formatTime(item.at)}
              </span>
            </span>
            <span className="restock-qty">
              {formatQty(item.qty)}
              <small>{item.unit}</small>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
