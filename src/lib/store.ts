import { useSyncExternalStore } from "react";
import type { Customer, CustomerBalance, LedgerState, RestockItem, Txn } from "../types";

const STORAGE_KEY = "bolokhata.ledger.v1";
const UNDO_WINDOW_MS = 10_000;

export interface Snapshot {
  state: LedgerState;
  undoUntil: number;
  undoLabel: string | null;
}

function newId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return `id-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function startOfToday(): number {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

function seedState(): LedgerState {
  const now = Date.now();
  const minutesAgo = (m: number) => now - m * 60_000;
  const make = (name: string, balance: number, items: string[], agoMin: number): [Customer, Txn] => {
    const customer: Customer = { id: newId(), name, createdAt: now - 86_400_000 * 30 };
    const txn: Txn = {
      id: newId(),
      customerId: customer.id,
      direction: "udhaar",
      amount: balance,
      items,
      at: minutesAgo(agoMin),
      source: "voice",
    };
    return [customer, txn];
  };

  const seeded = [
    make("Ramesh Sharma", 500, ["Atta 5 kilo", "Tel 1 litre"], 900),
    make("Sunita didi", 370, ["Doodh", "Chini"], 640),
    make("Ramesh Verma", 210, ["Biscuit", "Namkeen"], 420),
    make("Anil bhai", 150, ["Sabun", "Surf"], 200),
    make("Irfan", 85, ["Cold drink"], 90),
    make("Meena didi", 0, ["Bread"], 1500),
  ];

  const customers = seeded.map(([c]) => c);
  const txns = seeded.map(([, t]) => t);
  // Meena didi cleared her khaata earlier this week.
  txns.push({
    id: newId(),
    customerId: customers[5].id,
    direction: "jama",
    amount: 120,
    items: [],
    at: minutesAgo(1500),
    source: "voice",
  });

  return {
    customers,
    txns,
    restock: [
      { id: newId(), name: "Fortune Oil", qty: 2, unit: "peti", at: minutesAgo(180), done: false },
      { id: newId(), name: "Amul Butter", qty: 1, unit: "peti", at: minutesAgo(300), done: false },
      { id: newId(), name: "Tata Salt", qty: 4, unit: "packet", at: minutesAgo(1200), done: true },
    ],
  };
}

function loadState(): LedgerState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return seedState();
    const parsed = JSON.parse(raw) as LedgerState;
    if (!parsed || !Array.isArray(parsed.customers) || !Array.isArray(parsed.txns)) {
      return seedState();
    }
    if (!Array.isArray(parsed.restock)) parsed.restock = [];
    return parsed;
  } catch {
    return seedState();
  }
}

class LedgerStore {
  private snapshot: Snapshot;
  private listeners = new Set<() => void>();
  private history: { state: LedgerState; label: string }[] = [];

  constructor() {
    this.snapshot = { state: loadState(), undoUntil: 0, undoLabel: null };
  }

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  getSnapshot = (): Snapshot => this.snapshot;

  private commit(next: LedgerState, undoLabel: string | null) {
    this.undoUntilSync();
    if (undoLabel) {
      this.history.push({ state: this.snapshot.state, label: undoLabel });
      this.history = this.history.slice(-10);
    }
    this.snapshot = {
      state: next,
      undoUntil: undoLabel ? Date.now() + UNDO_WINDOW_MS : 0,
      undoLabel,
    };
    this.persist();
    this.emit();
  }

  /** Called before a new write so an expired undo window closes. */
  private undoUntilSync() {
    if (this.snapshot.undoUntil && Date.now() > this.snapshot.undoUntil) {
      this.snapshot = { ...this.snapshot, undoUntil: 0, undoLabel: null };
      this.history = [];
    }
  }

  private persist() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.snapshot.state));
    } catch {
      // Storage full or blocked — the session still works in memory.
    }
  }

  private emit() {
    this.listeners.forEach((l) => l());
  }

  private upsertCustomer(state: LedgerState, name: string): { state: LedgerState; customer: Customer } {
    const existing = state.customers.find(
      (c) => c.name.trim().toLowerCase() === name.trim().toLowerCase(),
    );
    if (existing) return { state, customer: existing };
    const customer: Customer = { id: newId(), name: name.trim(), createdAt: Date.now() };
    return { state: { ...state, customers: [...state.customers, customer] }, customer };
  }

  addUdhaar(name: string, amount: number, items: string[], source: "voice" | "tap" = "voice") {
    const withCustomer = this.upsertCustomer(this.snapshot.state, name);
    const { customer } = withCustomer;
    const txn: Txn = {
      id: newId(),
      customerId: customer.id,
      direction: "udhaar",
      amount,
      items,
      at: Date.now(),
      source,
    };
    const next: LedgerState = { ...withCustomer.state, txns: [...withCustomer.state.txns, txn] };
    this.commit(next, `${customer.name}: +₹${amount}`);
    return { customer, txn };
  }

  addJama(name: string, amount: number, source: "voice" | "tap" = "voice") {
    const withCustomer = this.upsertCustomer(this.snapshot.state, name);
    const { customer } = withCustomer;
    const txn: Txn = {
      id: newId(),
      customerId: customer.id,
      direction: "jama",
      amount,
      items: [],
      at: Date.now(),
      source,
    };
    const next: LedgerState = { ...withCustomer.state, txns: [...withCustomer.state.txns, txn] };
    this.commit(next, `${customer.name}: jama ₹${amount}`);
    return { customer, txn };
  }

  addRestock(name: string, qty: number, unit: string) {
    const item: RestockItem = {
      id: newId(),
      name,
      qty,
      unit,
      at: Date.now(),
      done: false,
    };
    const next: LedgerState = { ...this.snapshot.state, restock: [item, ...this.snapshot.state.restock] };
    this.commit(next, `Restock: ${qty} ${unit} ${name}`);
    return item;
  }

  toggleRestock(id: string) {
    const restock = this.snapshot.state.restock.map((item) =>
      item.id === id ? { ...item, done: !item.done } : item,
    );
    this.snapshot = {
      ...this.snapshot,
      state: { ...this.snapshot.state, restock },
    };
    this.persist();
    this.emit();
  }

  setPhone(customerId: string, phone: string) {
    const customers = this.snapshot.state.customers.map((customer) =>
      customer.id === customerId ? { ...customer, phone: phone.replace(/[^\d+]/g, "") } : customer,
    );
    this.snapshot = { ...this.snapshot, state: { ...this.snapshot.state, customers } };
    this.persist();
    this.emit();
  }

  undo(): { label: string } | null {
    const last = this.history.pop();
    if (!last) return null;
    this.snapshot = { state: last.state, undoUntil: 0, undoLabel: null };
    this.persist();
    this.emit();
    return { label: last.label };
  }

  resetDemo() {
    this.history = [];
    this.snapshot = { state: seedState(), undoUntil: 0, undoLabel: null };
    this.persist();
    this.emit();
  }
}

export const ledgerStore = new LedgerStore();

export function useLedger(): Snapshot {
  return useSyncExternalStore(ledgerStore.subscribe, ledgerStore.getSnapshot, ledgerStore.getSnapshot);
}

// ---------------------------------------------------------------- selectors

export function customerBalances(state: LedgerState): CustomerBalance[] {
  return state.customers
    .map((customer) => {
      const entries = state.txns
        .filter((t) => t.customerId === customer.id)
        .sort((a, b) => b.at - a.at);
      const udhaar = entries
        .filter((t) => t.direction === "udhaar")
        .reduce((sum, t) => sum + t.amount, 0);
      const jama = entries
        .filter((t) => t.direction === "jama")
        .reduce((sum, t) => sum + t.amount, 0);
      return {
        customer,
        udhaar,
        jama,
        balance: Math.max(0, Math.round((udhaar - jama) * 100) / 100),
        entries,
        lastAt: entries.length ? entries[0].at : null,
      };
    })
    .sort((a, b) => b.balance - a.balance || a.customer.name.localeCompare(b.customer.name));
}

export function findBalance(state: LedgerState, name: string): CustomerBalance | null {
  const target = name.trim().toLowerCase();
  return (
    customerBalances(state).find(
      (b) => b.customer.name.trim().toLowerCase() === target,
    ) ?? null
  );
}

export function todayTotals(state: LedgerState) {
  const start = startOfToday();
  return state.txns.reduce(
    (acc, txn) => {
      if (txn.at < start) return acc;
      if (txn.direction === "udhaar") acc.udhaar += txn.amount;
      else acc.jama += txn.amount;
      acc.count += 1;
      return acc;
    },
    { udhaar: 0, jama: 0, count: 0 },
  );
}

export function pendingTotal(state: LedgerState): number {
  return customerBalances(state).reduce((sum, b) => sum + b.balance, 0);
}

export function formatDate(at: number): string {
  return new Date(at).toLocaleDateString("en-IN", { day: "2-digit", month: "short" });
}

export function formatTime(at: number): string {
  return new Date(at).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });
}

export function reminderMessage(balance: CustomerBalance): string {
  const lines = [
    `Namaste ${balance.customer.name} ji 🙏`,
    "",
    "BoloKhata hisaab:",
    `Udhaar baaki: ₹${balance.balance.toLocaleString("en-IN")}`,
  ];
  const recent = balance.entries.slice(0, 4);
  if (recent.length) {
    lines.push("");
    lines.push("Recent entries:");
    recent.forEach((entry) => {
      const sign = entry.direction === "udhaar" ? "+" : "−";
      const items = entry.items.length ? ` (${entry.items.join(", ")})` : "";
      lines.push(`${sign}₹${entry.amount} ${formatDate(entry.at)}${items}`);
    });
  }
  lines.push("");
  lines.push("Kripya payment kar dijiye. Dhanyavaad!");
  return lines.join("\n");
}

export function whatsappLink(balance: CustomerBalance): string {
  const phone = balance.customer.phone?.replace(/\D/g, "");
  const text = encodeURIComponent(reminderMessage(balance));
  return phone ? `https://wa.me/${phone}?text=${text}` : `https://wa.me/?text=${text}`;
}
