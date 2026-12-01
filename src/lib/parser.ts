import type { Customer } from "../types";
import { findNumbers, isMoneyWord, isNumberToken, MEASURE_UNITS, tokenize } from "./numbers";
import { joinOr, t } from "./i18n";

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
  // ---- Hinglish (roman)
  "likho", "likh", "likhdo", "likh do", "likhde", "likhna", "likhwa", "likhwao",
  "likh dena", "jodo", "jod", "jod do", "jodna", "jama", "jamaa", "jama kar",
  "jama kar do", "jama karo", "jama karna", "jama hua", "jama hui", "baaki", "baki",
  "mangwana", "mangwani", "mangwao", "mangwa", "mangao", "mangana", "manga do",
  "manga de", "bhej", "bhejo", "bhej do", "bhej dena", "hatao", "hata", "hata do",
  "hatado", "hatana", "kitna", "kitne", "hisaab", "hisab", "hisaab do",
  "hisaab karo", "order", "restock", "stock", "stock karo", "restock karo",
  "supply", "supply karo", "daal", "dal", "dal do", "daal do", "chadhao", "chada",
  "chadha do", "badha", "badhao", "badha do", "ghata", "ghatao", "ghata do",
  "kaato", "kato", "kaat do", "kaatna", "kata", "pucho", "poocho", "batao",
  "bata do", "bata", "dikhao", "dikha do", "clear", "paid", "chukaya", "chuka",
  "chuka do", "bhugtan", "vasool", "wasool", "vasooli", "wusool", "milao",
  "mila do", "mil gaya", "aaya", "aaye", "mila", "mile", "la do", "laana", "lana",
  "lagao", "le lo", "lelo", "de do", "dedo", "udhaar", "udhar", "nikal", "nikalo",
  "nikaal do", "band karo", "kam karo", "add karo", "settle", "reminder",
  // ---- English
  "add", "adds", "added", "record", "log", "note", "enter", "write", "put",
  "charge", "bill", "debit", "credit", "owe", "owes", "owed", "due", "pending",
  "bought", "buy", "took", "take", "gave", "give", "given", "paid", "pay",
  "receive", "received", "collect", "collected", "settled", "cleared", "clear",
  "order", "ordered", "need", "needed", "bring", "deliver", "delivered", "send",
  "sent", "remind", "delete", "remove", "cancel", "update", "show", "tell", "ask",
  "check", "how", "who", "what",
  // ---- Devanagari
  "लिखो", "लिख", "लिख दो", "जोड़ो", "जोड़", "जोड़ दो", "जमा", "जमा करो",
  "हटाओ", "हटा", "हटा दो", "कितना", "कितने", "हिसाब", "हिसाब दो", "बाकी",
  "उधार", "दिया", "दिए", "दिये", "लिया", "लिए", "भेजा", "भेजे", "भेज दो",
  "मंगवाना", "मंगाना", "मंगाओ", "मंगवा दो", "मंगा दो", "करो", "कर", "काटो",
  "चढ़ाओ", "बताओ", "बता दो", "दिखाओ", "पूछो", "ऑर्डर", "रेस्टॉक", "स्टॉक",
  "दो", "दे", "दे दो", "मिला", "मिले", "वसूल", "वसूली", "भुगतान", "क्लियर",
];

const UNDO_WORDS = [
  "hatao", "hata", "hata do", "hata de", "hatado", "hatana", "undo", "rollback",
  "wapas karo", "wapis karo", "wapas lao", "wapas la do", "undo karo", "cancel karo",
  "cancel last", "rad karo", "radd karo", "mita do", "mitta do", "delete karo",
  "delete last", "remove last", "last entry", "pichli entry", "pichla hatao",
  "pichla wala hatao", "galti hui", "galat entry",
  "हटाओ", "हटा", "हटा दो", "वापस करो", "वापस लाओ", "अंडू", "रद्द करो",
  "मिटा दो", "पिछला हटाओ", "गलत एंट्री",
];
const QUERY_WORDS = [
  // ---- Hinglish
  "kis kis", "kis-kis", "kaun kaun", "kaun baaki", "kaun baqi", "kaun baki",
  "baaki kaun", "baki kaun", "kitna baaki", "kitne baaki", "kitna baki",
  "kitne baki", "kiska baaki", "kis ka baaki", "kitna udhaar", "kitne udhaar",
  "hisaab", "hisab", "hisaab batao", "hisaab do", "hisaab dikhao", "ledger",
  "khaata batao", "khata batao", "khaata dikhao", "khata dikhao", "baaki batao",
  "baki batao", "sabka", "sab ka", "sabka hisaab", "poora hisaab", "pura hisaab",
  "total kitna", "kul kitna", "kitna total", "list bhej", "list bhejo", "reminder",
  "reminder bhej", "yaad dilao", "pending list", "pending kaun", "kis ka udhaar",
  "kisne kitna", "kis ne kitna",
  // ---- English
  "who owes", "who owe", "who all", "who has", "who is due", "whos due",
  "who's due", "who is pending", "whos pending", "outstanding", "dues", "due list",
  "all dues", "pending list", "pending amount", "amount pending", "how much",
  "how many", "how much due", "how much pending", "total due", "total pending",
  "ledger summary", "account summary", "statement", "summary", "report",
  "check balance", "balance batao", "what is due", "whats due", "what's due",
  "what is pending", "whats pending", "what's pending", "show dues",
  // ---- Devanagari
  "कौन बाकी", "किस किस", "कितना बाकी", "कितने बाकी", "बाकी बताओ", "हिसाब",
  "हिसाब बताओ", "किसका उधार", "सबका", "सबका हिसाब", "खाता बताओ", "खाता दिखाओ",
  "कुल कितना", "लिस्ट", "रिमाइंडर",
];
const RESTOCK_WORDS = [
  "mangwana", "mangwani", "mangwao", "mangwa", "mangao", "mangana",
  "mangwa do", "manga do", "manga de", "mangwana hai", "mangwana hain",
  "order", "reorder", "restock", "stock", "stock up", "stock karo",
  "restock karo", "supply", "supply karo", "supply dena", "delivery", "deliver",
  "deliver karo", "laana", "lana", "la do", "lane hai", "lana hai", "laana hai",
  "kal ke liye", "kal ki list", "kal ka order", "aayega", "aayegi", "aana hai",
  "bhej dena",
  "मंगवाना", "मंगवानी", "मंगाओ", "मंगवा", "मंगाना", "मंगवा दो", "मंगा दो",
  "ऑर्डर", "रेस्टॉक", "स्टॉक", "सप्लाई", "कल के लिए", "कल की लिस्ट",
  "भेज देना", "लाना है", "आएगा", "आएगी",
];
const SETTLE_WORDS = [
  "jama", "jamaa", "jama kar", "jama karo", "jama kar do", "jama karna",
  "jama hua", "jama hui", "jama ho gaya", "paid", "clear", "cleared",
  "bhugtan", "chuka", "chukaya", "chuka do", "settle", "settled", "de diya",
  "de diye", "de gaya", "wapas kar", "wapas kiya", "paisa diya",
  "paisa de diya", "paise diye", "paisa mila", "paise mile", "paisa aaya",
  "paise aaye", "vasool", "wasool", "vasooli", "wusool", "mil gaya",
  "mil gaye", "receive", "received", "got", "collect", "collected",
  "collection", "returned", "gave back", "paid off", "paid up", "deposit",
  "deposited", "repaid", "refund", "transferred",
  "ada kiya", "ada kar diya", "ada kar do", "bhar diya", "de dala", "chukaye",
  // "Ramesh ne 500 pay kiya" — "pay" alone stays unknown, but the verb after it decides.
  "pay kiya", "pay kar", "pay kar diya", "pay kar do", "pay karna", "pay diya",
  "payment kiya", "payment kar", "payment kar diya", "payment kar do", "payment karna",
  "chukai", "jama kar diya", "jama kar diye", "jama kiya", "vasool ho gaya",
  "जमा", "जमा कर", "जमा करो", "मिला", "मिले", "पैसे मिले", "चुका", "चुकाया",
  "चुका दिया", "भुगतान", "क्लियर", "वसूल", "वसूली", "दे दिया", "वापस मिला",
  "अदा किया", "अदा कर दिया", "जमा कर दिया", "जमा किया", "वसूल हो गया",
];
/**
 * Stems of every "money came back" word, with the inflections that mean it.
 * "payed" is a common misspelling of "paid" and used to fall through to the
 * udhaar default, which doubled the customer's balance instead of clearing it.
 * Only inflected forms count, so a customer called "Payal" stays a name.
 */
const SETTLE_STEMS = [
  "pay", "settl", "clear", "chuk", "vasool", "wasool", "wusool", "jama",
  "deposit", "repay", "refund", "collect", "receiv", "reciev", "bhugtan", "bhugtaan",
];
const SETTLE_SUFFIXES = ["ed", "d", "es", "s", "ing", "ment", "ments"];

function looksSettled(tokens: string[]): boolean {
  return tokens.some((token) =>
    SETTLE_STEMS.some((stem) => SETTLE_SUFFIXES.some((suffix) => token === stem + suffix)),
  );
}

/** "… diya" / "… gave" with an agent ("ne") means money received. */
const GIVE_VERBS = [
  "diya", "diye", "bheja", "bheje", "gave", "give", "given", "sent",
  "handed", "returned", "transferred", "deposited",
  "दिया", "दिए", "दिये", "भेजा", "भेजे", "लौटाया",
];
/** Explicit credit wording, where a give-verb is still a new udhaar. */
const CREDIT_PHRASES = [
  "udhaar diya", "udhar diya", "credit diya", "udhaar de diya", "udhar de diya",
  "udhaar de do", "udhar de do", "udhaar me", "udhar me", "udhaar mein",
  "udhar mein", "udhaar pe", "udhar pe", "udhaar par", "udhar par", "credit me",
  "credit mein", "credit pe", "credit par", "on credit", "on udhaar", "on udhar",
  "gave udhaar", "gave credit", "give udhaar", "give credit", "udhaar likho",
  "udhar likho",
  "उधार दिया", "उधार दिए", "उधार दिये", "उधार पर", "उधार में", "क्रेडिट पर",
  "क्रेडिट में",
];
const REPAIR_CUES = [
  "nahi", "nahin", "nai", "nhi", "matlab", "matlb", "sorry", "galat", "galti",
  "arre nahi", "actually", "i mean", "i meant", "no", "rather", "instead",
  "correction", "typo", "mistake", "yaani", "yani",
  "नहीं", "मतलब", "गलती", "गलत", "सॉरी", "सुधार", "माफ",
];

const NAME_STOPWORDS = new Set([
  // time, question and money words
  "aaj", "kal", "abhi", "parso", "subah", "dopahar", "shaam", "raat", "baje",
  "kis", "kis-kis", "kaun", "kaun-kaun", "kaunse", "sab", "sabka", "sabki",
  "total", "kul", "kitna", "kitne", "kitni", "udhaar", "udhar", "baaki", "baki",
  "hisaab", "hisab", "ledger", "list", "reminder", "khaata", "khata", "account",
  // Hinglish pronoun forms — a pronoun is never a customer name
  "main", "mai", "mein", "hum", "humne", "humko", "mujhe", "mujhko", "mera",
  "mere", "meri", "apna", "apne", "apni", "tera", "tere", "teri", "tum",
  "tumne", "tumko", "woh", "wo", "usne", "uska", "uske", "uski", "usko",
  "unka", "unke", "unki", "unko", "yeh", "ye", "isne", "iska", "iske", "iski",
  "isko", "inko", "inhe", "unhe", "aap", "aapka", "aapke", "aapki",
  // fillers
  "ek", "aur", "bhi", "hi", "bas", "sirf", "thoda", "bahut", "zyada", "jyada",
  "phir", "fir", "ab", "toh", "to", "na", "naa", "haan", "han", "nahi", "nhi",
  "please", "plz", "yaar", "bhidu", "sahab", "sahib", "bhaiya", "madam", "sir",
  "ji", "ok", "okay", "hmm", "arre", "arey",
  // English pronouns, auxiliaries and prepositions
  "i", "me", "my", "mine", "we", "us", "our", "you", "your", "he", "him",
  "his", "she", "her", "they", "them", "their", "it", "its", "this", "that",
  "these", "those", "who", "whom", "whose", "what", "which", "the", "a", "an",
  "is", "are", "was", "were", "be", "been", "has", "have", "had", "will",
  "would", "should", "can", "could", "did", "does", "do", "done", "for", "to",
  "from", "by", "at", "on", "in", "with", "about", "some", "any", "all",
  "more", "much", "many", "than", "then", "there", "here", "now", "today",
  "tomorrow", "yesterday", "money", "due", "owes", "owe", "thanks", "thank",
  "yes", "note", "add", "amount", "rupees", "rupee",
  // "Ramesh ne 100 diye" — the agent postposition is not part of the name
  "ne",
  "कौन", "किस", "किसका", "सब", "सबका", "कुल", "कितना", "कितने", "आज", "कल",
  "अभी", "उधार", "जमा", "बाकी", "हिसाब", "खाता", "लिस्ट", "पैसा", "पैसे",
  "और", "ने", "मैं", "हम", "वो", "वह", "ये", "यह", "मेरा", "मेरे", "मेरी",
  "उसका", "उसके", "उसकी", "इसका", "इसके", "इसकी", "कुछ", "बहुत", "थोड़ा",
  "फिर", "अब", "बस", "सिर्फ", "ही", "भी", "ना", "हाँ", "नहीं", "मतलब",
  "यार", "भाई", "जी", "साहब", "मैडम",
]);

const ITEM_FILLERS = new Set([
  "aur", "and", "of", "ka", "ke", "ki", "ko", "mein", "me", "se", "hai", "hain", "tha",
  "the", "ho", "gaya", "gayi", "gaye", "likho", "likh", "likhdo", "likh", "jodo",
  "jod", "chadhao", "chada", "kar", "karo", "do", "dedo", "de", "diya", "diye",
  "aaj", "kal", "abhi", "bhi", "please", "plz", "udhaar", "udhar", "khaate",
  "khate", "khaata", "khata", "credit", "jama", "jamaa", "total", "haan", "toh",
  "to", "bahut", "sirf", "jaldi", "wapas", "wala", "wali", "rupaye", "rupaya",
  "rupee", "rupees", "rupya", "rupay", "paisa", "paise", "rs", "mangwana",
  "mangwani", "mangao", "mangwao", "order", "karna", "karni", "chahiye", "liye",
  "ke", "stock", "restock", "lo", "le", "dena", "dijiye", "kijiye", "raha", "rahi",
  "rahe", "batao", "bata", "bhej", "bhejo", "paid", "payed", "pay", "payment",
  "payments", "pays", "paying", "bhejna", "chukaye", "chukai", "chukaya", "ada",
  "kiya", "kiye", "kari", "kare", "di", "diye", "diya",
  "owe", "owes", "bought", "buy", "took", "gave", "give", "add", "adds",
  "settled", "received", "sent",
  "को", "का", "के", "की", "में", "मे", "से", "ने", "है", "हैं", "था", "थी",
  "थे", "और", "भी", "तो", "पर", "उधार", "जमा", "खाते", "खाता", "रुपये",
  "रुपया", "रुपए", "पैसा", "पैसे", "लिखो", "लिख", "कर", "करो", "दिया",
  "दिए", "दिये", "लिया", "लिए", "आज", "कल", "अभी", "बहुत", "सिर्फ",
  "जल्दी", "वापस", "वाला", "वाली", "बाकी", "कुल", "मंगवाना", "मंगाओ",
  "ऑर्डर", "किए", "किया", "किये", "गया", "गई", "गए", "हुआ", "हुई",
  "हुए", "करना", "करने", "करके", "बोलो", "बोल", "सुनो",
  // ---- English function words, so "for milk and sugar to Ramesh" keeps two clean items
  "for", "to", "from", "with", "by", "at", "on", "in", "into", "of", "about",
  "some", "any", "all", "also", "too", "just", "only", "each", "per", "a", "an",
  "sir", "madam", "ok", "okay", "yes", "record", "log", "note", "put", "enter",
  "write", "charge", "bill", "debit", "account", "balance", "ledger", "amount",
  "today", "tomorrow", "yesterday", "morning", "evening", "night",
  // ---- Hinglish particles and helpers
  "hoga", "hogi", "honge", "hona", "hone", "hua", "hui", "hue", "baje", "bajay",
  "subah", "dopahar", "shaam", "raat", "parso", "thoda", "zyada", "jyada", "bas",
  "hi", "na", "naa", "phir", "fir", "yaar", "bhidu", "dena", "dijiye", "kijiye",
  "होगा", "होगी", "होंगे", "होना", "लिए", "बजे", "सुबह", "दोपहर", "शाम", "रात",
  "थोड़ा", "ज़्यादा", "बस", "फिर", "अब", "यार", "देना", "दीजिए", "कीजिए",
]);

/** Verbs that make a following "do"/"de" grammatical rather than a number. */
const VERBS_BEFORE_PARTICLE = new Set([
  "kar", "karo", "kijiye", "likh", "likho", "jama", "jamaa", "bhej", "bhejo",
  "hata", "hatao", "mangwa", "mangwao", "mangao", "mangwana", "la", "le", "daal",
  "dal", "chadha", "chadhao", "de", "dijiye", "bata", "batao", "jod", "jodo",
  "kato", "kaato", "order", "pucho", "lagao",
  // Hinglish helpers that also take a bare "do" / "de"
  "likhwa", "likhwao", "karwa", "karwao", "nikal", "nikalo", "ghata", "ghatao",
  "badha", "badhao", "milao", "mila", "pahuncha", "pahunchao", "dikha", "dikhao",
  "supply", "vasool", "wasool",
  // English
  "add", "put", "log", "note", "record", "send", "give", "gave", "take", "bring",
  "buy", "pay", "paid", "settle", "clear", "charge", "bill",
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
    // Keep combining marks so Devanagari names stay intact.
    .replace(/[^\p{L}\p{M}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Keeps name-like words. `strict` also drops verbs and filler particles;
 * the possessive path retries without that when the whole name was a word
 * like "Diya", which is both a common name and the verb "gave".
 */
function filterNameTokens(tokens: string[], strict = true): string[] {
  return tokens.filter(
    (t) =>
      t.length > 1 &&
      !NAME_STOPWORDS.has(t) &&
      // Number words ("paune", "das") are never a customer name.
      !isNumberToken(t) &&
      !/^\d+$/.test(t) &&
      !has(` ${t} `, UNDO_WORDS) &&
      !has(` ${t} `, QUERY_WORDS) &&
      !has(` ${t} `, RESTOCK_WORDS) &&
      (!strict ||
        // "Sunita paid 250" must not turn the verb into part of the name.
        (!ITEM_FILLERS.has(t) && !has(` ${t} `, ACTION_VERBS))),
  );
}

/**
 * A customer already in the ledger, wherever the sentence happens to mention it.
 * Longest run wins, so "Ramesh Sharma" beats a second customer called "Ramesh".
 * The matched words are returned as they were said — not the ledger's spelling —
 * so matchCustomers() still gets to ask when two customers share a name.
 */
function knownCustomerMention(tokens: string[], customers: Customer[]): string | null {
  let best: { text: string; length: number } | null = null;
  for (const customer of customers) {
    const wanted = normalizeName(customer.name).split(" ").filter(Boolean);
    if (wanted.length === 0) continue;
    for (let i = 0; i + wanted.length <= tokens.length; i += 1) {
      let hit = true;
      for (let j = 0; j < wanted.length; j += 1) {
        if (tokens[i + j] !== wanted[j]) {
          hit = false;
          break;
        }
      }
      if (hit && (!best || wanted.length > best.length)) {
        best = { text: tokens.slice(i, i + wanted.length).join(" "), length: wanted.length };
      }
    }
  }
  return best?.text ?? null;
}

/**
 * Pulls the customer name out of a sentence. Four word orders are understood:
 * "Ramesh Sharma ke khaate mein …" and "Ramesh Sharma ko …" (postposition),
 * "Add 140 for milk to Ramesh Sharma" (English preposition before the name),
 * "Ramesh Sharma 140 likho" (name first), and any mention of a known customer.
 */
function guessNameFromText(text: string, customers: Customer[] = []): string | null {
  const words = tokenize(text);
  const known = knownCustomerMention(words, customers);
  if (known) return known;

  // Any script, so "रमेश को 140" names the same customer as "Ramesh ko 140".
  const possessive =
    /(?:^|\s)([\p{L}\p{M}]+(?:\s+[\p{L}\p{M}]+){0,2})\s+(?:ke\s+khaate|ke\s+khate|ke\s+khaata|ke\s+khata|ka\s+khaata|ka\s+khaate|ka\s+hisaab|ke\s+hisaab|ka\s+hisab|ke\s+hisab|ka\s+baaki|ke\s+naam|ke\s+account|ka\s+account|ka|ke|ki|ko|के\s+खाते|के\s+खाता|का\s+खाता|का\s+हिसाब|के\s+हिसाब|का\s+बाकी|के\s+नाम|को|के|का|की|में)(?=\s|$)/gu;
  // Speech often keeps the capital letter on a name; the pattern is lowercase.
  const haystack = text.toLowerCase();
  let match: RegExpExecArray | null;
  let best: string | null = null;
  while ((match = possessive.exec(haystack)) !== null) {
    const raw = match[1].split(/\s+/);
    const tokens = filterNameTokens(raw);
    // "Diya ko 100" names a customer, even though "diya" is also "gave".
    const name = tokens.length > 0 ? tokens : filterNameTokens(raw, false);
    if (name.length > 0) best = name.slice(-3).join(" ");
  }
  if (best) return best;

  // "Add 140 for milk and sugar to Ramesh Sharma" — the name follows an English
  // preposition (or a Hinglish "ko/se" that ended up in front of it).
  const prefixed = /(?:^|\s)(?:to|from|towards|ko|se)\s+([\p{L}\p{M}]+(?:\s+[\p{L}\p{M}]+){0,5})/gu;
  let prefixedBest: string | null = null;
  while ((match = prefixed.exec(haystack)) !== null) {
    const nameWords: string[] = [];
    for (const word of match[1].split(/\s+/)) {
      // Stop at the next function word: "to Suresh for rice" is Suresh, not rice.
      if (NAME_STOPWORDS.has(word) || ITEM_FILLERS.has(word) || isNumberToken(word)) break;
      nameWords.push(word);
      if (nameWords.length === 3) break;
    }
    const name = filterNameTokens(nameWords);
    if (name.length > 0) prefixedBest = name.slice(-3).join(" ");
  }
  if (prefixedBest) return prefixedBest;

  // Fallback: leading words that are not numbers, money or verbs.
  const leading: string[] = [];
  for (const token of words) {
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
    // "doodh aur chini", "milk and sugar", "दूध और चीनी" — one splitter for all three.
    if (token === "aur" || token === "and" || token === "और") {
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

function directionOf(padded: string, tokens: string[]): Direction {
  // "50 udhaar diya" is a new debt, even though it ends in "diya".
  if (has(padded, CREDIT_PHRASES)) return "udhaar";
  if (has(padded, SETTLE_WORDS) || looksSettled(tokens)) return "jama";
  // "Ramesh ne 50 diya" / "Ramesh gave 50" is money received;
  // "Ramesh ko 50 diya" is a new udhaar, so the bare verb is not enough.
  const gave =
    tokens.includes("ne") ||
    tokens.includes("ने") ||
    tokens.includes("gave") ||
    tokens.includes("give") ||
    tokens.includes("sent");
  if (gave && has(padded, GIVE_VERBS)) return "jama";
  return "udhaar";
}

function parseLedger(text: string, customers: Customer[]): Command {
  const tokens = dropFillerParticles(tokenize(text));
  const padded = ` ${tokens.join(" ")} `;
  const direction = directionOf(padded, tokens);
  const guess = guessNameFromText(text, customers);
  // The guessed name may come back as the ledger's capitalised name; the tokens
  // being stripped from the item list are lowercase, so normalise first.
  const guessTokens = new Set(normalizeName(guess ?? "").split(" ").filter(Boolean));
  // Don't repeat the customer's name as a billed item when the amount came first
  // ("250 rupaye Ramesh ko udhaar").
  const itemsAfter = (end: number) =>
    extractItems(amountTokens.slice(end).filter((tk) => !guessTokens.has(tk)));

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
      reason: t("parse.noAmount"),
    };
  }

  const uniqueValues = Array.from(new Set(pool.map((n) => n.value)));
  if (uniqueValues.length > 1) {
    const name = guess;
    if (!name) {
      return {
        type: "ignored",
        reason: t("parse.nameFirst"),
      };
    }
    const canonical = matchCustomers(name, customers)[0]?.name ?? titleCase(name);
    return {
      type: "clarify",
      question: t("parse.whichAmount", { values: joinOr(uniqueValues.map(String)) }),
      pending: {
        kind: "amount",
        direction,
        customerName: canonical,
        items: itemsAfter(pool[0].end),
        candidates: uniqueValues.slice(0, 4),
      },
    };
  }

  const chosen = pool[0];
  const items = itemsAfter(chosen.end);

  if (!guess) {
    return {
      type: "ignored",
      reason: t("parse.whose"),
    };
  }

  const matches = matchCustomers(guess, customers);
  if (matches.length > 1) {
    return {
      type: "clarify",
      question: `${joinOr(matches.map((m) => m.name))}?`,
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
  // "cheeni 2 kilo mangwana" puts the item before the quantity.
  const before = chosen ? tokens.slice(0, chosen.start) : [];

  const itemWords = (source: string[]): string[] => {
    const words: string[] = [];
    for (const token of source) {
      if (ITEM_FILLERS.has(token) || token in MEASURE_UNITS || isMoneyWord(token)) continue;
      if (has(` ${token} `, RESTOCK_WORDS) || has(` ${token} `, ACTION_VERBS)) continue;
      if (/^\d/.test(token) || isNumberToken(token)) continue;
      words.push(token);
    }
    return words;
  };

  const words = itemWords(after);
  const name = titleCase((words.length > 0 ? words : itemWords(before)).join(" ").trim()) || "Item";
  return { type: "restock", name, qty, unit };
}

function parseQuery(text: string, customers: Customer[]): Command {
  const guess = guessNameFromText(text, customers);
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
  while (start > 0 && !["aur", "and", "और"].includes(tokens[start - 1]!)) start -= 1;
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
    return [{ type: "ignored", reason: t("parse.nothing") }];
  }
  const padded = ` ${tokens.join(" ")} `;

  if (options.requireVerb && !has(padded, ACTION_VERBS)) {
    return [{ type: "ignored", reason: t("parse.chatter") }];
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
