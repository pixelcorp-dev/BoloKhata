package com.bolokhata.app.core

import com.bolokhata.app.i18n.Tr

/** Verbs that mean "this is a retail command", used as the hands-free noise gate. */
private val ACTION_VERBS = listOf(
    "likho", "likh", "likhdo", "likh do", "likhde", "jodo", "jod", "jod do",
    "kaato", "kato", "kaat do", "jama", "jamaa", "jama kar", "jama kar do",
    "jama karo", "baaki", "baki", "mangwana", "mangwani", "mangwao", "mangwa",
    "mangao", "manga do", "bhej", "bhejo", "bhej do", "hatao", "hata", "hata do",
    "hatado", "kitna", "kitne", "hisaab", "hisab", "order", "restock", "stock",
    "daal", "dal", "dal do", "daal do", "chadhao", "chada", "chadha do",
    "pucho", "batao", "bata do", "clear", "paid", "chukaya", "chuka", "bhugtan",
    "settle", "la do", "laana", "lagao", "udhaar", "udhar",
    "owe", "owes", "bought", "buy", "took", "gave", "give", "add",
    "diya", "diye", "liya", "liye", "bheja", "bheje", "sent",
    "लिखो", "लिख", "जोड़ो", "जोड़", "जमा", "हटाओ", "हटा", "कितना", "कितने",
    "हिसाब", "बाकी", "उधार", "दिया", "दिए", "दिये", "लिया", "लिए", "भेजा",
    "भेजे", "मंगवाना", "मंगाओ", "करो", "कर", "काटो", "चढ़ाओ", "बताओ",
    "पूछो", "ऑर्डर", "रेस्टॉक", "स्टॉक", "दो", "दे",
)

private val UNDO_WORDS = listOf(
    "hatao", "hata", "hata do", "hata de", "undo", "rollback", "wapas karo",
    "हटाओ", "हटा", "हटा दो", "वापस करो", "अंडू",
)
private val QUERY_WORDS = listOf(
    "kis kis", "kis-kis", "kaun kaun", "kaun baaki", "kaun baqi", "kaun baki",
    "baaki kaun", "baki kaun", "kitna baaki", "kitne baaki",
    "kitna baki", "kitne baki", "who owes", "hisaab", "hisab", "ledger",
    "list bhej", "reminder", "khaata batao", "baaki batao",
    "कौन बाकी", "किस किस", "कितना बाकी", "बाकी बताओ", "हिसाब", "किसका उधार",
    "सबका", "खाता बताओ",
)
private val RESTOCK_WORDS = listOf(
    "mangwana", "mangwani", "mangwao", "mangwa", "mangao", "manga do",
    "order", "restock", "stock", "laana", "la do", "kal ke liye",
    "मंगवाना", "मंगवानी", "मंगाओ", "मंगवा", "ऑर्डर", "रेस्टॉक", "स्टॉक",
    "कल के लिए",
)
private val SETTLE_WORDS = listOf(
    "jama", "jamaa", "jama kar", "jama karo", "jama kar do", "paid", "clear",
    "bhugtan", "chuka", "chukaya", "settle", "de diya", "de diye", "wapas kar",
    "paisa diya", "paisa de diya",
    "जमा", "जमा कर", "जमा करो", "मिला", "मिले", "चुका", "चुकाया", "भुगतान",
    "क्लियर",
)
/** "… diya" / "… gave" with an agent ("ne") means money received. */
private val GIVE_VERBS = listOf(
    "diya", "diye", "bheja", "bheje", "gave", "give", "sent",
    "दिया", "दिए", "दिये", "भेजा", "भेजे",
)
/** Explicit credit wording, where a give-verb is still a new udhaar. */
private val CREDIT_PHRASES = listOf(
    "udhaar diya", "udhar diya", "credit diya", "udhaar de diya", "udhar de diya",
    "gave udhaar", "gave credit", "give udhaar", "give credit", "on credit",
    "उधार दिया", "उधार दिए", "उधार दिये", "उधार पर", "क्रेडिट पर",
)
private val REPAIR_CUES = listOf(
    "nahi", "nahin", "nai", "matlab", "sorry", "galat", "arre nahi", "actually",
    "नहीं", "मतलब", "गलती", "सॉरी",
)

private val NAME_STOPWORDS = setOf(
    "aaj", "kal", "abhi", "parso", "subah", "shaam", "raat", "kis", "kis-kis",
    "kaun", "kaunse", "sab", "sabka", "total", "kitna", "kitne", "udhaar", "udhar",
    "baaki", "baki", "hisaab", "hisab", "ledger", "list", "reminder", "ek", "aur",
    "please", "plz", "bhaiya", "sahab", "who", "whom", "money", "due", "owes", "ne",
    "कौन", "किस", "किसका", "सब", "सबका", "कुल", "कितना", "कितने", "आज", "कल",
    "अभी", "उधार", "जमा", "बाकी", "हिसाब", "खाता", "लिस्ट", "पैसा", "पैसे",
    "और", "ने",
)

private val ITEM_FILLERS = setOf(
    "aur", "and", "of", "ka", "ke", "ki", "ko", "mein", "me", "se", "hai", "hain", "tha",
    "the", "ho", "gaya", "gayi", "gaye", "likho", "likh", "likhdo", "jodo",
    "jod", "chadhao", "chada", "kar", "karo", "do", "dedo", "de", "diya", "diye",
    "aaj", "kal", "abhi", "bhi", "please", "plz", "udhaar", "udhar", "khaate",
    "khate", "khaata", "khata", "credit", "jama", "jamaa", "total", "haan", "toh",
    "to", "bahut", "sirf", "jaldi", "wapas", "wala", "wali", "rupaye", "rupaya",
    "rupee", "rupees", "rupya", "rupay", "paisa", "paise", "rs", "mangwana",
    "mangwani", "mangao", "mangwao", "order", "karna", "karni", "chahiye", "liye",
    "stock", "restock", "lo", "le", "dena", "dijiye", "kijiye", "raha", "rahi",
    "rahe", "batao", "bata", "bhej", "bhejo", "paid", "pay", "payment",
    "owe", "owes", "bought", "buy", "took", "gave", "give", "add", "adds",
    "settled", "received", "sent",
    "को", "का", "के", "की", "में", "मे", "से", "ने", "है", "हैं", "था", "थी",
    "थे", "और", "भी", "तो", "पर", "उधार", "जमा", "खाते", "खाता", "रुपये",
    "रुपया", "रुपए", "पैसा", "पैसे", "लिखो", "लिख", "कर", "करो", "दिया",
    "दिए", "दिये", "लिया", "लिए", "आज", "कल", "अभी", "बहुत", "सिर्फ",
    "जल्दी", "वापस", "वाला", "वाली", "बाकी", "कुल", "मंगवाना", "मंगाओ",
    "ऑर्डर", "किए", "किया", "किये", "गया", "गई", "गए", "हुआ", "हुई",
    "हुए", "करना", "करने", "करके", "बोलो", "बोल", "सुनो",
)

/** Verbs that make a following "do"/"de" grammatical rather than a number. */
private val VERBS_BEFORE_PARTICLE = setOf(
    "kar", "karo", "kijiye", "likh", "likho", "jama", "jamaa", "bhej", "bhejo",
    "hata", "hatao", "mangwa", "mangwao", "mangao", "mangwana", "la", "le", "daal",
    "dal", "chadha", "chadhao", "de", "dijiye", "bata", "batao", "jod", "jodo",
    "kato", "kaato", "order", "pucho", "lagao",
)

private fun dropFillerParticles(tokens: List<String>): List<String> =
    tokens.filterIndexed { i, token ->
        if (token != "do" && token != "de") true
        else !(i > 0 && VERBS_BEFORE_PARTICLE.contains(tokens[i - 1]))
    }

private fun has(padded: String, phrases: List<String>): Boolean =
    phrases.any { padded.contains(" $it ") }

fun hasActionVerb(text: String): Boolean =
    has(" ${tokenize(text).joinToString(" ")} ", ACTION_VERBS)

private fun titleCase(value: String): String =
    value.split(" ").filter { it.isNotEmpty() }
        .joinToString(" ") { word -> word.replaceFirstChar { it.uppercase() } }

fun normalizeName(value: String): String =
    value.lowercase()
        // Keep combining marks so Devanagari names stay intact.
        .replace(Regex("[^\\p{L}\\p{M}\\s]"), " ")
        .replace(Regex("\\s+"), " ")
        .trim()

/**
 * Keeps name-like words. `strict` also drops verbs and filler particles;
 * the possessive path retries without that when the whole name was a word
 * like "Diya", which is both a common name and the verb "gave".
 */
private fun filterNameTokens(tokens: List<String>, strict: Boolean = true): List<String> =
    tokens.filter { t ->
        t.length > 1 &&
            !NAME_STOPWORDS.contains(t) &&
            // Number words ("paune", "das") are never a customer name.
            !isNumberToken(t) &&
            !Regex("^\\d+$").matches(t) &&
            !has(" $t ", UNDO_WORDS) &&
            !has(" $t ", QUERY_WORDS) &&
            !has(" $t ", RESTOCK_WORDS) &&
            (!strict ||
                (// "Sunita paid 250" must not turn the verb into part of the name.
                    !ITEM_FILLERS.contains(t) && !has(" $t ", ACTION_VERBS)))
    }

// Any script, so "रमेश को 140" names the same customer as "Ramesh ko 140".
private val POSSESSIVE = Regex(
    "(?:^|\\s)([\\p{L}\\p{M}]+(?:\\s+[\\p{L}\\p{M}]+){0,2})\\s+(?:ke\\s+khaate|ke\\s+khate|ke\\s+khaata|ke\\s+khata|" +
        "ka\\s+khaata|ka\\s+khaate|ka\\s+hisaab|ke\\s+hisaab|ka\\s+hisab|ke\\s+hisab|" +
        "ka\\s+baaki|ka|ke|ki|ko|के\\s+खाते|के\\s+खाता|का\\s+खाता|का\\s+हिसाब|के\\s+हिसाब|का\\s+बाकी" +
        "|को|के|का|की|में)(?=\\s|$)",
)

/** Pulls the customer name out of "Ramesh Sharma ke khaate mein …". */
private fun guessNameFromText(text: String): String? {
    val haystack = text.lowercase()
    var best: String? = null
    for (match in POSSESSIVE.findAll(haystack)) {
        val raw = match.groupValues[1].split(Regex("\\s+"))
        val strict = filterNameTokens(raw)
        // "Diya ko 100" names a customer, even though "diya" is also "gave".
        val name = if (strict.isNotEmpty()) strict else filterNameTokens(raw, strict = false)
        if (name.isNotEmpty()) best = name.takeLast(3).joinToString(" ")
    }
    if (best != null) return best

    val leading = mutableListOf<String>()
    for (token in tokenize(text)) {
        if (token.firstOrNull()?.isDigit() == true || isMoneyWord(token) || MEASURE_UNITS.containsKey(token)) break
        if (ITEM_FILLERS.contains(token) || token.length < 2) {
            if (leading.isNotEmpty()) break
            continue
        }
        leading.add(token)
        if (leading.size == 3) break
    }
    val tokens = filterNameTokens(leading)
    return if (tokens.isEmpty()) null else tokens.joinToString(" ")
}

private fun matchCustomers(guess: String, customers: List<CustomerNode>): List<CustomerNode> {
    val g = normalizeName(guess).split(" ").filter { it.isNotEmpty() }
    if (g.isEmpty()) return emptyList()
    return customers.filter { customer ->
        val ct = normalizeName(customer.name).split(" ").filter { it.isNotEmpty() }
        val guessInside = g.all { ct.contains(it) }
        val customerInside = ct.all { g.contains(it) }
        guessInside || customerInside
    }
}

private fun extractItems(tokens: List<String>): List<String> {
    val groups = mutableListOf(mutableListOf<String>())
    for (token in tokens) {
        if (token == "aur") {
            groups.add(mutableListOf())
            continue
        }
        if (ITEM_FILLERS.contains(token) || isMoneyWord(token) || MEASURE_UNITS.containsKey(token)) continue
        groups.last().add(token)
    }
    return groups
        .map { it.joinToString(" ").trim() }
        .filter { it.length > 1 }
        .map { titleCase(it) }
}

private fun directionOf(padded: String, tokens: List<String>): String {
    // "50 udhaar diya" is a new debt, even though it ends in "diya".
    if (has(padded, CREDIT_PHRASES)) return "udhaar"
    if (has(padded, SETTLE_WORDS)) return "jama"
    // "Ramesh ne 50 diya" / "Ramesh gave 50" is money received;
    // "Ramesh ko 50 diya" is a new udhaar, so the bare verb is not enough.
    val gave =
        tokens.contains("ne") ||
            tokens.contains("ने") ||
            tokens.contains("gave") ||
            tokens.contains("give") ||
            tokens.contains("sent")
    if (gave && has(padded, GIVE_VERBS)) return "jama"
    return "udhaar"
}

private fun parseLedger(text: String, customers: List<CustomerNode>, tr: Tr): Command {
    val tokens = dropFillerParticles(tokenize(text))
    val padded = " ${tokens.joinToString(" ")} "
    val direction = directionOf(padded, tokens)

    // ---- conversational repair: "200, nahi 250"
    var amountTokens = tokens
    var corrected = false
    var cueIndex = -1
    tokens.forEachIndexed { i, t -> if (REPAIR_CUES.contains(t)) cueIndex = i }
    if (cueIndex >= 0) {
        val after = tokens.drop(cueIndex + 1)
        if (after.any { it.firstOrNull()?.isDigit() == true || findNumbers(listOf(it)).isNotEmpty() }) {
            amountTokens = after
            corrected = true
        }
    }

    val numbers = findNumbers(amountTokens)
    val moneyNumbers = numbers.filter { it.money }
    val pool = if (moneyNumbers.isNotEmpty()) moneyNumbers else numbers
    if (pool.isEmpty()) {
        return Command.Ignored(tr.s("parse.noAmount"))
    }

    val guess = guessNameFromText(text)
    val guessTokens = (guess ?: "").split(" ").filter { it.isNotEmpty() }.toSet()
    // Don't repeat the customer's name as a billed item when the amount came first
    // ("250 rupaye Ramesh ko udhaar").
    fun itemsAfter(end: Int): List<String> =
        extractItems(amountTokens.drop(end).filter { !guessTokens.contains(it) })

    val uniqueValues = pool.map { it.value }.distinct()
    if (uniqueValues.size > 1) {
        val name = guess
            ?: return Command.Ignored(tr.s("parse.nameFirst"))
        val canonical = matchCustomers(name, customers).firstOrNull()?.name ?: titleCase(name)
        return Command.Clarify(
            question = tr.s("parse.whichAmount", "values" to tr.joinOr(uniqueValues.map { formatQty(it) })),
            pending = PendingIntent.Amount(
                direction = direction,
                customerName = canonical,
                items = itemsAfter(pool[0].end),
                candidates = uniqueValues.take(4),
            ),
        )
    }

    val chosen = pool[0]
    val items = itemsAfter(chosen.end)

    if (guess == null) return Command.Ignored(tr.s("parse.whose"))
    val matches = matchCustomers(guess, customers)
    if (matches.size > 1) {
        return Command.Clarify(
            question = tr.joinOr(matches.map { it.name }) + "?",
            pending = PendingIntent.Customer(
                direction = direction,
                amount = chosen.value,
                items = items,
                candidates = matches.take(4).map { it.name },
            ),
        )
    }

    return Command.Log(
        direction = direction,
        customerName = if (matches.size == 1) matches[0].name else titleCase(guess),
        amount = chosen.value,
        items = items,
        corrected = corrected,
    )
}

private fun parseRestock(text: String): Command {
    val tokens = dropFillerParticles(tokenize(text))
    val numbers = findNumbers(tokens)
    val chosen = numbers.firstOrNull { it.unit != null } ?: numbers.firstOrNull()
    val qty = chosen?.value ?: 1.0
    val unit = chosen?.unit ?: "packet"
    val after = if (chosen != null) tokens.drop(chosen.end) else tokens
    // "cheeni 2 kilo mangwana" puts the item before the quantity.
    val before = if (chosen != null) tokens.take(chosen.start) else emptyList()

    fun itemWords(source: List<String>): List<String> {
        val words = mutableListOf<String>()
        for (token in source) {
            if (ITEM_FILLERS.contains(token) || MEASURE_UNITS.containsKey(token) || isMoneyWord(token)) continue
            if (has(" $token ", RESTOCK_WORDS) || has(" $token ", ACTION_VERBS)) continue
            if (token.firstOrNull()?.isDigit() == true || isNumberToken(token)) continue
            words.add(token)
        }
        return words
    }

    val words = itemWords(after)
    val name = titleCase((if (words.isNotEmpty()) words else itemWords(before)).joinToString(" ").trim())
        .ifEmpty { "Item" }
    return Command.Restock(name, qty, unit)
}

private fun parseQuery(text: String, customers: List<CustomerNode>): Command {
    val guess = guessNameFromText(text) ?: return Command.Query(null)
    val matches = matchCustomers(guess, customers)
    return Command.Query(if (matches.isNotEmpty()) matches[0].name else titleCase(guess))
}

/** Splits "… chini likho, aur kal ke liye 2 peti oil mangwana hai" into two clauses. */
private fun splitCompound(tokens: List<String>): Pair<List<String>, List<String>>? {
    val padded = " ${tokens.joinToString(" ")} "
    val restockAt = tokens.indexOfFirst {
        listOf("mangwana", "mangwani", "mangwao", "mangwa", "mangao", "order", "restock", "stock").contains(it)
    }
    if (restockAt < 0) return null
    val hasLedger = has(
        padded,
        listOf("likho", "likh do", "jodo", "udhaar", "udhar", "khaate", "jama", "jamaa", "jama kar"),
    )
    if (!hasLedger) return null

    var start = restockAt
    while (start > 0 && tokens[start - 1] != "aur") start -= 1
    if (start == 0) return null
    val restock = tokens.drop(start)
    val ledger = tokens.take(start - 1)
    if (ledger.isEmpty() || restock.isEmpty()) return null
    return ledger to restock
}

fun parseCommands(
    raw: String,
    customers: List<CustomerNode>,
    tr: Tr,
    requireVerb: Boolean = false,
): List<Command> {
    val tokens = tokenize(raw)
    if (tokens.isEmpty()) return listOf(Command.Ignored(tr.s("parse.nothing")))
    val padded = " ${tokens.joinToString(" ")} "

    if (requireVerb && !has(padded, ACTION_VERBS)) {
        return listOf(Command.Ignored(tr.s("parse.chatter")))
    }

    if (has(padded, UNDO_WORDS) || (padded.contains(" galti ") && padded.contains(" pichl"))) {
        return listOf(Command.Undo)
    }

    splitCompound(tokens)?.let { (ledger, restock) ->
        return listOf(
            parseLedger(ledger.joinToString(" "), customers, tr),
            parseRestock(restock.joinToString(" ")),
        )
    }

    if (has(padded, QUERY_WORDS) || Regex(" kitna .*baaki | kis kis ").containsMatchIn(padded)) {
        return listOf(parseQuery(raw, customers))
    }

    if (has(padded, RESTOCK_WORDS)) return listOf(parseRestock(raw))

    return listOf(parseLedger(raw, customers, tr))
}

/** Resolves a "Ramesh Sharma ya Ramesh Verma?" or "50 ya 15?" answer. */
fun resolvePending(
    pending: PendingIntent,
    answer: String,
    customers: List<CustomerNode>,
    tr: Tr,
): Command? {
    val tokens = tokenize(answer)
    val padded = " ${tokens.joinToString(" ")} "

    when (pending) {
        is PendingIntent.Customer -> {
            val matches = matchCustomers(answer, customers)
                .filter { pending.candidates.contains(it.name) }
            val picked = when {
                matches.size == 1 -> matches[0].name
                else -> pending.candidates.firstOrNull { candidate ->
                    normalizeName(candidate).split(" ")
                        .filter { it.isNotEmpty() }
                        .all { padded.contains(" $it ") }
                }
            } ?: return null
            return Command.Log(
                direction = pending.direction,
                customerName = picked,
                amount = pending.amount,
                items = pending.items,
                corrected = false,
            )
        }

        is PendingIntent.Amount -> {
            val numbers = findNumbers(tokens).map { it.value }
            val picked = numbers.firstOrNull { pending.candidates.contains(it) }
            val canonical = matchCustomers(pending.customerName, customers).firstOrNull()?.name
                ?: pending.customerName
            if (picked == null) {
                if (pending.candidates.size == 1) {
                    return Command.Log(
                        direction = pending.direction,
                        customerName = canonical,
                        amount = pending.candidates[0],
                        items = pending.items,
                        corrected = false,
                    )
                }
                return null
            }
            return Command.Log(
                direction = pending.direction,
                customerName = canonical,
                amount = picked,
                items = pending.items,
                corrected = false,
            )
        }
    }
}

/** Used by the intro demo: what a command means, without touching the ledger. */
fun applyDemo(graph: LedgerGraph, command: Command): DemoResult = when (command) {
    is Command.Log -> if (command.direction == "udhaar") {
        val result = addCredit(graph, command.customerName, command.amount, command.items)
        DemoResult(
            graph = result.graph,
            customer = result.customer,
            creditAmount = command.amount,
            applied = result.appliedFromAdvance,
        )
    } else {
        val result = addPayment(graph, command.customerName, command.amount)
        DemoResult(
            graph = result.graph,
            customer = result.customer,
            payment = result.payment,
            cleared = result.cleared.size,
            leftover = result.leftover,
        )
    }
    is Command.Restock -> DemoResult(graph = graph, restock = command)
    else -> DemoResult(graph = graph)
}

data class DemoResult(
    val graph: LedgerGraph,
    val customer: CustomerNode? = null,
    val creditAmount: Double = 0.0,
    val applied: Double = 0.0,
    val payment: LedgerNode? = null,
    val cleared: Int = 0,
    val leftover: Double = 0.0,
    val restock: Command.Restock? = null,
)
