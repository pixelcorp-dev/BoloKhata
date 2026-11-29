import type {
  Allocation,
  CreditNode,
  CreditStatus,
  CustomerNode,
  CustomerView,
  LedgerGraph,
  LedgerNode,
  PaymentNode,
  RestockItem,
  Source,
} from "../types";

const MINUTE_MS = 60_000;

let fallbackCounter = 0;

export function newId(prefix: string): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return `${prefix}-${crypto.randomUUID()}`;
  fallbackCounter += 1;
  return `${prefix}-${Date.now()}-${fallbackCounter}`;
}

const round = (value: number) => Math.round(value * 100) / 100;
const norm = (value: string) => value.trim().toLowerCase();

export function emptyGraph(): LedgerGraph {
  return { version: 2, customers: [], nodes: [], restock: [] };
}

export function findCustomer(graph: LedgerGraph, name: string): CustomerNode | undefined {
  return graph.customers.find((customer) => norm(customer.name) === norm(name));
}

function sumAllocated(node: { allocations: Allocation[] }): number {
  return round(node.allocations.reduce((total, allocation) => total + allocation.amount, 0));
}

export function creditPaid(credit: CreditNode): number {
  return Math.min(credit.amount, sumAllocated(credit));
}

export function creditRemaining(credit: CreditNode): number {
  return round(Math.max(0, credit.amount - creditPaid(credit)));
}

export function creditStatus(credit: CreditNode): CreditStatus {
  const paid = creditPaid(credit);
  if (paid <= 0) return "open";
  return paid >= credit.amount ? "paid" : "partial";
}

export function paymentUnallocated(payment: PaymentNode): number {
  return round(Math.max(0, payment.amount - sumAllocated(payment)));
}

/** Adds the allocation edge on both node types, keeping the graph symmetric. */
function link(
  nodes: LedgerNode[],
  creditId: string,
  paymentId: string,
  amount: number,
  at: number,
): LedgerNode[] {
  return nodes.map((node) => {
    if (node.id === creditId) {
      return { ...node, allocations: [...node.allocations, { counterpartId: paymentId, amount, at }] };
    }
    if (node.id === paymentId) {
      return { ...node, allocations: [...node.allocations, { counterpartId: creditId, amount, at }] };
    }
    return node;
  });
}

function nodeById(nodes: LedgerNode[], id: string, kind: "credit"): CreditNode | undefined;
function nodeById(nodes: LedgerNode[], id: string, kind: "payment"): PaymentNode | undefined;
function nodeById(nodes: LedgerNode[], id: string, kind: "credit" | "payment"): LedgerNode | undefined {
  return nodes.find((node) => node.id === id && node.kind === kind);
}

export interface CreditInput {
  customerName: string;
  customerId?: string;
  amount: number;
  items?: string[];
  at?: number;
  source?: Source;
}

export interface CreditResult {
  graph: LedgerGraph;
  customer: CustomerNode;
  credit: CreditNode;
  /** rupees of this bill that an earlier advance already covered */
  appliedFromAdvance: number;
}

/**
 * Creates a customer (if new) plus one credit node. Any unallocated payment the
 * customer already has is applied oldest-first, so an advance settles a later
 * bill without a second entry.
 */
export function addCredit(graph: LedgerGraph, input: CreditInput): CreditResult {
  const at = input.at ?? Date.now();
  const amount = round(Math.max(0, input.amount));
  const existing = input.customerId
    ? graph.customers.find((customer) => customer.id === input.customerId)
    : findCustomer(graph, input.customerName);
  const customer: CustomerNode =
    existing ?? { id: input.customerId ?? newId("cust"), name: input.customerName.trim(), createdAt: at };
  const customers = existing ? graph.customers : [...graph.customers, customer];

  const credit: CreditNode = {
    id: newId("credit"),
    customerId: customer.id,
    kind: "credit",
    amount,
    items: input.items ?? [],
    at,
    source: input.source ?? "voice",
    allocations: [],
  };

  let nodes: LedgerNode[] = [...graph.nodes, credit];
  let applied = 0;

  if (amount > 0) {
    const advances = nodes
      .filter((node): node is PaymentNode => node.kind === "payment" && node.customerId === customer.id)
      .sort((a, b) => a.at - b.at);
    for (const payment of advances) {
      if (applied >= amount) break;
      const available = paymentUnallocated(payment);
      if (available <= 0) continue;
      const take = round(Math.min(available, amount - applied));
      nodes = link(nodes, credit.id, payment.id, take, at);
      applied = round(applied + take);
    }
  }

  return {
    graph: { ...graph, customers, nodes },
    customer,
    credit: nodeById(nodes, credit.id, "credit") as CreditNode,
    appliedFromAdvance: applied,
  };
}

export interface PaymentInput {
  customerName: string;
  customerId?: string;
  amount: number;
  at?: number;
  source?: Source;
}

export interface PaymentResult {
  graph: LedgerGraph;
  customer: CustomerNode;
  payment: PaymentNode;
  /** credits this payment finished, oldest first */
  cleared: CreditNode[];
  applied: number;
  leftover: number;
}

/**
 * Records a payment and settles outstanding credits oldest-first. The paid
 * credits stay in the graph with their allocation edges — nothing is deleted.
 */
export function addPayment(graph: LedgerGraph, input: PaymentInput): PaymentResult {
  const at = input.at ?? Date.now();
  const amount = round(Math.max(0, input.amount));
  const existing = input.customerId
    ? graph.customers.find((customer) => customer.id === input.customerId)
    : findCustomer(graph, input.customerName);
  const customer: CustomerNode =
    existing ?? { id: input.customerId ?? newId("cust"), name: input.customerName.trim(), createdAt: at };
  const customers = existing ? graph.customers : [...graph.customers, customer];

  const payment: PaymentNode = {
    id: newId("payment"),
    customerId: customer.id,
    kind: "payment",
    amount,
    at,
    source: input.source ?? "voice",
    allocations: [],
  };

  let nodes: LedgerNode[] = [...graph.nodes, payment];
  const outstanding = nodes
    .filter((node): node is CreditNode => node.kind === "credit" && node.customerId === customer.id)
    .filter((credit) => creditRemaining(credit) > 0)
    .sort((a, b) => a.at - b.at);

  let left = amount;
  for (const credit of outstanding) {
    if (left <= 0) break;
    const need = creditRemaining(credit);
    const take = round(Math.min(need, left));
    if (take <= 0) continue;
    nodes = link(nodes, credit.id, payment.id, take, at);
    left = round(left - take);
  }

  const creditsAfter = nodes.filter(
    (node): node is CreditNode => node.kind === "credit" && node.customerId === customer.id,
  );
  const cleared = creditsAfter
    .filter((credit) => creditRemaining(credit) === 0 && credit.allocations.some((a) => a.counterpartId === payment.id))
    .sort((a, b) => a.at - b.at);

  return {
    graph: { ...graph, customers, nodes },
    customer,
    payment: nodeById(nodes, payment.id, "payment") as PaymentNode,
    cleared,
    applied: round(amount - left),
    leftover: round(left),
  };
}

export function customerView(graph: LedgerGraph, customer: CustomerNode): CustomerView {
  const credits = graph.nodes
    .filter((node): node is CreditNode => node.kind === "credit" && node.customerId === customer.id)
    .sort((a, b) => b.at - a.at);
  const payments = graph.nodes
    .filter((node): node is PaymentNode => node.kind === "payment" && node.customerId === customer.id)
    .sort((a, b) => b.at - a.at);
  const events = [...credits, ...payments].sort((a, b) => b.at - a.at);

  return {
    customer,
    credits,
    payments,
    events,
    balance: round(credits.reduce((total, credit) => total + creditRemaining(credit), 0)),
    advance: round(payments.reduce((total, payment) => total + paymentUnallocated(payment), 0)),
    udhaarTotal: round(credits.reduce((total, credit) => total + credit.amount, 0)),
    jamaTotal: round(payments.reduce((total, payment) => total + payment.amount, 0)),
    lastAt: events[0]?.at ?? null,
  };
}

export function customerViews(graph: LedgerGraph): CustomerView[] {
  return graph.customers
    .map((customer) => customerView(graph, customer))
    .sort((a, b) => b.balance - a.balance || a.customer.name.localeCompare(b.customer.name));
}

export function allEvents(graph: LedgerGraph): LedgerNode[] {
  return [...graph.nodes].sort((a, b) => b.at - a.at);
}

export function findView(graph: LedgerGraph, name: string): CustomerView | null {
  const customer = findCustomer(graph, name);
  return customer ? customerView(graph, customer) : null;
}

// ------------------------------------------------------------------- seed

/** Demo graph: a partially paid bill, a settled bill, and open balances. */
export function seedDemoGraph(now = Date.now()): LedgerGraph {
  const ago = (minutes: number) => now - minutes * MINUTE_MS;
  let graph = emptyGraph();

  const credit = (name: string, amount: number, items: string[], agoMin: number) => {
    graph = addCredit(graph, { customerName: name, amount, items, at: ago(agoMin) }).graph;
  };
  const pay = (name: string, amount: number, agoMin: number) => {
    graph = addPayment(graph, { customerName: name, amount, at: ago(agoMin) }).graph;
  };

  // Ramesh: two bills, one partly paid — the graph keeps both.
  credit("Ramesh Sharma", 300, ["Atta 5 kilo"], 4_320);
  credit("Ramesh Sharma", 350, ["Tel 1 litre"], 370);
  pay("Ramesh Sharma", 150, 120);

  credit("Sunita didi", 370, ["Doodh", "Chini"], 640);
  credit("Ramesh Verma", 210, ["Biscuit", "Namkeen"], 420);
  credit("Anil bhai", 150, ["Sabun", "Surf"], 200);
  credit("Irfan", 85, ["Cold drink"], 90);

  // Meena didi: an old bill and the payment that settled it — a clean audit trail.
  credit("Meena didi", 120, ["Bread"], 2_880);
  pay("Meena didi", 120, 1_500);

  const restock: RestockItem[] = [
    { id: newId("restock"), name: "Fortune Oil", qty: 2, unit: "peti", at: ago(180), done: false },
    { id: newId("restock"), name: "Amul Butter", qty: 1, unit: "peti", at: ago(300), done: false },
    { id: newId("restock"), name: "Tata Salt", qty: 4, unit: "packet", at: ago(1_200), done: true },
  ];

  return { ...graph, restock };
}

// -------------------------------------------------------------- migration

interface LegacyTxn {
  id?: string;
  customerId?: string;
  direction?: string;
  amount?: number;
  items?: string[];
  at?: number;
  source?: string;
}

interface LegacyState {
  customers?: Array<{ id?: string; name?: string; phone?: string; createdAt?: number }>;
  txns?: LegacyTxn[];
  restock?: Array<Partial<RestockItem>>;
}

/**
 * Replays the old flat ledger into the graph in chronological order, so an old
 * customer's balance and paid bills come out the same as before.
 */
export function migrateLegacy(legacy: unknown): LedgerGraph | null {
  const data = legacy as LegacyState | null;
  if (!data || !Array.isArray(data.customers) || !Array.isArray(data.txns)) return null;

  const customers: CustomerNode[] = data.customers
    .filter((customer) => customer && typeof customer.name === "string")
    .map((customer) => ({
      id: customer.id ?? newId("cust"),
      name: String(customer.name),
      phone: customer.phone ? String(customer.phone) : undefined,
      createdAt: Number(customer.createdAt) || Date.now(),
    }));

  const restock: RestockItem[] = Array.isArray(data.restock)
    ? data.restock
        .filter((item) => item && typeof item.name === "string")
        .map((item) => ({
          id: item.id ?? newId("restock"),
          name: String(item.name),
          qty: Number(item.qty) || 1,
          unit: String(item.unit ?? "packet"),
          at: Number(item.at) || Date.now(),
          done: Boolean(item.done),
        }))
    : [];

  let graph: LedgerGraph = { version: 2, customers, nodes: [], restock };

  const txns = [...data.txns].sort((a, b) => Number(a.at) - Number(b.at));
  for (const txn of txns) {
    const amount = Number(txn.amount);
    if (!Number.isFinite(amount) || amount <= 0) continue;
    const customer =
      customers.find((candidate) => candidate.id === txn.customerId) ?? undefined;
    if (!customer) continue;
    const at = Number(txn.at) || Date.now();
    const source: Source = txn.source === "tap" ? "tap" : "voice";
    const items = Array.isArray(txn.items) ? txn.items.map(String) : [];
    graph =
      txn.direction === "jama"
        ? addPayment(graph, { customerId: customer.id, customerName: customer.name, amount, at, source }).graph
        : addCredit(graph, {
            customerId: customer.id,
            customerName: customer.name,
            amount,
            items,
            at,
            source,
          }).graph;
  }

  return graph;
}
