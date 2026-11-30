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
import { t, useLang } from "../lib/i18n";
import { Illustration } from "./Illustration";

export function Entries({ graph }: { graph: LedgerGraph }) {
  useLang();
  const nameById = new Map(graph.customers.map((customer) => [customer.id, customer.name]));
  const balanceById = new Map(customerViews(graph).map((view) => [view.customer.id, view.balance]));
  const all = allEvents(graph);
  // Show every event: a ledger that silently hid old entries looked like data loss.
  const events = all;

  return (
    <div className="panel">
      <div className="panel-head">
        <h2>{t("entries.title")}</h2>
        <span className="panel-note">{t("entries.note", { n: all.length })}</span>
      </div>

      {events.length === 0 ? (
        <div className="panel-empty-block">
          <Illustration kind="history" />
          <p className="panel-empty">{t("entries.empty")}</p>
        </div>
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
                        ? t("status.paid")
                        : creditStatus(node) === "partial"
                          ? t("status.partial", { amount: rupees(creditPaid(node)) })
                          : t("status.baaki")}
                    </span>
                  ) : (
                    <span className="status-chip is-paid">{t("khaata.jama")}</span>
                  )}
                </span>
                <span className="entry-meta">
                  {nameById.get(node.customerId) ?? t("entries.customer")}
                  {isCredit && node.items.length ? ` · ${node.items.join(", ")}` : ""}
                  {!isCredit && node.allocations.length
                    ? ` · ${t("payment.settled", { n: node.allocations.length })}`
                    : ""}
                  {balance !== undefined
                    ? ` · ${t("entries.balance", { amount: rupees(balance) })}`
                    : ""}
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
