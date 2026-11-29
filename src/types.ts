export type Direction = "udhaar" | "jama";

export interface Customer {
  id: string;
  name: string;
  phone?: string;
  createdAt: number;
}

export interface Txn {
  id: string;
  customerId: string;
  direction: Direction;
  amount: number;
  items: string[];
  at: number;
  source: "voice" | "tap";
}

export interface RestockItem {
  id: string;
  name: string;
  qty: number;
  unit: string;
  at: number;
  done: boolean;
}

export interface LedgerState {
  customers: Customer[];
  txns: Txn[];
  restock: RestockItem[];
}

export interface CustomerBalance {
  customer: Customer;
  udhaar: number;
  jama: number;
  balance: number;
  entries: Txn[];
  lastAt: number | null;
}
