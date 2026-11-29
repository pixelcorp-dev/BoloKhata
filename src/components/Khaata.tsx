import { useState } from "react";
import type { CreditNode, CustomerView, PaymentNode } from "../types";
import {
  creditPaid,
  creditRemaining,
  creditStatus,
  formatDate,
  formatTime,
  ledgerStore,
  paymentUnallocated,
  whatsappLink,
} from "../lib/store";
import { rupees } from "../lib/numbers";

interface Props {
  views: CustomerView[];
}

export function Khaata({ views }: Props) {
  const [openId, setOpenId] = useState<string | null>(null);
  const [phoneDraft, setPhoneDraft] = useState("");

  const pending = views.filter((view) => view.balance > 0);
  const cleared = views.filter((view) => view.balance === 0);

  return (
    <div className="panel">
      <div className="panel-head">
        <h2>Udhaar khaata</h2>
        <span className="panel-note">
          {pending.length} baaki · {cleared.length} clear
        </span>
      </div>

      {pending.length === 0 ? (
        <p className="panel-empty">Sab khaate clear hain. Koi udhaar baaki nahi.</p>
      ) : null}

      <ul className="customer-list">
        {[...pending, ...cleared].map((view) => {
          const open = openId === view.customer.id;
          const last = view.events[0];
          return (
            <li key={view.customer.id} className={`customer ${open ? "is-open" : ""}`}>
              <button
                type="button"
                className="customer-head"
                aria-expanded={open}
                onClick={() => {
                  setOpenId(open ? null : view.customer.id);
                  setPhoneDraft(view.customer.phone ?? "");
                }}
              >
                <span className="avatar" aria-hidden="true">
                  {view.customer.name.charAt(0).toUpperCase()}
                </span>
                <span className="customer-main">
                  <span className="customer-name">{view.customer.name}</span>
                  <span className="customer-meta">
                    {last
                      ? `${last.kind === "credit" ? "Udhaar" : "Jama"} ${rupees(last.amount)} · ${formatDate(last.at)}`
                      : "Naya khaata"}
                  </span>
                </span>
                <span
                  className={`customer-balance ${view.balance > 0 ? "is-due" : "is-clear"}`}
                >
                  {view.balance > 0
                    ? rupees(view.balance)
                    : view.advance > 0
                      ? `+${rupees(view.advance)}`
                      : "Clear"}
                </span>
              </button>

              {open ? (
                <div className="customer-body">
                  <div className="mini-stats">
                    <span>
                      Udhaar <strong>{rupees(view.udhaarTotal)}</strong>
                    </span>
                    <span>
                      Jama <strong>{rupees(view.jamaTotal)}</strong>
                    </span>
                    {view.advance > 0 ? (
                      <span className="advance-note">
                        Advance <strong>{rupees(view.advance)}</strong>
                      </span>
                    ) : null}
                  </div>

                  {view.credits.length ? (
                    <div className="bill-group">
                      <span className="bill-group-title">Udhaar bills · {view.credits.length}</span>
                      <ul className="bill-list">
                        {view.credits.map((credit) => (
                          <CreditRow key={credit.id} credit={credit} />
                        ))}
                      </ul>
                    </div>
                  ) : null}

                  {view.payments.length ? (
                    <div className="bill-group">
                      <span className="bill-group-title">Jama · {view.payments.length}</span>
                      <ul className="bill-list">
                        {view.payments.map((payment) => (
                          <PaymentRow key={payment.id} payment={payment} />
                        ))}
                      </ul>
                    </div>
                  ) : null}

                  <form
                    className="phone-form"
                    onSubmit={(event) => {
                      event.preventDefault();
                      ledgerStore.setPhone(view.customer.id, phoneDraft);
                    }}
                  >
                    <input
                      type="tel"
                      inputMode="tel"
                      placeholder="WhatsApp number (optional)"
                      value={phoneDraft}
                      aria-label={`${view.customer.name} ka WhatsApp number`}
                      onChange={(event) => setPhoneDraft(event.target.value)}
                    />
                    <button type="submit">Save</button>
                  </form>

                  {view.balance > 0 ? (
                    <a
                      className="whatsapp-btn"
                      href={whatsappLink(view)}
                      target="_blank"
                      rel="noreferrer"
                    >
                      <WhatsAppIcon /> WhatsApp reminder bhejo
                    </a>
                  ) : null}
                </div>
              ) : null}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function CreditRow({ credit }: { credit: CreditNode }) {
  const status = creditStatus(credit);
  const paid = creditPaid(credit);
  const remaining = creditRemaining(credit);
  return (
    <li className={`bill bill--${status}`}>
      <span className="bill-main">
        <span className="bill-amount">{rupees(credit.amount)}</span>
        <span className="bill-meta">
          {credit.items.length ? credit.items.join(", ") : "Udhaar"} · {formatDate(credit.at)}{" "}
          {formatTime(credit.at)}
          {status === "partial" ? ` · ${rupees(remaining)} baaki` : ""}
        </span>
      </span>
      <span className={`status-chip is-${status}`}>
        {status === "paid" ? "Paid" : status === "partial" ? `${rupees(paid)} paid` : "Baaki"}
      </span>
    </li>
  );
}

function PaymentRow({ payment }: { payment: PaymentNode }) {
  const advance = paymentUnallocated(payment);
  return (
    <li className="bill bill--payment">
      <span className="bill-main">
        <span className="bill-amount">{rupees(payment.amount)}</span>
        <span className="bill-meta">
          {payment.allocations.length
            ? `${payment.allocations.length} bill settle`
            : "Advance jama"}{" "}
          · {formatDate(payment.at)} {formatTime(payment.at)}
          {advance > 0 && payment.allocations.length ? ` · ${rupees(advance)} advance` : ""}
        </span>
      </span>
      <span className="status-chip is-paid">Jama</span>
    </li>
  );
}

function WhatsAppIcon() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false">
      <path
        fill="currentColor"
        d="M12.04 2C6.6 2 2.2 6.4 2.2 11.84c0 1.74.46 3.44 1.32 4.94L2 22l5.36-1.4a9.84 9.84 0 0 0 4.68 1.2h.01c5.43 0 9.84-4.4 9.84-9.84S17.47 2 12.04 2Zm0 17.94a8.1 8.1 0 0 1-4.13-1.13l-.3-.18-3.07.8.82-3-.19-.31a8.1 8.1 0 0 1-1.24-4.32 8.12 8.12 0 0 1 8.12-8.1 8.1 8.1 0 0 1 8.1 8.11 8.12 8.12 0 0 1-8.11 8.13Zm4.45-6.07c-.24-.12-1.44-.71-1.66-.79-.22-.08-.39-.12-.55.12-.16.24-.63.8-.77.96-.14.16-.28.18-.52.06-.24-.12-1.02-.38-1.94-1.2-.72-.64-1.2-1.43-1.34-1.67-.14-.24-.02-.37.1-.49.11-.11.24-.28.36-.42.12-.14.16-.24.24-.4.08-.16.04-.3-.02-.42-.06-.12-.55-1.32-.75-1.8-.2-.47-.4-.4-.55-.41h-.47c-.16 0-.42.06-.64.3-.22.24-.84.82-.84 2 0 1.18.86 2.32.98 2.48.12.16 1.69 2.58 4.1 3.62.57.25 1.02.4 1.37.5.58.19 1.1.16 1.52.1.46-.07 1.42-.58 1.62-1.14.2-.56.2-1.04.14-1.14-.06-.1-.22-.16-.46-.28Z"
      />
    </svg>
  );
}
