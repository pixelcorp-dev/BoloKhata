import type { LedgerState } from "../types";
import { customerBalances, formatDate, formatTime } from "../lib/store";
import { rupees } from "../lib/numbers";

export function Entries({ state }: { state: LedgerState }) {
  const nameById = new Map(state.customers.map((c) => [c.id, c.name]));
  const balances = customerBalances(state);
  const txns = [...state.txns].sort((a, b) => b.at - a.at).slice(0, 40);

  return (
    <div className="panel">
      <div className="panel-head">
        <h2>Aaj ka ledger</h2>
        <span className="panel-note">{txns.length} entries</span>
      </div>

      {txns.length === 0 ? (
        <p className="panel-empty">Abhi koi entry nahi. Pehli entry bol kar likhiye.</p>
      ) : null}

      <ul className="entry-list entry-list--flat">
        {txns.map((txn) => {
          const balance = balances.find((b) => b.customer.id === txn.customerId);
          return (
            <li key={txn.id} className={`entry entry--${txn.direction}`}>
              <span className="entry-sign">{txn.direction === "udhaar" ? "+" : "−"}</span>
              <span className="entry-main">
                <span className="entry-amount">{rupees(txn.amount)}</span>
                <span className="entry-meta">
                  {nameById.get(txn.customerId) ?? "Customer"}
                  {txn.items.length ? ` · ${txn.items.join(", ")}` : ""}
                  {balance ? ` · baaki ${rupees(balance.balance)}` : ""}
                </span>
              </span>
              <span className="entry-time">
                {formatDate(txn.at)}
                <small>{formatTime(txn.at)}</small>
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
