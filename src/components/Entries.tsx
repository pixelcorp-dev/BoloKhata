import type { LedgerGraph } from "../types";
import {
  allEvents,
  creditPaid,
  creditStatus,
  customerViews,
  formatDate,
  formatTime,
} from "../lib/store";
import { rupees } from "../lib/numbers";

export function Entries({ graph }: { graph: LedgerGraph }) {
  const nameById = new Map(graph.customers.map((customer) => [customer.id, customer.name]));
  const balanceById = new Map(customerViews(graph).map((view) => [view.customer.id, view.balance]));
  const events = allEvents(graph).slice(0, 40);

  return (
    <div className="panel">
      <div className="panel-head">
        <h2>Poora record</h2>
        <span className="panel-note">{events.length} events</span>
      </div>

      {events.length === 0 ? (
        <p className="panel-empty">Abhi koi entry nahi. Pehli entry bol kar likhiye.</p>
      ) : null}

      <ul className="entry-list entry-list--flat">
        {events.map((node) => {
          const balance = balanceById.get(node.customerId);
          const isCredit = node.kind === "credit";
          return (
            <li key={node.id} className={`entry entry--${isCredit ? "udhaar" : "jama"}`}>
              <span className="entry-sign">{isCredit ? "+" : "−"}</span>
              <span className="entry-main">
                <span className="entry-amount">
                  {rupees(node.amount)}
                  {isCredit ? (
                    <span className={`status-chip is-${creditStatus(node)}`}>
                      {creditStatus(node) === "paid"
                        ? "Paid"
                        : creditStatus(node) === "partial"
                          ? `${rupees(creditPaid(node))} paid`
                          : "Baaki"}
                    </span>
                  ) : (
                    <span className="status-chip is-paid">Jama</span>
                  )}
                </span>
                <span className="entry-meta">
                  {nameById.get(node.customerId) ?? "Customer"}
                  {isCredit && node.items.length ? ` · ${node.items.join(", ")}` : ""}
                  {!isCredit && node.allocations.length
                    ? ` · ${node.allocations.length} bill settle`
                    : ""}
                  {balance !== undefined ? ` · baaki ${rupees(balance)}` : ""}
                </span>
              </span>
              <span className="entry-time">
                {formatDate(node.at)}
                <small>{formatTime(node.at)}</small>
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
