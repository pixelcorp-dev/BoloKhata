import { useSyncExternalStore } from "react";
import type { CustomerView, LedgerGraph, LedgerNode, RestockItem, Source } from "../types";
import {
  addCredit,
  addPayment,
  creditRemaining,
  customerView,
  customerViews,
  findCustomer,
  migrateLegacy,
  seedDemoGraph,
} from "./graph";
import { t } from "./i18n";

const STORAGE_KEY = "bolokhata.graph.v1";
const LEGACY_KEY = "bolokhata.ledger.v1";
const UNDO_WINDOW_MS = 10_000;

export interface Snapshot {
  graph: LedgerGraph;
  undoUntil: number;
  undoLabel: string | null;
}

function startOfToday(): number {
  const date = new Date();
  date.setHours(0, 0, 0, 0);
  return date.getTime();
}

function isGraph(value: unknown): value is LedgerGraph {
  const candidate = value as Partial<LedgerGraph> | null;
  return (
    !!candidate &&
    candidate.version === 2 &&
    Array.isArray(candidate.customers) &&
    Array.isArray(candidate.nodes)
  );
}

function loadGraph(): LedgerGraph {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed: unknown = JSON.parse(raw);
      if (isGraph(parsed)) {
        return { ...parsed, restock: Array.isArray(parsed.restock) ? parsed.restock : [] };
      }
    }
    const legacyRaw = localStorage.getItem(LEGACY_KEY);
    if (legacyRaw) {
      const migrated = migrateLegacy(JSON.parse(legacyRaw));
      if (migrated) return migrated;
    }
  } catch {
    // Corrupt or blocked storage — start from the demo graph.
  }
  return seedDemoGraph();
}

class LedgerStore {
  private snapshot: Snapshot;
  private listeners = new Set<() => void>();
  private history: { graph: LedgerGraph; label: string }[] = [];

  constructor() {
    this.snapshot = { graph: loadGraph(), undoUntil: 0, undoLabel: null };
    // Persist immediately so a seeded or migrated graph keeps stable node ids and dates.
    this.persist();
  }

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  getSnapshot = (): Snapshot => this.snapshot;

  private commit(next: LedgerGraph, undoLabel: string | null) {
    this.closeExpiredUndo();
    if (undoLabel) {
      this.history.push({ graph: this.snapshot.graph, label: undoLabel });
      this.history = this.history.slice(-10);
    }
    this.snapshot = {
      graph: next,
      undoUntil: undoLabel ? Date.now() + UNDO_WINDOW_MS : 0,
      undoLabel,
    };
    this.persist();
    this.emit();
  }

  private closeExpiredUndo() {
    if (this.snapshot.undoUntil && Date.now() > this.snapshot.undoUntil) {
      this.snapshot = { ...this.snapshot, undoUntil: 0, undoLabel: null };
      this.history = [];
    }
  }

  private persist() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.snapshot.graph));
      // The old flat key is no longer written; drop it after a successful migration.
      localStorage.removeItem(LEGACY_KEY);
    } catch {
      // Storage full or blocked — the session still works in memory.
    }
  }

  private emit() {
    this.listeners.forEach((listener) => listener());
  }

  private graphAfterPhone(customerId: string, phone: string): LedgerGraph {
    return {
      ...this.snapshot.graph,
      customers: this.snapshot.graph.customers.map((customer) =>
        customer.id === customerId
          ? { ...customer, phone: phone.replace(/[^\d+]/g, "") || undefined }
          : customer,
      ),
    };
  }

  addUdhaar(name: string, amount: number, items: string[], source: Source = "voice") {
    const result = addCredit(this.snapshot.graph, { customerName: name, amount, items, source });
    this.commit(result.graph, `${result.customer.name}: +₹${amount}`);
    return {
      customer: result.customer,
      credit: result.credit,
      appliedFromAdvance: result.appliedFromAdvance,
      balance: customerView(result.graph, result.customer).balance,
    };
  }

  addJama(name: string, amount: number, source: Source = "voice") {
    const result = addPayment(this.snapshot.graph, { customerName: name, amount, source });
    this.commit(result.graph, `${result.customer.name}: jama ₹${amount}`);
    const view = customerView(result.graph, result.customer);
    return {
      customer: result.customer,
      payment: result.payment,
      cleared: result.cleared,
      applied: result.applied,
      leftover: result.leftover,
      balance: view.balance,
      advance: view.advance,
    };
  }

  addRestock(name: string, qty: number, unit: string) {
    const item: RestockItem = {
      id: `restock-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name,
      qty,
      unit,
      at: Date.now(),
      done: false,
    };
    const next: LedgerGraph = { ...this.snapshot.graph, restock: [item, ...this.snapshot.graph.restock] };
    this.commit(next, `Restock: ${qty} ${unit} ${name}`);
    return item;
  }

  toggleRestock(id: string) {
    const restock = this.snapshot.graph.restock.map((item) =>
      item.id === id ? { ...item, done: !item.done } : item,
    );
    this.snapshot = { ...this.snapshot, graph: { ...this.snapshot.graph, restock } };
    this.persist();
    this.emit();
  }

  setPhone(customerId: string, phone: string) {
    this.snapshot = {
      ...this.snapshot,
      graph: this.graphAfterPhone(customerId, phone),
    };
    this.persist();
    this.emit();
  }

  undo(): { label: string } | null {
    // The undo window is enforced here too, so a spoken "hatao" after ten
    // seconds cannot roll back an older committed entry.
    this.closeExpiredUndo();
    if (!this.snapshot.undoUntil) return null;
    const last = this.history.pop();
    if (!last) return null;
    this.snapshot = { graph: last.graph, undoUntil: 0, undoLabel: null };
    this.persist();
    this.emit();
    return { label: last.label };
  }

  resetDemo() {
    this.history = [];
    this.snapshot = { graph: seedDemoGraph(), undoUntil: 0, undoLabel: null };
    this.persist();
    this.emit();
  }

  /** Wipes every customer, entry and restock item. Used by Settings → Clear all data. */
  clearAll() {
    this.history = [];
    this.snapshot = {
      graph: { version: 2, customers: [], nodes: [], restock: [] },
      undoUntil: 0,
      undoLabel: null,
    };
    this.persist();
    this.emit();
  }
}

export const ledgerStore = new LedgerStore();

export function useLedger(): Snapshot {
  return useSyncExternalStore(ledgerStore.subscribe, ledgerStore.getSnapshot, ledgerStore.getSnapshot);
}

// ---------------------------------------------------------------- selectors

export {
  allEvents,
  customerViews,
  creditRemaining,
  creditPaid,
  creditStatus,
  paymentUnallocated,
} from "./graph";

export function findView(graph: LedgerGraph, name: string): CustomerView | null {
  const customer = findCustomer(graph, name);
  return customer ? customerView(graph, customer) : null;
}

export function pendingTotal(graph: LedgerGraph): number {
  return customerViews(graph).reduce((total, view) => total + view.balance, 0);
}

export function todayTotals(graph: LedgerGraph) {
  const start = startOfToday();
  return graph.nodes.reduce(
    (acc, node) => {
      if (node.at < start) return acc;
      if (node.kind === "credit") acc.udhaar += node.amount;
      else acc.jama += node.amount;
      acc.count += 1;
      return acc;
    },
    { udhaar: 0, jama: 0, count: 0 },
  );
}

export function eventLabel(node: LedgerNode): string {
  return node.kind === "credit" ? t("khaata.udhaar") : t("khaata.jama");
}

export function formatDate(at: number): string {
  return new Date(at).toLocaleDateString("en-IN", { day: "2-digit", month: "short" });
}

export function formatTime(at: number): string {
  return new Date(at).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });
}

export function reminderMessage(view: CustomerView): string {
  // One grouping style for every amount in the WhatsApp text.
  const fmt = (value: number) => value.toLocaleString("en-IN");
  const lines = [
    t("reminder.greeting", { name: view.customer.name }),
    "",
    t("reminder.title"),
    t("reminder.due", { amount: fmt(view.balance) }),
  ];

  const open = view.credits.filter((credit) => creditRemaining(credit) > 0).slice(0, 6);
  if (open.length) {
    lines.push("");
    lines.push(t("reminder.bills"));
    open.forEach((credit) => {
      const paid = Math.round((credit.amount - creditRemaining(credit)) * 100) / 100;
      const items = credit.items.length ? ` (${credit.items.join(", ")})` : "";
      const paidText =
        paid > 0
          ? t("reminder.partial", {
              paid: fmt(paid),
              left: fmt(creditRemaining(credit)),
              amount: fmt(credit.amount),
            })
          : "";
      lines.push(`+₹${fmt(credit.amount)} ${formatDate(credit.at)}${items}${paidText}`);
    });
  }

  if (view.advance > 0) {
    lines.push("");
    lines.push(t("reminder.advance", { amount: fmt(view.advance) }));
  }

  lines.push("");
  lines.push(t("reminder.closing"));
  return lines.join("\n");
}

export function whatsappLink(view: CustomerView): string {
  const phone = view.customer.phone?.replace(/\D/g, "");
  const text = encodeURIComponent(reminderMessage(view));
  return phone ? `https://wa.me/${phone}?text=${text}` : `https://wa.me/?text=${text}`;
}
