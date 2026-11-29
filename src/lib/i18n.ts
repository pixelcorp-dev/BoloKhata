import { useSyncExternalStore } from "react";

export type Lang = "hinglish" | "en";

const LANG_KEY = "bolokhata.lang.v1";

const hinglish = {
  "brand.tag": "Bolo, likh do.",
  "mic.type": "Type mode",
  "mic.handsFree": "Hands-free sun raha",
  "mic.live": "Sun raha hoon",
  "mic.ready": "Mic taiyaar",
  "stat.due": "Udhaar baaki",
  "stat.customers": "{n} customer",
  "stat.jama": "Aaj jama",
  "stat.entries": "{n} entry aaj",
  "tab.khaata": "Khaata",
  "tab.restock": "Restock",
  "tab.entries": "Entries",
  "app.offline":
    "Sab kuch isi phone mein save hota hai — market mein net ho ya na ho, khaata chalta rahega.",
  "app.disclaimer": "Hisaab likhne ka tool — financial yaa legal advice nahi.",
  "app.statsAria": "Aaj ka hisaab",
  "app.sectionsAria": "BoloKhata sections",
  "lang.choose": "Bhasha chuniye",

  "welcome.eyebrow": "Kirana ka voice khaata",
  "welcome.h1a": "Bol kar likho,",
  "welcome.h1b": "",
  "welcome.h1em": "yaad",
  "welcome.h1c": " rahe.",
  "welcome.body":
    "Udhaar, jama aur restock — ek hi jagah, bas bol kar. Aapka data sirf aapke phone mein rehta hai.",
  "welcome.p1t": "Bolo, entry ho gayi",
  "welcome.p1d": "“Ramesh ke khaate mein 140 doodh likho”",
  "welcome.p2t": "Har bill ka status",
  "welcome.p2d": "Paid, aadha paid, yaa baaki — apne aap.",
  "welcome.p3t": "WhatsApp reminder",
  "welcome.p3d": "Ek tap mein taiyaar message.",
  "welcome.cta": "Shuru kijiye",
  "welcome.note": "Mic ki permission agle step par maangi jayegi. Aap kabhi bhi band kar sakte hain.",
  "welcome.artAria": "Dukaan counter, mic bubble aur paise ka hisaab",
  "welcome.legalAria": "Legal",
  "welcome.theme": "Roop",
  "welcome.consent": "Maine Privacy Policy padh liya aur Terms se sehmat hoon.",
  "welcome.consentHint": "Shuru karne se pehle Privacy Policy accept kijiye.",

  "settings.title": "Settings",
  "settings.lede": "App ko apne hisaab se set kijiye.",
  "settings.appearance": "Roop",
  "settings.theme": "Theme",
  "theme.light": "Light",
  "theme.dark": "Dark",
  "theme.choose": "Theme chuniye",
  "settings.language": "Bhasha",
  "settings.voice": "Awaaz",
  "settings.voiceOn": "Jawab bol kar sunao",
  "settings.voiceNote": "Band karo to jawab sirf screen par dikhega.",
  "settings.data": "Data",
  "settings.export": "Backup download karo",
  "settings.exportNote": "Poora khaata ek JSON file mein.",
  "settings.clear": "Sab data mitao",
  "settings.clearNote": "Khaata, restock aur customers hamesha ke liye chale jayenge.",
  "settings.clearConfirm": "Pakka? Saara khaata mit jayega. Pehle backup le lijiye.",
  "settings.legal": "Legal",
  "settings.consent": "Consent",
  "settings.consentAt": "Privacy Policy {date} ko accept kiya.",
  "settings.consentNone": "Privacy Policy abhi accept nahi hui.",
  "settings.about": "BoloKhata v0.1.0 · offline-first · data aapke phone mein",
  "settings.open": "Settings kholo",
  "settings.close": "Settings band karo",

  "chips.udhaar": "Ramesh ko 140 udhaar",
  "chips.correction": "Sunita 200 nahi 250",
  "chips.restock": "2 peti oil mangwana",
  "chips.pending": "Kaun baaki hai?",
  "chips.undo": "Galti — undo",

  "exchange.ready": "Sunne ke liye taiyaar",
  "exchange.prompt": "Mic dabaiye aur boliye — jaise",
  "exchange.example": "“Ramesh Sharma ke khaate mein 140 rupaye doodh aur chini likho”",
  "exchange.hint": "3 second mein jawab, screen par bada khaata. Typing ki zaroorat nahi.",
  "exchange.said": "Aapne bola",

  "composer.undo": "Pichli entry hatao",
  "composer.dismiss": "Chhodo",
  "composer.talkStart": "Bolna shuru karo",
  "composer.talkStop": "Sunna band karo",
  "composer.listening": "Sun raha hoon…",
  "composer.saving": "Likh raha hoon…",
  "composer.talk": "Bol",
  "composer.handsFree": "Hands-free",
  "composer.rush": "rush mode",
  "composer.type": "Type karke likho",
  "composer.close": "Band karo",
  "composer.noMic":
    "Is browser mein mic support nahi hai. Neeche se type karke ya quick button se likh sakte hain.",
  "composer.placeholder": "Jaise: Sunita didi ka 250 jama kar lo",
  "composer.inputAria": "Hinglish entry type kijiye",
  "composer.submit": "Likho",

  "khaata.title": "Udhaar khaata",
  "khaata.note": "{due} baaki · {clear} clear",
  "khaata.empty": "Sab khaate clear hain. Koi udhaar baaki nahi.",
  "khaata.new": "Naya khaata",
  "khaata.clear": "Clear",
  "khaata.advance": "Advance",
  "khaata.udhaar": "Udhaar",
  "khaata.jama": "Jama",
  "khaata.newAccount": "Naya khaata",
  "khaata.clearBadge": "Clear",
  "khaata.bills": "Udhaar bills · {n}",
  "khaata.payments": "Jama · {n}",
  "khaata.phone": "WhatsApp number (optional)",
  "khaata.phoneAria": "{name} ka WhatsApp number",
  "khaata.save": "Save",
  "khaata.whatsapp": "WhatsApp reminder bhejo",
  "status.baaki": "Baaki",
  "status.paid": "Paid",
  "status.partial": "{amount} paid",
  "status.remaining": "{amount} baaki",
  "payment.settled": "{n} bill settle",
  "payment.advance": "Advance jama",
  "payment.advanceExtra": "{amount} advance",

  "entries.title": "Poora record",
  "entries.note": "{n} events",
  "entries.empty": "Abhi koi entry nahi. Pehli entry bol kar likhiye.",
  "entries.balance": "baaki {amount}",
  "entries.customer": "Customer",

  "restock.title": "Kal ki restock list",
  "restock.note": "{n} baaki",
  "restock.empty": "List khaali hai. Boliye — “kal ke liye 2 peti Fortune oil mangwana hai”.",
  "restock.mark": "{name} {state} mark karo",
  "restock.pending": "baaki",
  "restock.done": "aagaya",

  "reply.needName":
    "Kiska khaata? Naam boliye — jaise “Ramesh Sharma ke khaate mein 140”.",
  "reply.needNameShort": "Kiska khaata? Naam boliye.",
  "reply.correction": "Correction pakdi. ",
  "reply.udhaar": "{name} ke khaate mein {amount} jud gaya{items}. Ab {balance} baaki hai.{advance}",
  "reply.jama": "{name} ke {amount} jama ho gaye. {cleared}Ab {balance} baaki hai. {advance}",
  "reply.cleared": "{n} purana bill clear ho gaya. ",
  "reply.advanceLeft": "{amount} advance jama hai. ",
  "reply.appliedAdvance": " {amount} pehle ke jama se adjust ho gaya.",
  "reply.restock": "{qty} {unit} {name} kal ki restock list mein daal diya.",
  "reply.restockAction": "Restock list dekho",
  "reply.noCustomer": "“{name}” naam ka koi khaata nahi mila. Naam dobara boliye.",
  "reply.noCustomerShort": "{name} naam ka khaata nahi mila.",
  "reply.clearAccount": "{name} ka khaata clear hai — kuch baaki nahi.",
  "reply.dueAccount": "{name} ka {amount} baaki hai. WhatsApp reminder taiyaar hai.",
  "reply.dueAccountShort": "{name} ka {amount} baaki hai.",
  "reply.whatsappAction": "WhatsApp reminder bhejo",
  "reply.nothingPending": "Sab clear hai — kisi ka udhaar baaki nahi.",
  "reply.pendingList": "{n} logon ka udhaar baaki hai, total {total}. {top}{more}",
  "reply.more": " aur baaki.",
  "reply.openLedger": "Pura khaata kholo",
  "reply.undone": "Pichli entry hata di gayi — {label}.",
  "reply.undoneShort": "Pichli entry hata di gayi.",
  "reply.nothingToUndo": "Hatane ke liye koi pichli entry nahi hai.",
  "reply.notUnderstood": "Samajh nahi aaya.",
  "reply.whichCustomer": "{names}? Kaun sa?",
  "reply.whichAmount": "{names}? Kaun si rakam?",
  "reply.yes": "Haan",
  "reply.no": "Nahi",

  "parse.noAmount": 'Rakam samajh nahi aayi. Jaise boliye: "Ramesh ke khaate mein 140 likho."',
  "parse.nameFirst": 'Pehle naam boliye, phir rakam — "Ramesh ke khaate mein 140 likho".',
  "parse.whichAmount": "{values}? Kaun si rakam likhu?",
  "parse.whose": 'Kiska khaata? Naam ke saath boliye — "Ramesh Sharma ke khaate mein 140 likho."',
  "parse.nothing": "Kuch sunai nahi diya.",
  "parse.chatter": "Chatter ignore kiya — command verb nahi mila.",

  "speech.noRecognition":
    "Is browser mein voice recognition nahi hai. Neeche type karke likh sakte hain.",
  "speech.micBlocked": "Mic permission band hai. Browser settings mein allow kijiye.",
  "speech.network": "Voice service se connection nahi bana. Type karke likh sakte hain.",
  "speech.nothingRecorded": "Kuch record nahi hua. Dobara boliye.",
  "speech.notUnderstood": "Awaz samajh nahi aayi. Dobara boliye.",
  "speech.asrFailed": "AssemblyAI se jawab nahi aaya. Type karke likh sakte hain.",
  "speech.noRecording": "Is browser mein recording support nahi hai. Type karke likh sakte hain.",

  "reminder.greeting": "Namaste {name} ji 🙏",
  "reminder.title": "BoloKhata hisaab:",
  "reminder.due": "Udhaar baaki: ₹{amount}",
  "reminder.bills": "Baaki bills:",
  "reminder.advance": "Advance jama: ₹{amount}",
  "reminder.closing": "Kripya payment kar dijiye. Dhanyavaad!",
  "reminder.partial": " — ₹{paid} jama, ₹{left} baaki",
} as const;

type Key = keyof typeof hinglish;

const english: Record<Key, string> = {
  "brand.tag": "Say it, it's saved.",
  "mic.type": "Type mode",
  "mic.handsFree": "Hands-free listening",
  "mic.live": "Listening",
  "mic.ready": "Mic ready",
  "stat.due": "Credit due",
  "stat.customers": "{n} customers",
  "stat.jama": "Collected today",
  "stat.entries": "{n} entries today",
  "tab.khaata": "Ledger",
  "tab.restock": "Restock",
  "tab.entries": "History",
  "app.offline":
    "Everything is saved on this phone — the ledger keeps working with or without internet.",
  "app.disclaimer": "A record-keeping tool — not financial or legal advice.",
  "app.statsAria": "Today's totals",
  "app.sectionsAria": "BoloKhata sections",
  "lang.choose": "Choose your language",

  "welcome.eyebrow": "The kirana voice ledger",
  "welcome.h1a": "Speak it once,",
  "welcome.h1b": "it's in the ",
  "welcome.h1em": "books",
  "welcome.h1c": ".",
  "welcome.body":
    "Credit, payments and restock in one place, just by talking. Your data stays on your phone.",
  "welcome.p1t": "Say it, it's logged",
  "welcome.p1d": "“Add 140 for milk to Ramesh”",
  "welcome.p2t": "Every bill has a status",
  "welcome.p2d": "Paid, part-paid or pending — automatically.",
  "welcome.p3t": "WhatsApp reminders",
  "welcome.p3d": "A ready message in one tap.",
  "welcome.cta": "Get started",
  "welcome.note": "Mic permission is asked later, when you first speak. You can stop any time.",
  "welcome.artAria": "Shop counter, mic bubble and money ledger",
  "welcome.legalAria": "Legal",
  "welcome.theme": "Theme",
  "welcome.consent": "I have read the Privacy Policy and agree to the Terms.",
  "welcome.consentHint": "Accept the Privacy Policy before starting.",

  "settings.title": "Settings",
  "settings.lede": "Make BoloKhata yours.",
  "settings.appearance": "Appearance",
  "settings.theme": "Theme",
  "theme.light": "Light",
  "theme.dark": "Dark",
  "theme.choose": "Choose a theme",
  "settings.language": "Language",
  "settings.voice": "Voice",
  "settings.voiceOn": "Speak replies aloud",
  "settings.voiceNote": "Turn off and replies stay on screen only.",
  "settings.data": "Data",
  "settings.export": "Download backup",
  "settings.exportNote": "Your whole ledger as one JSON file.",
  "settings.clear": "Clear all data",
  "settings.clearNote": "Ledger, restock and customers are deleted for good.",
  "settings.clearConfirm": "Are you sure? The whole ledger will be deleted. Take a backup first.",
  "settings.legal": "Legal",
  "settings.consent": "Consent",
  "settings.consentAt": "Privacy Policy accepted on {date}.",
  "settings.consentNone": "Privacy Policy not accepted yet.",
  "settings.about": "BoloKhata v0.1.0 · offline-first · data stays on your phone",
  "settings.open": "Open settings",
  "settings.close": "Close settings",

  "chips.udhaar": "Ramesh owes ₹140",
  "chips.correction": "Sunita: 200 → 250",
  "chips.restock": "Order 2 boxes of oil",
  "chips.pending": "Who owes money?",
  "chips.undo": "Mistake — undo",

  "exchange.ready": "Ready to listen",
  "exchange.prompt": "Tap the mic and speak — for example",
  "exchange.example": "“Add 140 for milk and sugar to Ramesh Sharma”",
  "exchange.hint": "An answer in about 3 seconds, big enough to read across the counter. No typing.",
  "exchange.said": "You said",

  "composer.undo": "Undo last entry",
  "composer.dismiss": "Dismiss",
  "composer.talkStart": "Start talking",
  "composer.talkStop": "Stop listening",
  "composer.listening": "Listening…",
  "composer.saving": "Saving…",
  "composer.talk": "Speak",
  "composer.handsFree": "Hands-free",
  "composer.rush": "rush mode",
  "composer.type": "Type instead",
  "composer.close": "Close",
  "composer.noMic":
    "This browser has no mic support. Type below or use a quick button to add an entry.",
  "composer.placeholder": "For example: Sunita paid 250",
  "composer.inputAria": "Type an entry",
  "composer.submit": "Save",

  "khaata.title": "Credit ledger",
  "khaata.note": "{due} due · {clear} settled",
  "khaata.empty": "All accounts are clear. Nothing pending.",
  "khaata.new": "New customer",
  "khaata.clear": "Settled",
  "khaata.advance": "Advance",
  "khaata.udhaar": "Credit",
  "khaata.jama": "Payment",
  "khaata.newAccount": "New ledger",
  "khaata.clearBadge": "Clear",
  "khaata.bills": "Credit bills · {n}",
  "khaata.payments": "Payments · {n}",
  "khaata.phone": "WhatsApp number (optional)",
  "khaata.phoneAria": "WhatsApp number for {name}",
  "khaata.save": "Save",
  "khaata.whatsapp": "Send WhatsApp reminder",
  "status.baaki": "Due",
  "status.paid": "Paid",
  "status.partial": "{amount} paid",
  "status.remaining": "{amount} left",
  "payment.settled": "{n} bill settled",
  "payment.advance": "Advance payment",
  "payment.advanceExtra": "{amount} advance",

  "entries.title": "Full history",
  "entries.note": "{n} events",
  "entries.empty": "No entries yet. Add the first one by speaking.",
  "entries.balance": "due {amount}",
  "entries.customer": "Customer",

  "restock.title": "Restock list",
  "restock.note": "{n} pending",
  "restock.empty": "The list is empty. Say — “order 2 boxes of Fortune oil for tomorrow”.",
  "restock.mark": "mark {name} as {state}",
  "restock.pending": "pending",
  "restock.done": "received",

  "reply.needName": "Whose ledger? Say a name — for example “Add 140 to Ramesh Sharma”.",
  "reply.needNameShort": "Whose ledger? Say a name.",
  "reply.correction": "Correction noted. ",
  "reply.udhaar": "{amount} added to {name}'s ledger{items}. {balance} still due.{advance}",
  "reply.jama": "{amount} received from {name}. {cleared}{balance} still due. {advance}",
  "reply.cleared": "{n} older bill cleared. ",
  "reply.advanceLeft": "{amount} is held as advance. ",
  "reply.appliedAdvance": " {amount} was adjusted from the earlier payment.",
  "reply.restock": "{qty} {unit} {name} added to tomorrow's restock list.",
  "reply.restockAction": "View restock list",
  "reply.noCustomer": "No ledger found for “{name}”. Please say the name again.",
  "reply.noCustomerShort": "No ledger found for {name}.",
  "reply.clearAccount": "{name}'s account is clear — nothing pending.",
  "reply.dueAccount": "{name} has {amount} pending. A WhatsApp reminder is ready.",
  "reply.dueAccountShort": "{name} has {amount} pending.",
  "reply.whatsappAction": "Send WhatsApp reminder",
  "reply.nothingPending": "All clear — nothing pending with anyone.",
  "reply.pendingList": "{n} customers owe money, {total} in total. {top}{more}",
  "reply.more": " and more.",
  "reply.openLedger": "Open full ledger",
  "reply.undone": "Last entry removed — {label}.",
  "reply.undoneShort": "Last entry removed.",
  "reply.nothingToUndo": "There is no previous entry to remove.",
  "reply.notUnderstood": "I didn't catch that.",
  "reply.whichCustomer": "{names}? Which one?",
  "reply.whichAmount": "{names}? Which amount?",
  "reply.yes": "Yes",
  "reply.no": "No",

  "parse.noAmount": 'I couldn\'t find an amount. Try: "Add 140 to Ramesh".',
  "parse.nameFirst": 'Say the name first, then the amount — "Add 140 to Ramesh".',
  "parse.whichAmount": "{values}? Which amount should I record?",
  "parse.whose": 'Whose ledger? Include a name — "Add 140 to Ramesh Sharma".',
  "parse.nothing": "I didn't hear anything.",
  "parse.chatter": "Chatter ignored — no command verb found.",

  "speech.noRecognition":
    "This browser has no voice recognition. You can type your entry below.",
  "speech.micBlocked": "Mic permission is blocked. Allow it in browser settings.",
  "speech.network": "Couldn't reach the voice service. You can type instead.",
  "speech.nothingRecorded": "Nothing was recorded. Please try again.",
  "speech.notUnderstood": "I couldn't make out the speech. Please try again.",
  "speech.asrFailed": "AssemblyAI didn't respond. You can type instead.",
  "speech.noRecording": "This browser can't record audio. You can type instead.",

  "reminder.greeting": "Hello {name} 🙏",
  "reminder.title": "BoloKhata statement:",
  "reminder.due": "Amount due: ₹{amount}",
  "reminder.bills": "Pending bills:",
  "reminder.advance": "Advance paid: ₹{amount}",
  "reminder.closing": "Please settle when convenient. Thank you!",
  "reminder.partial": " — ₹{paid} paid, ₹{left} left",
};

const DICT: Record<Lang, Record<Key, string>> = { hinglish, en: english };

function read(): Lang {
  try {
    return localStorage.getItem(LANG_KEY) === "en" ? "en" : "hinglish";
  } catch {
    return "hinglish";
  }
}

let current: Lang = read();
const listeners = new Set<() => void>();

/** Keeps the document language (screens readers, <html lang>) in sync with the choice. */
function applyDocumentLang(lang: Lang): void {
  if (typeof document === "undefined") return;
  document.documentElement.lang = lang === "en" ? "en" : "hi";
}

applyDocumentLang(current);

export function getLang(): Lang {
  return current;
}

export function setLang(next: Lang): void {
  if (next === current) return;
  current = next;
  applyDocumentLang(next);
  try {
    localStorage.setItem(LANG_KEY, next);
  } catch {
    // Blocked storage: the choice still applies for this session.
  }
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Re-renders the caller whenever the language changes. */
export function useLang(): { lang: Lang; setLang: (next: Lang) => void } {
  const lang = useSyncExternalStore(subscribe, getLang, getLang);
  return { lang, setLang };
}

export function translate(key: Key, vars?: Record<string, string | number>): string {
  const template = DICT[current][key] ?? DICT.hinglish[key] ?? key;
  if (!vars) return template;
  return Object.entries(vars).reduce(
    (text, [name, value]) => text.split(`{${name}}`).join(String(value)),
    template,
  );
}

export const t = translate;

/** BCP-47 tag for speech recognition, speech synthesis and the <html lang> attribute. */
export function speechLang(lang: Lang = current): string {
  return lang === "en" ? "en-IN" : "hi-IN";
}

/** "A or B" for the active language. */
export function joinOr(values: string[]): string {
  return values.join(current === "en" ? " or " : " ya ");
}

export const LANGUAGE_NAMES: Record<Lang, string> = {
  hinglish: "Hinglish",
  en: "Pure English",
};

export const LANGUAGES: Lang[] = ["hinglish", "en"];
