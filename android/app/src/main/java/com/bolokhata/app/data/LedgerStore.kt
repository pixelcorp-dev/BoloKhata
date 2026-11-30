package com.bolokhata.app.data

import android.content.Context
import com.bolokhata.app.core.BackupEnvelope
import com.bolokhata.app.core.BoloJson
import com.bolokhata.app.core.CreditResult
import com.bolokhata.app.core.CustomerNode
import com.bolokhata.app.core.CustomerView
import com.bolokhata.app.core.LedgerGraph
import com.bolokhata.app.core.LedgerNode
import com.bolokhata.app.core.PaymentResult
import com.bolokhata.app.core.RestockItem
import com.bolokhata.app.core.Snapshot
import com.bolokhata.app.core.addCredit
import com.bolokhata.app.core.addPayment
import com.bolokhata.app.core.customerView
import com.bolokhata.app.core.newId
import com.bolokhata.app.core.round2
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import java.io.File
import java.time.Instant
import java.util.concurrent.Executors
import java.util.concurrent.TimeUnit
import kotlin.math.max

class LedgerStore(context: Context) {

    private val appContext = context.applicationContext
    private val file = File(appContext.filesDir, "ledger.json")
    private val writer = Executors.newSingleThreadExecutor()

    private val history = ArrayDeque<Pair<LedgerGraph, String>>()

    private val _snapshot = MutableStateFlow(Snapshot(loadGraph()))
    val snapshot: StateFlow<Snapshot> = _snapshot.asStateFlow()

    val graph: LedgerGraph get() = _snapshot.value.graph

    private fun loadGraph(): LedgerGraph {
        if (!file.exists()) return LedgerGraph()
        return runCatching {
            parseGraph(file.readText()) ?: LedgerGraph()
        }.getOrElse {
            // Keep a copy instead of silently discarding a damaged ledger.
            runCatching {
                file.copyTo(File(appContext.filesDir, "ledger.corrupt-${System.currentTimeMillis()}.json"), overwrite = true)
            }
            LedgerGraph()
        }
    }

    fun parseGraph(text: String): LedgerGraph? {
        val trimmed = text.trim()
        if (!trimmed.startsWith("{")) return null
        val element = BoloJson.parseToJsonElement(trimmed)
        val obj = element as? kotlinx.serialization.json.JsonObject ?: return null
        return if (obj.containsKey("graph")) {
            BoloJson.decodeFromString(BackupEnvelope.serializer(), trimmed).graph
        } else {
            BoloJson.decodeFromString(LedgerGraph.serializer(), trimmed)
        }
    }

    private fun persist(graph: LedgerGraph) {
        writer.execute {
            runCatching {
                val temp = File(appContext.filesDir, "ledger.json.tmp")
                temp.writeText(BoloJson.encodeToString(LedgerGraph.serializer(), graph))
                if (!temp.renameTo(file)) {
                    file.writeText(temp.readText())
                    temp.delete()
                }
            }
        }
    }

    private fun commit(next: LedgerGraph, label: String?) {
        expireUndoIfNeeded()
        if (label != null) {
            history.addLast(_snapshot.value.graph to label)
            while (history.size > 10) history.removeFirst()
        }
        _snapshot.value = Snapshot(
            graph = next,
            undoUntil = if (label != null) System.currentTimeMillis() + UNDO_WINDOW_MS else 0L,
            undoLabel = label,
        )
        persist(next)
    }

    private fun expireUndoIfNeeded() {
        val current = _snapshot.value
        if (current.undoUntil > 0L && System.currentTimeMillis() > current.undoUntil) {
            history.clear()
            _snapshot.value = current.copy(undoUntil = 0L, undoLabel = null)
        }
    }

    // ------------------------------------------------------------------ writes

    fun addUdhaar(name: String, amount: Double, items: List<String>, source: String = "voice"): CreditResult {
        val result = addCredit(graph, name, amount, items, source = source)
        commit(result.graph, "$name: +${amount.toLong()}")
        return result
    }

    fun addJama(name: String, amount: Double, source: String = "voice"): PaymentResult {
        val result = addPayment(graph, name, amount, source = source)
        commit(result.graph, "$name: jama ${amount.toLong()}")
        return result
    }

    fun addRestock(name: String, qty: Double, unit: String): RestockItem {
        val item = RestockItem(
            id = newId("restock"),
            name = name,
            qty = qty,
            unit = unit,
            at = System.currentTimeMillis(),
            done = false,
        )
        commit(graph.copy(restock = listOf(item) + graph.restock), "Restock: $qty $unit $name")
        return item
    }

    fun toggleRestock(id: String) {
        val next = graph.restock.map { if (it.id == id) it.copy(done = !it.done) else it }
        _snapshot.value = _snapshot.value.copy(graph = graph.copy(restock = next))
        persist(_snapshot.value.graph)
    }

    fun deleteRestock(id: String) {
        val next = graph.restock.filterNot { it.id == id }
        _snapshot.value = _snapshot.value.copy(graph = graph.copy(restock = next))
        persist(_snapshot.value.graph)
    }

    fun setPhone(customerId: String, phone: String) {
        val cleaned = phone.replace(Regex("[^\\d+]"), "")
        val next = graph.customers.map {
            if (it.id == customerId) it.copy(phone = cleaned.ifBlank { null }) else it
        }
        _snapshot.value = _snapshot.value.copy(graph = graph.copy(customers = next))
        persist(_snapshot.value.graph)
    }

    fun addCustomer(name: String, phone: String? = null): CustomerNode? {
        val clean = name.trim()
        if (clean.isEmpty()) return null
        val existing = graph.customers.firstOrNull { it.name.equals(clean, ignoreCase = true) }
        if (existing != null) {
            if (!phone.isNullOrBlank()) setPhone(existing.id, phone)
            return existing
        }
        val customer = CustomerNode(
            id = newId("cust"),
            name = clean,
            phone = phone?.replace(Regex("[^\\d+]"), "")?.ifBlank { null },
            createdAt = System.currentTimeMillis(),
        )
        commit(graph.copy(customers = graph.customers + customer), "Customer: ${customer.name}")
        return customer
    }

    fun deleteCustomer(customerId: String) {
        val next = graph.copy(
            customers = graph.customers.filterNot { it.id == customerId },
            nodes = graph.nodes.filterNot { it.customerId == customerId },
        )
        commit(next, "Customer removed")
    }

    fun undo(): String? {
        expireUndoIfNeeded()
        if (_snapshot.value.undoUntil <= 0L) return null
        val last = history.removeLastOrNull() ?: return null
        _snapshot.value = Snapshot(graph = last.first, undoUntil = 0L, undoLabel = null)
        persist(last.first)
        return last.second
    }

    fun undoSecondsLeft(): Int {
        val until = _snapshot.value.undoUntil
        if (until <= 0L) return 0
        return max(0, ((until - System.currentTimeMillis()) / 1000.0).toInt() + 1)
    }

    fun clearAll() {
        history.clear()
        _snapshot.value = Snapshot(LedgerGraph())
        persist(LedgerGraph())
    }

    /** Replaces the whole ledger from a backup. Returns the customer count. */
    fun restore(text: String): Int {
        val parsed = parseGraph(text) ?: throw IllegalArgumentException("not_a_graph")
        history.clear()
        _snapshot.value = Snapshot(parsed)
        persist(parsed)
        return parsed.customers.size
    }

    fun exportJson(): String = BoloJson.encodeToString(
        BackupEnvelope.serializer(),
        BackupEnvelope(
            exportedAt = Instant.now().toString(),
            graph = graph,
        ),
    )

    fun exportFileName(): String {
        val date = java.time.LocalDate.now().toString()
        return "bolokhata-backup-$date.json"
    }

    fun views(): List<CustomerView> = graph.customers
        .map { customerView(graph, it) }
        .sortedWith(compareByDescending<CustomerView> { it.balance }.thenBy { it.customer.name.lowercase() })

    fun viewFor(customerId: String): CustomerView? =
        graph.customers.firstOrNull { it.id == customerId }?.let { customerView(graph, it) }

    fun totalDue(): Double = round2(views().sumOf { it.balance })

    fun eventsFor(customerId: String): List<LedgerNode> =
        graph.nodes.filter { it.customerId == customerId }.sortedByDescending { it.at }

    fun shutdown() {
        writer.shutdown()
        // Let the last queued write land before the process can be torn down.
        runCatching { writer.awaitTermination(2, TimeUnit.SECONDS) }
    }

    companion object {
        private const val UNDO_WINDOW_MS = 10_000L
    }
}
