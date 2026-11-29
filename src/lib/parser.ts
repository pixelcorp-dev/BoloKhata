import type { Customer } from "../types";
import { findNumbers, isMoneyWord, MEASURE_UNITS, tokenize } from "./numbers";

export type Direction = "udhaar" | "jama";

export type PendingIntent =
  | {
      kind: "customer";
      direction: Direction;
      amount: number;
      items: string[];
      candidates: string[];
    }
  | {
      kind: "amount";
      direction: Direction;
      customerName: string;
      items: string[];
      candidates: number[];
    };

export type Command =
  | {
      type: "log";
      direction: Direction;
      customerName: string;
      amount: number;
      items: string[];
      corrected: boolean;
    }
  | { type: "restock"; name: string; qty: number; unit: string }
  | { type: "query"; customerName: string | null }
  | { type: "undo" }
  | { type: "clarify"; question: string; pending: PendingIntent }
  | { type: "ignored"; reason: string };

/** Verbs that mean "this is a retail command", used as the hands-free noise gate. */
const ACTION_VERBS = [
  "likho", "likh", "likhdo", "likh do", "likhde", "jodo", "jod", "jod do",
  "kaato", "kato", "kaat do", "jama", "jamaa", "jama kar", "jama kar do",
  "jama karo", "baaki", "baki", "mangwana", "mangwani", "mangwao", "mangwa",
  "mangao", "manga do", "bhej", "bhejo", "bhej do", "hatao", "hata", "hata do",
  "hatado", "kitna", "kitne", "hisaab", "hisab", "order", "restock", "stock",
  "daal", "dal", "dal do", "daal do", "chadhao", "chada", "chadha do",
  "pucho", "batao", "bata do", "clear", "paid", "chukaya", "chuka", "bhugtan",
  "settle", "la do", "laana", "lagao", "udhaar", "udhar",
];

const UNDO_WORDS = ["hatao", "hata", "hata do", "hata de", "undo", "rollback", "wapas karo"];
const QUERY_WORDS = [
  "kis kis", "kis-kis", "kaun kaun", "kitna baaki", "kitne baaki",
  "kitna baki", "kitne baki", "hisaab", "hisab", "ledger",
  "list bhej", "reminder", "khaata batao", "baaki batao",
];
const RESTOCK_WORDS = [
  "mangwana", "mangwani", "mangwao", "mangwa", "mangao", "manga do",
  "order", "restock", "stock", "laana", "la do", "kal ke liye",
];
const SETTLE_WORDS = [
  "jama", "jamaa", "jama kar", "jama karo", "jama kar do", "paid", "clear",
  "bhugtan", "chuka", "chukaya", "settle", "de diya", "de diye", "wapas kar",
  "paisa diya", "paisa de diya",
];
const REPAIR_CUES = ["nahi", "nahin", "nai", "matlab", "sorry", "galat", "arre nahi"];

const NAME_STOPWORDS = new Set([
  "aaj", "kal", "abhi", "parso", "subah", "shaam", "raat", "kis", "kis-kis",
  "kaun", "kaunse", "sab", "sabka", "total", "kitna", "kitne", "udhaar", "udhar",
  "baaki", "baki", "hisaab", "hisab", "ledger", "list", "reminder", "ek", "aur",
  "please", "plz", "bhaiya", "sahab",
]);

const ITEM_FILLERS = new Set([
  "aur", "and", "ka", "ke", "ki", "ko", "mein", "me", "se", "hai", "hain", "tha",
  "the", "ho", "gaya", "gayi", "gaye", "likho", "likh", "likhdo", "likh", "jodo",
  "jod", "chadhao", "chada", "kar", "karo", "do", "dedo", "de", "diya", "diye",
  "aaj", "kal", "abhi", "bhi", "please", "plz", "udhaar", "udhar", "khaate",
  "khate", "khaata", "khata", "credit", "jama", "jamaa", "total", "haan", "toh",
  "to", "bahut", "sirf", "jaldi", "wapas", "wala", "wali", "rupaye", "rupaya",
  "rupee", "rupees", "rupya", "rupay", "paisa", "paise", "rs", "mangwana",
  "mangwani", "mangao", "mangwao", "order", "karna", "karni", "chahiye", "liye",
  "ke", "stock", "restock", "lo", "le", "dena", "dijiye", "kijiye", "raha", "rahi",
  "rahe", "batao", "bata", "bhej", "bhejo",
]);

/** Verbs that make a following "do"/"de" grammatical rather than a number. */
const VERBS_BEFORE_PARTICLE = new Set([
  "kar", "karo", "kijiye", "likh", "likho", "jama", "jamaa", "bhej", "bhejo",
  "hata", "hatao", "mangwa", "mangwao", "mangao", "mangwana", "la", "le", "daal",
  "dal", "chadha", "chadhao", "de", "dijiye", "bata", "batao", "jod", "jodo",
  "kato", "kaato", "order", "pucho", "lagao",
]);

function dropFillerParticles(tokens: string[]): string[] {
  return tokens.filter((token, i) => {
    if (token !== "do" && token !== "de") return true;
    return !(i > 0 && VERBS_BEFORE_PARTICLE.has(tokens[i - 1]));
  });
}

function has(padded: string, phrases: string[]): boolean {
  return phrases.some((p) => padded.includes(` ${p} `));
}

export function hasActionVerb(text: string): boolean {
  const padded = ` ${tokenize(text).join(" ")} `;
  return has(padded, ACTION_VERBS);
}

function titleCase(value: string): string {
  return value
    .split(" ")
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

export function normalizeName(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^\p{L}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function filterNameTokens(tokens: string[]): string[] {
  return tokens.filter(
    (t) =>
      t.length > 1 &&
      !NAME_STOPWORDS.has(t) &&
      !ITEM_FILLERS.has(t) &&
      !/^\d+$/.test(t) &&
      !has(` ${t} `, UNDO_WORDS) &&
      !has(` ${t} `, QUERY_WORDS) &&
      !has(` ${t} `, RESTOCK_WORDS),
  );
}

/** Pulls the customer name out of "Ramesh Sharma ke khaate mein …". */
function guessNameFromText(text: string): string | null {
  const possessive =
    /\b([a-z]+(?:\s+[a-z]+){0,2})\s+(?:ke\s+khaate|ke\s+khate|ke\s+khaata|ke\s+khata|ka\s+khaata|ka\s+khaate|ka\s+hisaab|ke\s+hisaab|ka\s+hisab|ke\s+hisab|ka\s+baaki|ka|ke|ki|ko)\b/g;
  // Speech often keeps the capital letter on a name; the pattern is lowercase.
  const haystack = text.toLowerCase();
  let match: RegExpExecArray | null;
  let best: string | null = null;
  while ((match = possessive.exec(haystack)) !== null) {
    const tokens = filterNameTokens(match[1].split(/\s+/));
    if (tokens.length > 0) best = tokens.slice(-3).join(" ");
  }
  if (best) return best;

  // Fallback: leading words that are not numbers, money or verbs.
  const leading: string[] = [];
  for (const token of tokenize(text)) {
    if (/^\d/.test(token) || isMoneyWord(token) || token in MEASURE_UNITS) break;
    if (ITEM_FILLERS.has(token) || token.length < 2) {
      if (leading.length > 0) break;
      continue;
    }
    leading.push(token);
    if (leading.length === 3) break;
  }
  const tokens = filterNameTokens(leading);
  return tokens.length ? tokens.join(" ") : null;
}

function matchCustomers(guess: string, customers: Customer[]): Customer[] {
  const g = normalizeName(guess).split(" ").filter(Boolean);
  if (g.length === 0) return [];
  return customers.filter((c) => {
    const ct = normalizeName(c.name).split(" ").filter(Boolean);
    const guessInside = g.every((t) => ct.includes(t));
    const customerInside = ct.every((t) => g.includes(t));
    return guessInside || customerInside;
  });
}

function extractItems(tokens: string[]): string[] {
  const groups: string[][] = [[]];
  for (const token of tokens) {
    if (token === "aur") {
      groups.push([]);
      continue;
    }
    if (ITEM_FILLERS.has(token) || isMoneyWord(token) || token in MEASURE_UNITS) continue;
    groups[groups.length - 1].push(token);
  }
  return groups
    .map((g) => g.join(" ").trim())
    .filter((g) => g.length > 1)
    .map(titleCase);
}

function directionOf(padded: string): Direction {
  return has(padded, SETTLE_WORDS) ? "jama" : "udhaar";
}

function parseLedger(text: string, customers: Customer[]): Command {
  const tokens = dropFillerParticles(tokenize(text));
  const padded = ` ${tokens.join(" ")} `;
  const direction = directionOf(padded);

  // ---- conversational repair: "200, nahi 250"
  let amountTokens = tokens;
  let corrected = false;
  let cueIndex = -1;
  tokens.forEach((t, i) => {
    if (REPAIR_CUES.includes(t)) cueIndex = i;
  });
  if (cueIndex >= 0) {
    const after = tokens.slice(cueIndex + 1);
    if (after.some((t) => /^\d/.test(t) || findNumbers([t]).length > 0)) {
      amountTokens = after;
      corrected = true;
    }
  }

  const numbers = findNumbers(amountTokens);
  const moneyNumbers = numbers.filter((n) => n.money);
  const pool = moneyNumbers.length > 0 ? moneyNumbers : numbers;
  if (pool.length === 0) {
    return {
      type: "ignored",
      reason: 'Rakam samajh nahi aayi. Jaise boliye: "Ramesh ke khaate mein 140 likho."',
    };
  }

  const uniqueValues = Array.from(new Set(pool.map((n) => n.value)));
  if (uniqueValues.length > 1) {
    const name = guessNameFromText(text);
    if (!name) {
      return {
        type: "ignored",
        reason: 'Pehle naam boliye, phir rakam — "Ramesh ke khaate mein 140 likho".',
      };
    }
    const canonical = matchCustomers(name, customers)[0]?.name ?? titleCase(name);
    return {
      type: "clarify",
      question: `${uniqueValues.join(" ya ")}? Kaun si rakam likhu?`,
      pending: {
        kind: "amount",
        direction,
        customerName: canonical,
        items: extractItems(amountTokens.slice(pool[0].end)),
        candidates: uniqueValues.slice(0, 4),
      },
    };
  }

  const chosen = pool[0];
  const items = extractItems(amountTokens.slice(chosen.end));

  const guess = guessNameFromText(text);
  if (!guess) {
    return {
      type: "ignored",
      reason: 'Kiska khaata? Naam ke saath boliye — "Ramesh Sharma ke khaate mein 140 likho."',
    };
  }

  const matches = matchCustomers(guess, customers);
  if (matches.length > 1) {
    return {
      type: "clarify",
      question: `${matches.map((m) => m.name).join(" ya ")}?`,
      pending: {
        kind: "customer",
        direction,
        amount: chosen.value,
        items,
        candidates: matches.slice(0, 4).map((m) => m.name),
      },
    };
  }

  return {
    type: "log",
    direction,
    customerName: matches.length === 1 ? matches[0].name : titleCase(guess),
    amount: chosen.value,
    items,
    corrected,
  };
}

function parseRestock(text: string): Command {
  const tokens = dropFillerParticles(tokenize(text));
  const numbers = findNumbers(tokens);
  const withUnit = numbers.find((n) => n.unit);
  const chosen = withUnit ?? numbers[0];
  const qty = chosen ? chosen.value : 1;
  const unit = chosen?.unit ?? "packet";
  const after = chosen ? tokens.slice(chosen.end) : tokens;

  const words: string[] = [];
  for (const token of after) {
    if (ITEM_FILLERS.has(token) || token in MEASURE_UNITS || isMoneyWord(token)) continue;
    if (has(` ${token} `, RESTOCK_WORDS) || has(` ${token} `, ACTION_VERBS)) continue;
    if (/^\d/.test(token)) continue;
    words.push(token);
  }

  const name = titleCase(words.join(" ").trim()) || "Item";
  return { type: "restock", name, qty, unit };
}

function parseQuery(text: string, customers: Customer[]): Command {
  const guess = guessNameFromText(text);
  if (!guess) return { type: "query", customerName: null };
  const matches = matchCustomers(guess, customers);
  return { type: "query", customerName: matches.length ? matches[0].name : titleCase(guess) };
}

/** Splits "… chini likho, aur kal ke liye 2 peti oil mangwana hai" into two clauses. */
function splitCompound(tokens: string[]): { ledger: string[]; restock: string[] } | null {
  const padded = ` ${tokens.join(" ")} `;
  const restockAt = tokens.findIndex(
    (t) =>
      ["mangwana", "mangwani", "mangwao", "mangwa", "mangao", "order", "restock", "stock"].includes(t),
  );
  if (restockAt < 0) return null;
  const hasLedger =
    has(padded, ["likho", "likh do", "jodo", "udhaar", "udhar", "khaate", "jama", "jamaa", "jama kar"]);
  if (!hasLedger) return null;

  let start = restockAt;
  while (start > 0 && tokens[start - 1] !== "aur") start -= 1;
  if (start === 0) return null;

  const restock = tokens.slice(start);
  const ledger = tokens.slice(0, start - 1);
  if (ledger.length === 0 || restock.length === 0) return null;
  return { ledger, restock };
}

export interface ParseOptions {
  /** Hands-free mode ignores speech without a retail command verb. */
  requireVerb?: boolean;
}

export function parseCommands(
  raw: string,
  customers: Customer[],
  options: ParseOptions = {},
): Command[] {
  const tokens = tokenize(raw);
  if (tokens.length === 0) {
    return [{ type: "ignored", reason: "Kuch sunai nahi diya." }];
  }
  const padded = ` ${tokens.join(" ")} `;

  if (options.requireVerb && !has(padded, ACTION_VERBS)) {
    return [{ type: "ignored", reason: "Chatter ignore kiya — command verb nahi mila." }];
  }

  if (has(padded, UNDO_WORDS) || (padded.includes(" galti ") && padded.includes(" pichl"))) {
    return [{ type: "undo" }];
  }

  const compound = splitCompound(tokens);
  if (compound) {
    return [parseLedger(compound.ledger.join(" "), customers), parseRestock(compound.restock.join(" "))];
  }

  if (has(padded, QUERY_WORDS) || / kitna .*baaki | kis kis /.test(padded)) {
    return [parseQuery(raw, customers)];
  }

  if (has(padded, RESTOCK_WORDS)) {
    return [parseRestock(raw)];
  }

  return [parseLedger(raw, customers)];
}

/** Resolves a "Ramesh Sharma ya Ramesh Verma?" or "50 ya 15?" answer. */
export function resolvePending(
  pending: PendingIntent,
  answer: string,
  customers: Customer[],
): Command | null {
  const tokens = tokenize(answer);
  const padded = ` ${tokens.join(" ")} `;

  if (pending.kind === "customer") {
    const matches = matchCustomers(answer, customers).filter((c) =>
      pending.candidates.includes(c.name),
    );
    const picked =
      matches.length === 1
        ? matches[0].name
        : pending.candidates.find((c) =>
            normalizeName(c)
              .split(" ")
              .every((t) => padded.includes(` ${t} `)),
          );
    if (!picked) return null;
    return {
      type: "log",
      direction: pending.direction,
      customerName: picked,
      amount: pending.amount,
      items: pending.items,
      corrected: false,
    };
  }

  const numbers = findNumbers(tokens).map((n) => n.value);
  const picked = numbers.find((v) => pending.candidates.includes(v));
  const canonical = matchCustomers(pending.customerName, customers)[0]?.name ?? pending.customerName;
  if (picked === undefined) {
    if (pending.candidates.length === 1) {
      return {
        type: "log",
        direction: pending.direction,
        customerName: canonical,
        amount: pending.candidates[0],
        items: pending.items,
        corrected: false,
      };
    }
    return null;
  }
  return {
    type: "log",
    direction: pending.direction,
    customerName: canonical,
    amount: picked,
    items: pending.items,
    corrected: false,
  };
}
