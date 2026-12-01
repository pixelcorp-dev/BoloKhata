package com.bolokhata.app.core

import java.text.NumberFormat
import java.util.Locale
import kotlin.math.floor
import kotlin.math.roundToLong

private val DIGITS: Map<Char, Char> = buildMap {
    put('०', '0'); put('१', '1'); put('२', '2'); put('३', '3'); put('४', '4')
    put('५', '5'); put('६', '6'); put('७', '7'); put('८', '8'); put('९', '9')
    put('০', '0'); put('১', '1'); put('২', '2'); put('৩', '3'); put('৪', '4')
    put('৫', '5'); put('৬', '6'); put('৭', '7'); put('৮', '8'); put('৯', '9')
}

private val NUMBER_WORDS: Map<String, Double> = mapOf(
    "ek" to 1.0, "eak" to 1.0, "ik" to 1.0, "do" to 2.0, "doo" to 2.0,
    "teen" to 3.0, "tin" to 3.0, "char" to 4.0, "chaar" to 4.0,
    "panch" to 5.0, "paanch" to 5.0, "panchh" to 5.0, "chhe" to 6.0,
    "chhah" to 6.0, "cheh" to 6.0, "chah" to 6.0, "saat" to 7.0, "sat" to 7.0,
    "aath" to 8.0, "ath" to 8.0, "nau" to 9.0, "no" to 9.0, "das" to 10.0,
    "dus" to 10.0, "dash" to 10.0, "gyarah" to 11.0, "gyarha" to 11.0,
    "barah" to 12.0, "barha" to 12.0, "terah" to 13.0, "tera" to 13.0,
    "chaudah" to 14.0, "chauda" to 14.0, "pandra" to 15.0, "pandrah" to 15.0,
    "pandhra" to 15.0, "pandharah" to 15.0, "solah" to 16.0, "sola" to 16.0,
    "satrah" to 17.0, "satara" to 17.0, "atharah" to 18.0, "athara" to 18.0,
    "unnis" to 19.0, "unish" to 19.0, "bees" to 20.0, "bis" to 20.0,
    "ikees" to 21.0, "ikkis" to 21.0, "baees" to 22.0, "bais" to 22.0,
    "teis" to 23.0, "teish" to 23.0, "chaubees" to 24.0, "chobbis" to 24.0,
    "pachees" to 25.0, "pachchis" to 25.0, "chhabbees" to 26.0,
    "sattaees" to 27.0, "atthaees" to 28.0, "untees" to 29.0, "tees" to 30.0,
    "tish" to 30.0, "ikattees" to 31.0, "battees" to 32.0, "paintees" to 35.0,
    "chalees" to 40.0, "chaleesh" to 40.0, "paintalis" to 45.0, "pachas" to 50.0,
    "pachaas" to 50.0, "pachhas" to 50.0, "saath" to 60.0, "saathh" to 60.0,
    "sattar" to 70.0, "assi" to 80.0, "asi" to 80.0, "nabbe" to 90.0,
    "navve" to 90.0,     "sau" to 100.0, "so" to 100.0, "hazaar" to 1000.0, "hazar" to 1000.0,
    "hajaar" to 1000.0,
    // Devanagari, so a Hindi keyboard works without switching to Hinglish.
    "एक" to 1.0, "दो" to 2.0, "तीन" to 3.0, "चार" to 4.0, "पांच" to 5.0,
    "पाँच" to 5.0, "छह" to 6.0, "सात" to 7.0, "आठ" to 8.0, "नौ" to 9.0,
    "दस" to 10.0, "बारह" to 12.0, "तेरह" to 13.0, "पंद्रह" to 15.0,
    "बीस" to 20.0, "तीस" to 30.0, "चालीस" to 40.0, "पचास" to 50.0,
    "साठ" to 60.0, "सत्तर" to 70.0, "अस्सी" to 80.0, "नब्बे" to 90.0,
    "सौ" to 100.0, "हजार" to 1000.0, "हज़र" to 1000.0, "लाख" to 100000.0,
    "one" to 1.0, "two" to 2.0, "three" to 3.0, "four" to 4.0, "five" to 5.0,
    "six" to 6.0, "seven" to 7.0, "eight" to 8.0, "nine" to 9.0, "ten" to 10.0,
    "eleven" to 11.0, "twelve" to 12.0, "thirteen" to 13.0, "fourteen" to 14.0,
    "fifteen" to 15.0, "sixteen" to 16.0, "seventeen" to 17.0, "eighteen" to 18.0,
    "nineteen" to 19.0, "twenty" to 20.0, "thirty" to 30.0, "forty" to 40.0,
    "fifty" to 50.0, "sixty" to 60.0, "seventy" to 70.0, "eighty" to 80.0,
    "ninety" to 90.0,
)

private val FRACTIONS: Map<String, Double> = mapOf(
    "sawa" to 1.25, "sava" to 1.25, "sawaa" to 1.25,
    "dedh" to 1.5, "derh" to 1.5, "dedhh" to 1.5,
    "dhai" to 2.5, "dhaai" to 2.5, "dhaayi" to 2.5,
    "paune" to 0.75, "pauna" to 0.75, "pone" to 0.75,
    "aadha" to 0.5, "adha" to 0.5, "aadhi" to 0.5,
    "सवा" to 1.25, "डेढ़" to 1.5, "ढाई" to 2.5, "पौने" to 0.75, "आधा" to 0.5,
)

/** How a fraction shifts a following whole number: "paune do" = 1.75. */
private val FRACTION_DELTA: Map<String, Double> = mapOf(
    "sawa" to 0.25, "sava" to 0.25, "sawaa" to 0.25,
    "dedh" to 0.5, "derh" to 0.5, "dedhh" to 0.5,
    "dhai" to 0.5, "dhaai" to 0.5, "dhaayi" to 0.5,
    "paune" to -0.25, "pauna" to -0.25, "pone" to -0.25,
    "aadha" to 0.5, "adha" to 0.5, "aadhi" to 0.5,
    "सवा" to 0.25, "डेढ़" to 0.5, "ढाई" to 0.5, "पौने" to -0.25, "आधा" to 0.5,
)

private val MULTIPLIERS: Map<String, Double> = mapOf(
    "sau" to 100.0, "so" to 100.0, "hazaar" to 1000.0, "hazar" to 1000.0,
    "hajaar" to 1000.0, "lakh" to 100000.0, "hundred" to 100.0, "thousand" to 1000.0,
    "सौ" to 100.0, "हजार" to 1000.0, "हज़र" to 1000.0, "लाख" to 100000.0,
)

val MEASURE_UNITS: Map<String, String> = mapOf(
    "kilo" to "kilo", "kilos" to "kilo", "kg" to "kilo", "kgs" to "kilo",
    "kilogram" to "kilo", "gram" to "gram", "grams" to "gram", "gm" to "gram",
    "gms" to "gram", "litre" to "litre", "liter" to "litre", "litres" to "litre",
    "ltr" to "litre", "ml" to "ml", "peti" to "peti", "petiyan" to "peti",
    "carton" to "peti", "cartons" to "peti", "basta" to "basta", "baste" to "basta",
    "bori" to "bori", "boree" to "bori", "packet" to "packet", "packets" to "packet",
    "pkt" to "packet", "pack" to "packet", "packs" to "packet", "pao" to "pao",
    "paav" to "pao", "darjan" to "darjan", "dozen" to "darjan", "dozens" to "darjan",
    "piece" to "piece", "pieces" to "piece", "pcs" to "piece", "nag" to "piece",
    "dabba" to "dabba", "dabbe" to "dabba", "bottle" to "bottle", "bottles" to "bottle",
    "botal" to "bottle", "botalen" to "bottle", "box" to "box", "boxes" to "box",
    "bag" to "bag", "bags" to "bag", "tin" to "tin", "tins" to "tin",
    "jar" to "jar", "jars" to "jar", "sack" to "bori", "sacks" to "bori",
    "किलो" to "kilo", "किलोग्राम" to "kilo", "ग्राम" to "gram", "लीटर" to "litre",
    "पेटी" to "peti", "पेटियां" to "peti", "पैकेट" to "packet", "दर्जन" to "darjan",
    "बोरी" to "bori", "बोतल" to "bottle", "डिब्बा" to "dabba", "पीस" to "piece",
)

private val MONEY_WORDS = setOf(
    "rupaye", "rupaya", "rupee", "rupees", "rupya", "rupay", "rupiya",
    "rs", "rps", "paisa", "paise",
    "रुपये", "रुपया", "रुपए", "रुपय", "पैसे", "पैसा",
)

fun round2(value: Double): Double = (value * 100.0).roundToLong() / 100.0

fun normalizeText(raw: String): String {
    val lowered = raw.lowercase().map { DIGITS[it] ?: it }.joinToString("")
    return lowered
        .replace("₹", " rupaye ")
        // Keep \p{M}: Devanagari vowel signs (matras) are combining marks, and
        // stripping them turns "रमेश" into "रमश".
        .replace(Regex("[^\\p{L}\\p{M}\\p{N}\\s.,?]"), " ")
        .replace(Regex("(\\d),(\\d)"), "$1$2")
        .replace(Regex("\\s+"), " ")
        .trim()
}

fun tokenize(raw: String): List<String> =
    normalizeText(raw)
        .split(Regex("[\\s,]+"))
        .map { it.trim('.', ',', '?', '!') }
        .filter { it.isNotEmpty() }

fun isMoneyWord(token: String): Boolean = MONEY_WORDS.contains(token)

fun isNumberToken(token: String): Boolean =
    Regex("^\\d+(\\.\\d+)?$").matches(token) ||
        NUMBER_WORDS.containsKey(token) ||
        FRACTIONS.containsKey(token) ||
        MULTIPLIERS.containsKey(token)

private data class NumberToken(val isMultiplier: Boolean, val value: Double)

private fun readNumberToken(token: String): NumberToken? {
    Regex("^\\d+(\\.\\d+)?$").find(token)?.let {
        return NumberToken(false, token.toDouble())
    }
    MULTIPLIERS[token]?.let { return NumberToken(true, it) }
    FRACTIONS[token]?.let { return NumberToken(false, it) }
    NUMBER_WORDS[token]?.let { return NumberToken(false, it) }
    return null
}

data class FoundNumber(
    val value: Double,
    val unit: String?,
    val money: Boolean,
    val start: Int,
    val end: Int,
)

/**
 * Finds number phrases in a token list.
 * "do sau pachas" -> 250, "dhai sau" -> 250, "dedh kilo" -> 1.5 kilo,
 * "140 rupaye" -> 140 (money).
 */
fun findNumbers(tokens: List<String>): List<FoundNumber> {
    val found = mutableListOf<FoundNumber>()
    var i = 0
    while (i < tokens.size) {
        if (!isNumberToken(tokens[i])) {
            i += 1
            continue
        }
        val start = i
        var acc = 0.0
        var pending = 0.0
        var sawAny = false
        while (i < tokens.size && isNumberToken(tokens[i])) {
            val token = tokens[i]
            val part = readNumberToken(token) ?: break
            sawAny = true
            if (part.isMultiplier) {
                acc += (if (pending == 0.0) 1.0 else pending) * part.value
                pending = 0.0
                i += 1
            } else if (FRACTION_DELTA.containsKey(token)) {
                val nextToken = tokens.getOrNull(i + 1)
                val nextPart = nextToken?.let { readNumberToken(it) }
                if (nextToken != null && !FRACTION_DELTA.containsKey(nextToken) &&
                    nextPart != null && !nextPart.isMultiplier
                ) {
                    // "paune do sau" = 175, not 275.
                    pending += nextPart.value + FRACTION_DELTA.getValue(token)
                    i += 2
                } else {
                    pending += part.value
                    i += 1
                }
            } else {
                pending += part.value
                i += 1
            }
        }
        val value = acc + pending
        if (!sawAny || value <= 0) continue

        var unit: String? = null
        var money = false
        if (i < tokens.size) {
            val next = tokens[i]
            val measure = MEASURE_UNITS[next]
            if (measure != null) {
                unit = measure
                i += 1
            } else if (isMoneyWord(next)) {
                money = true
                i += 1
            }
        }
        found.add(FoundNumber(value, unit, money, start, i))
    }
    return found
}

/** Indian-format currency, no decimals for whole rupees. */
fun rupees(value: Double): String {
    val rounded = round2(value)
    val format = NumberFormat.getNumberInstance(Locale.forLanguageTag("en-IN"))
    format.maximumFractionDigits = if (rounded == floor(rounded)) 0 else 2
    format.minimumFractionDigits = 0
    format.isGroupingUsed = true
    return "₹" + format.format(rounded)
}

fun formatQty(value: Double): String =
    if (value == floor(value)) value.toLong().toString() else round2(value).toString()

/** Turns a number into the words a shopkeeper would hear. */
fun spokenAmount(value: Double): String {
    val whole = round2(value)
    if (whole == floor(whole) && whole >= 100) {
        val hundreds = (whole / 100).toInt()
        val rest = (whole % 100).toInt()
        if (rest == 0) return "$hundreds sau"
        if (hundreds == 1) return "ek sau $rest"
        return "$hundreds sau $rest"
    }
    return if (whole == floor(whole)) whole.toLong().toString() else whole.toString()
}
