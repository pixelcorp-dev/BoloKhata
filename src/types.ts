export type Direction = "udhaar" | "jama";
export type Source = "voice" | "tap";

/** A customer is a hub node: every credit and payment hangs off it. */
export interface CustomerNode {
  id: string;
  name: string;
  phone?: string;
  createdAt: number;
}

/** An edge between a credit and a payment, with the rupees that settled it. */
export interface Allocation {
  counterpartId: string;
  amount: number;
  at: number;
}

/** One udhaar bill. Never deleted, only settled by allocations. */
export interface CreditNode {
  id: string;
  customerId: string;
  kind: "credit";
  amount: number;
  items: string[];
  at: number;
  source: Source;
  allocations: Allocation[];
}

/** One payment received. May clear several credits, or leave an advance. */
export interface PaymentNode {
  id: string;
  customerId: string;
  kind: "payment";
  amount: number;
  at: number;
  source: Source;
  allocations: Allocation[];
}

export type LedgerNode = CreditNode | PaymentNode;
export type CreditStatus = "open" | "partial" | "paid";

export interface RestockItem {
  id: string;
  name: string;
  qty: number;
  unit: string;
  at: number;
  done: boolean;
}

export interface LedgerGraph {
  version: 2;
  customers: CustomerNode[];
  nodes: LedgerNode[];
  restock: RestockItem[];
}

/** A customer plus everything hanging off it, ready for the UI. */
export interface CustomerView {
  customer: CustomerNode;
  credits: CreditNode[];
  payments: PaymentNode[];
  events: LedgerNode[];
  /** rupees still owed: sum of unsettled credit */
  balance: number;
  /** money received beyond the current bills */
  advance: number;
  udhaarTotal: number;
  jamaTotal: number;
  lastAt: number | null;
}

/** Kept for the parser, which only needs a name to match against. */
export type Customer = CustomerNode;
