package com.bolokhata.app.ui

import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import com.bolokhata.app.ai.AiAssist
import com.bolokhata.app.ai.AiException
import com.bolokhata.app.core.Command
import com.bolokhata.app.core.CustomerView
import com.bolokhata.app.core.PendingIntent
import com.bolokhata.app.core.customerViews
import com.bolokhata.app.core.findView
import com.bolokhata.app.core.formatQty
import com.bolokhata.app.core.hasActionVerb
import com.bolokhata.app.core.normalizeName
import com.bolokhata.app.core.parseCommands
import com.bolokhata.app.core.resolvePending
import com.bolokhata.app.core.rupees
import com.bolokhata.app.core.whatsappLink
import com.bolokhata.app.data.LedgerStore
import com.bolokhata.app.data.AppSettings
import com.bolokhata.app.i18n.Tr

enum class Tone { OK, WARN, ASK }

sealed interface UiAction {
    data object OpenLedger : UiAction
    data object OpenRestock : UiAction
    data class WhatsApp(val link: String, val text: String) : UiAction
}

data class Exchange(
    val id: Long,
    val you: String,
    val reply: String,
    val tone: Tone,
    val action: UiAction? = null,
)

private data class Outcome(
    val reply: String,
    val spoken: String,
    val tone: Tone,
    val action: UiAction? = null,
)

/**
 * Runs the same deterministic command pipeline as the web app: parse, apply,
 * answer, and keep up to three replies for the screen.
 */
class BoloController(
    private val store: LedgerStore,
    private val settings: AppSettings,
) {
    var replies by mutableStateOf<List<Exchange>>(emptyList())
        private set
    var pending by mutableStateOf<PendingIntent?>(null)
        private set
    var lastUnparsed by mutableStateOf<String?>(null)
        private set
    var aiBusy by mutableStateOf(false)
        private set
    var aiMessage by mutableStateOf<String?>(null)

    var speak: ((String) -> Unit)? = null
    private var counter = 0L

    fun dismissPending() {
        pending = null
    }

    fun clearReplies() {
        replies = emptyList()
    }

    fun handle(raw: String, source: String, handsFree: Boolean, tr: Tr): Boolean {
        val text = raw.trim()
        if (text.isEmpty()) return false
        val graph = store.graph

        val waiting = pending
        if (waiting != null) {
            val resolved = resolvePending(waiting, text, graph.customers, tr)
            if (resolved != null) {
                pending = null
                val outcome = runCommand(resolved, tr)
                record(text, outcome)
                return true
            }
            if (!hasActionVerb(text)) {
                val names = tr.joinOr(
                    when (waiting) {
                        is PendingIntent.Customer -> waiting.candidates
                        is PendingIntent.Amount -> waiting.candidates.map { formatQty(it) }
                    },
                )
                val ask = if (waiting is PendingIntent.Customer) {
                    tr.s("reply.whichCustomer", "names" to names)
                } else {
                    tr.s("reply.whichAmount", "names" to names)
                }
                record(
                    text,
                    Outcome(
                        reply = tr.s("reply.notUnderstood") + " " + ask,
                        spoken = ask,
                        tone = Tone.ASK,
                    ),
                )
                return true
            }
            pending = null
        }

        val commands = parseCommands(text, graph.customers, tr, requireVerb = source == "voice" && handsFree)
        val replyParts = mutableListOf<String>()
        val spokenParts = mutableListOf<String>()
        var tone = Tone.OK
        var action: UiAction? = null
        var ignored = false

        for (command in commands) {
            if (command is Command.Ignored) ignored = true
            val outcome = runCommand(command, tr)
            replyParts.add(outcome.reply)
            if (outcome.spoken.isNotEmpty()) spokenParts.add(outcome.spoken)
            if (outcome.action != null) action = outcome.action
            if (outcome.tone != Tone.OK) tone = outcome.tone
        }
        if (replyParts.isEmpty()) return false

        lastUnparsed = if (ignored) text else null
        record(
            text,
            Outcome(
                reply = replyParts.joinToString(" "),
                spoken = spokenParts.joinToString(" "),
                tone = tone,
                action = action,
            ),
        )
        return true
    }

    private fun record(you: String, outcome: Outcome) {
        counter += 1
        replies = (listOf(Exchange(counter, you, outcome.reply, outcome.tone, outcome.action)) + replies)
            .take(3)
        if (settings.state.value.voiceReplies) speak?.invoke(outcome.spoken)
    }

    private fun runCommand(command: Command, tr: Tr): Outcome = when (command) {
        is Command.Log -> {
            val correction = if (command.corrected) tr.s("reply.correction") else ""
            if (command.direction == "udhaar") {
                val result = store.addUdhaar(command.customerName, command.amount, command.items)
                val items = if (command.items.isNotEmpty()) " — " + command.items.joinToString(", ") else ""
                val advance = if (result.appliedFromAdvance > 0) {
                    tr.s("reply.appliedAdvance", "amount" to rupees(result.appliedFromAdvance))
                } else ""
                val balance = store.viewFor(result.customer.id)?.balance ?: 0.0
                val balanceText = if (balance > 0) {
                    tr.s("reply.stillDue", "balance" to rupees(balance))
                } else {
                    tr.s("reply.allClear")
                }
                val reply = correction + tr.s(
                    "reply.udhaar",
                    "name" to result.customer.name,
                    "amount" to rupees(command.amount),
                    "items" to items,
                    "balanceText" to balanceText,
                    "advance" to advance,
                )
                Outcome(reply, reply, Tone.OK)
            } else {
                val result = store.addJama(command.customerName, command.amount)
                val view = store.viewFor(result.customer.id)
                val cleared = if (result.cleared.isNotEmpty()) {
                    tr.s("reply.cleared", "n" to result.cleared.size)
                } else ""
                val advance = if (result.leftover > 0) {
                    tr.s("reply.advanceLeft", "amount" to rupees(result.leftover))
                } else ""
                val balance = view?.balance ?: 0.0
                val balanceText = if (balance > 0) {
                    tr.s("reply.stillDue", "balance" to rupees(balance))
                } else {
                    tr.s("reply.allClear")
                }
                val reply = (correction + tr.s(
                    "reply.jama",
                    "name" to result.customer.name,
                    "amount" to rupees(command.amount),
                    "cleared" to cleared,
                    "balanceText" to balanceText,
                    "advance" to advance,
                )).replace(Regex("\\s+"), " ").trim()
                Outcome(reply, reply, Tone.OK)
            }
        }

        is Command.Restock -> {
            store.addRestock(command.name, command.qty, command.unit)
            val reply = tr.s(
                "reply.restock",
                "qty" to formatQty(command.qty),
                "unit" to command.unit,
                "name" to command.name,
            )
            Outcome(reply, reply, Tone.OK, UiAction.OpenRestock)
        }

        is Command.Query -> {
            val graph = store.graph
            val found: CustomerView? = command.customerName?.let { name ->
                findView(graph, name) ?: customerViews(graph).firstOrNull {
                    normalizeName(it.customer.name).startsWith(normalizeName(name))
                }
            }
            if (command.customerName != null && found == null) {
                Outcome(
                    tr.s("reply.noCustomer", "name" to command.customerName),
                    tr.s("reply.noCustomerShort", "name" to command.customerName),
                    Tone.WARN,
                )
            } else if (found != null) {
                if (found.balance <= 0) {
                    val reply = tr.s("reply.clearAccount", "name" to found.customer.name)
                    Outcome(reply, reply, Tone.OK)
                } else {
                    Outcome(
                        reply = tr.s(
                            "reply.dueAccount",
                            "name" to found.customer.name,
                            "amount" to rupees(found.balance),
                        ),
                        spoken = tr.s(
                            "reply.dueAccountShort",
                            "name" to found.customer.name,
                            "amount" to rupees(found.balance),
                        ),
                        tone = Tone.OK,
                        action = UiAction.WhatsApp(
                            whatsappLink(found, tr),
                            com.bolokhata.app.core.reminderMessage(found, tr),
                        ),
                    )
                }
            } else {
                val pendingList = customerViews(graph).filter { it.balance > 0 }
                if (pendingList.isEmpty()) {
                    val reply = tr.s("reply.nothingPending")
                    Outcome(reply, reply, Tone.OK)
                } else {
                    val total = pendingList.sumOf { it.balance }
                    val top = pendingList.take(3)
                        .joinToString(", ") { "${it.customer.name} ${rupees(it.balance)}" }
                    Outcome(
                        reply = tr.s(
                            "reply.pendingList",
                            "n" to pendingList.size,
                            "total" to rupees(total),
                            "top" to top,
                            "more" to if (pendingList.size > 3) tr.s("reply.more") else "",
                        ),
                        spoken = tr.s(
                            "reply.pendingList",
                            "n" to pendingList.size,
                            "total" to rupees(total),
                            "top" to "",
                            "more" to "",
                        ).trim(),
                        tone = Tone.OK,
                        action = UiAction.OpenLedger,
                    )
                }
            }
        }

        Command.Undo -> {
            val label = store.undo()
            Outcome(
                reply = if (label != null) tr.s("reply.undone", "label" to label) else tr.s("reply.nothingToUndo"),
                spoken = if (label != null) tr.s("reply.undoneShort") else tr.s("reply.nothingToUndo"),
                tone = if (label != null) Tone.OK else Tone.WARN,
            )
        }

        is Command.Clarify -> {
            pending = command.pending
            Outcome(command.question, command.question, Tone.ASK)
        }

        is Command.Ignored -> Outcome(command.reason, "", Tone.WARN)
    }

    /** Sends one sentence to the configured AI provider and applies what it returns. */
    suspend fun askAi(text: String, tr: Tr): Boolean {
        val state = settings.state.value
        val key = settings.currentKey()
        if (key.isBlank()) {
            aiMessage = tr.s("ai.nokey")
            return false
        }
        aiBusy = true
        aiMessage = null
        return try {
            val commands = AiAssist.parse(text, state.provider, state.model, state.baseUrl, key)
            if (commands.isEmpty()) {
                aiMessage = tr.s("ai.empty")
                false
            } else {
                var tone = Tone.OK
                val replyParts = mutableListOf<String>()
                val spokenParts = mutableListOf<String>()
                for (command in commands) {
                    val outcome = runCommand(command, tr)
                    replyParts.add(outcome.reply)
                    if (outcome.spoken.isNotEmpty()) spokenParts.add(outcome.spoken)
                    if (outcome.tone != Tone.OK) tone = outcome.tone
                }
                counter += 1
                replies = (listOf(
                    Exchange(counter, text, replyParts.joinToString(" "), tone),
                ) + replies).take(3)
                aiMessage = tr.s("ai.applied", "n" to commands.size)
                lastUnparsed = null
                if (settings.state.value.voiceReplies) speak?.invoke(spokenParts.joinToString(" "))
                true
            }
        } catch (error: AiException) {
            aiMessage = if (error.message?.startsWith("http_") == true) {
                val code = error.message?.removePrefix("http_")?.substringBefore(":") ?: ""
                tr.s("ai.http", "code" to code)
            } else {
                tr.s("ai.parse")
            }
            false
        } catch (error: Exception) {
            aiMessage = tr.s("ai.parse")
            false
        } finally {
            aiBusy = false
        }
    }
}
