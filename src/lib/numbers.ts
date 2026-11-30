/**
 * Hinglish / Hindi / Bengali number and retail-unit normalisation.
 * Everything here is deterministic — no network, no API key.
 */

const DIGITS: Record<string, string> = {
  "०": "0", "१": "1", "२": "2", "३": "3", "४": "4",
  "५": "5", "६": "6", "७": "7", "८": "8", "९": "9",
  "০": "0", "১": "1", "২": "2", "৩": "3", "৪": "4",
  "৫": "5", "৬": "6", "৭": "7", "৮": "8", "৯": "9",
};

/** Words that spell a bare number. */
const NUMBER_WORDS: Record<string, number> = {
  ek: 1, eak: 1, ik: 1, do: 2, doo: 2, teen: 3, tin: 3, char: 4, chaar: 4,
  panch: 5, paanch: 5, panchh: 5, chhe: 6, chhah: 6, cheh: 6, chah: 6,
  saat: 7, sat: 7, aath: 8, ath: 8, nau: 9, no: 9, das: 10, dus: 10, dash: 10,
  gyarah: 11, gyarha: 11, barah: 12, barha: 12, terah: 13, tera: 13,
  chaudah: 14, chauda: 14, pandra: 15, pandrah: 15, pandhra: 15, pandharah: 15,
  solah: 16, sola: 16, satrah: 17, satara: 17, atharah: 18, athara: 18,
  unnis: 19, unish: 19, bees: 20, bis: 20, ikees: 21, ikkis: 21,
  baees: 22, bais: 22, teis: 23, teish: 23, chaubees: 24, chobbis: 24,
  pachees: 25, pachchis: 25, chhabbees: 26, sattaees: 27, atthaees: 28,
  untees: 29, tees: 30, tish: 30, ikattees: 31, battees: 32, paintees: 35,
  chalees: 40, chaleesh: 40, paintalis: 45, pachas: 50, pachaas: 50, pachhas: 50,
  saath: 60, saathh: 60, sattar: 70, assi: 80, asi: 80, nabbe: 90, navve: 90,
  sau: 100, so: 100, hazaar: 1000, hazar: 1000, hajaar: 1000,
  // Devanagari, so a Hindi keyboard works without switching to Hinglish.
  "एक": 1, "दो": 2, "तीन": 3, "चार": 4, "पांच": 5, "पाँच": 5, "छह": 6, "सात": 7,
  "आठ": 8, "नौ": 9, "दस": 10, "बारह": 12, "तेरह": 13, "पंद्रह": 15, "बीस": 20,
  "तीस": 30, "चालीस": 40, "पचास": 50, "साठ": 60, "सत्तर": 70, "अस्सी": 80,
  "नब्बे": 90, "सौ": 100, "हजार": 1000, "हज़ार": 1000, "लाख": 100000,
  one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8,
  nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14,
  fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19,
  twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70,
  eighty: 80, ninety: 90,
};

const FRACTIONS: Record<string, number> = {
  sawa: 1.25, sava: 1.25, sawaa: 1.25,
  dedh: 1.5, derh: 1.5, dedhh: 1.5,
  dhai: 2.5, dhaai: 2.5, dhaayi: 2.5,
  paune: 0.75, pauna: 0.75, pone: 0.75,
  aadha: 0.5, adha: 0.5, aadhi: 0.5,
  "सवा": 1.25, "डेढ़": 1.5, "ढाई": 2.5, "पौने": 0.75, "आधा": 0.5,
};

/** How a fraction shifts a following whole number: "paune do" = 1.75. */
const FRACTION_DELTA: Record<string, number> = {
  sawa: 0.25, sava: 0.25, sawaa: 0.25,
  dedh: 0.5, derh: 0.5, dedhh: 0.5,
  dhai: 0.5, dhaai: 0.5, dhaayi: 0.5,
  paune: -0.25, pauna: -0.25, pone: -0.25,
  aadha: 0.5, adha: 0.5, aadhi: 0.5,
  "सवा": 0.25, "डेढ़": 0.5, "ढाई": 0.5, "पौने": -0.25, "आधा": 0.5,
};

/** Words that scale the preceding number ("do sau" = 200). */
const MULTIPLIERS: Record<string, number> = {
  sau: 100, so: 100, hazaar: 1000, hazar: 1000, hajaar: 1000, lakh: 100000,
  hundred: 100, thousand: 1000,
  "सौ": 100, "हजार": 1000, "हज़ार": 1000, "लाख": 100000,
};

/** Retail package / weight units a shopkeeper actually speaks. */
export const MEASURE_UNITS: Record<string, string> = {
  kilo: "kilo", kilos: "kilo", kg: "kilo", kgs: "kilo", kilogram: "kilo",
  gram: "gram", grams: "gram", gm: "gram", gms: "gram",
  litre: "litre", liter: "litre", litres: "litre", ltr: "litre", ml: "ml",
  peti: "peti", petiyan: "peti", carton: "peti", cartons: "peti",
  basta: "basta", baste: "basta", bori: "bori", boree: "bori",
  packet: "packet", packets: "packet", pkt: "packet", pack: "packet", packs: "packet",
  pao: "pao", paav: "pao", darjan: "darjan", dozen: "darjan", dozens: "darjan",
  piece: "piece", pieces: "piece", pcs: "piece", nag: "piece",
  dabba: "dabba", dabbe: "dabba", bottle: "bottle", bottles: "bottle",
  botal: "bottle", botalen: "bottle",
  box: "box", boxes: "box", bag: "bag", bags: "bag", tin: "tin", tins: "tin",
  jar: "jar", jars: "jar", sack: "bori", sacks: "bori",
  "किलो": "kilo", "किलोग्राम": "kilo", "ग्राम": "gram", "लीटर": "litre",
  "पेटी": "peti", "पेटियां": "peti", "पैकेट": "packet", "दर्जन": "darjan",
  "बोरी": "bori", "बोतल": "bottle", "डिब्बा": "dabba", "पीस": "piece",
};

const MONEY_WORDS = new Set([
  "rupaye", "rupaya", "rupee", "rupees", "rupya", "rupay", "rupiya", "rs", "rps",
  "paisa", "paise",
  "रुपये", "रुपया", "रुपए", "रुपय", "पैसे", "पैसा",
]);

export function normalizeText(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[०-९০-৯]/g, (d) => DIGITS[d] ?? d)
    .replace(/[₹]/g, " rupaye ")
    // Keep \p{M}: Devanagari vowel signs (matras) are combining marks, and
    // stripping them turns "रमेश" into "रमश".
    .replace(/[^\p{L}\p{M}\p{N}\s.,?]/gu, " ")
    // "1,250", "12,34,567" and "1,00,000" are one number, not a list.
    .replace(/(\d),(?=\d)/g, "$1")
    .replace(/\s+/g, " ")
    .trim();
}

export function tokenize(raw: string): string[] {
  return normalizeText(raw)
    .split(/[\s,]+/)
    .map((t) => t.replace(/^[.,?!]+|[.,?!]+$/g, ""))
    .filter(Boolean);
}

export function isMoneyWord(token: string): boolean {
  return MONEY_WORDS.has(token);
}

export function isNumberToken(token: string): boolean {
  return (
    /^\d+(\.\d+)?$/.test(token) ||
    token in NUMBER_WORDS ||
    token in FRACTIONS ||
    token in MULTIPLIERS
  );
}

type NumberToken = { kind: "value"; value: number } | { kind: "mult"; value: number };

function readNumberToken(token: string): NumberToken | null {
  if (/^\d+(\.\d+)?$/.test(token)) return { kind: "value", value: parseFloat(token) };
  if (token in MULTIPLIERS) return { kind: "mult", value: MULTIPLIERS[token] };
  if (token in FRACTIONS) return { kind: "value", value: FRACTIONS[token] };
  if (token in NUMBER_WORDS) return { kind: "value", value: NUMBER_WORDS[token] };
  return null;
}

export interface FoundNumber {
  value: number;
  /** canonical measure unit if one followed the number, e.g. "peti" */
  unit: string | null;
  /** whether a money word ("rupaye") followed the number */
  money: boolean;
  start: number;
  /** exclusive token index after the number (and its trailing unit word) */
  end: number;
}

/**
 * Finds number phrases in a token list.
 * "do sau pachas" -> 250, "dhai sau" -> 250, "dedh kilo" -> 1.5 kilo,
 * "140 rupaye" -> 140 (money).
 */
export function findNumbers(tokens: string[]): FoundNumber[] {
  const found: FoundNumber[] = [];
  let i = 0;

  while (i < tokens.length) {
    if (!isNumberToken(tokens[i])) {
      i += 1;
      continue;
    }
    const start = i;
    let acc = 0;
    let pending = 0;
    let sawAny = false;

    while (i < tokens.length && isNumberToken(tokens[i])) {
      const token = tokens[i];
      const part = readNumberToken(token);
      if (!part) break;
      sawAny = true;
      if (part.kind === "mult") {
        acc += (pending || 1) * part.value;
        pending = 0;
        i += 1;
      } else if (token in FRACTION_DELTA) {
        const nextToken = tokens[i + 1];
        const nextPart = nextToken ? readNumberToken(nextToken) : null;
        if (nextPart && nextPart.kind === "value" && !(nextToken in FRACTION_DELTA)) {
          // "paune do sau" = 175, not 275.
          pending += nextPart.value + FRACTION_DELTA[token];
          i += 2;
        } else {
          pending += part.value;
          i += 1;
        }
      } else {
        pending += part.value;
        i += 1;
      }
    }

    let value = acc + pending;
    if (!sawAny || value <= 0) continue;

    let unit: string | null = null;
    let money = false;
    if (i < tokens.length) {
      const next = tokens[i];
      if (next in MEASURE_UNITS) {
        unit = MEASURE_UNITS[next];
        i += 1;
        // "sawa kilo" style fractions already in `value`
      } else if (isMoneyWord(next)) {
        money = true;
        i += 1;
      }
    }
    found.push({ value, unit, money, start, end: i });
  }

  return found;
}

/** Indian-format currency, no decimals for whole rupees. */
export function rupees(value: number): string {
  const rounded = Math.round(value * 100) / 100;
  return (
    "₹" +
    rounded.toLocaleString("en-IN", {
      maximumFractionDigits: Number.isInteger(rounded) ? 0 : 2,
    })
  );
}

export function formatQty(value: number): string {
  return Number.isInteger(value) ? String(value) : String(Math.round(value * 100) / 100);
}

/** Turns a number into the words a shopkeeper would hear. */
export function spokenAmount(value: number): string {
  const whole = Math.round(value * 100) / 100;
  if (Number.isInteger(whole) && whole >= 100) {
    const hundreds = Math.floor(whole / 100);
    const rest = whole % 100;
    if (rest === 0) return `${hundreds} sau`;
    if (hundreds === 1) return `ek sau ${rest}`;
    return `${hundreds} sau ${rest}`;
  }
  return String(whole);
}
