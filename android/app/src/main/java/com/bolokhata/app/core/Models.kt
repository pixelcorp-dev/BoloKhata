package com.bolokhata.app.core

import kotlinx.serialization.Serializable
import kotlinx.serialization.json.Json

@Serializable
data class CustomerNode(
    val id: String,
    val name: String,
    val phone: String? = null,
    val createdAt: Long = 0L,
)

@Serializable
data class Allocation(
    val counterpartId: String,
    val amount: Double,
    val at: Long,
)

/**
 * One ledger event. `kind` is "credit" (udhaar) or "payment" (jama).
 * A single class keeps the JSON byte-compatible with the web app.
 */
@Serializable
data class LedgerNode(
    val id: String,
    val customerId: String,
    val kind: String,
    val amount: Double,
    val items: List<String> = emptyList(),
    val at: Long = 0L,
    val source: String = "voice",
    val allocations: List<Allocation> = emptyList(),
) {
    val isCredit: Boolean get() = kind == "credit"
}

@Serializable
data class RestockItem(
    val id: String,
    val name: String,
    val qty: Double,
    val unit: String,
    val at: Long = 0L,
    val done: Boolean = false,
)

@Serializable
data class LedgerGraph(
    val version: Int = 2,
    val customers: List<CustomerNode> = emptyList(),
    val nodes: List<LedgerNode> = emptyList(),
    val restock: List<RestockItem> = emptyList(),
)

/** The exact envelope written by the web app's "Backup download". */
@Serializable
data class BackupEnvelope(
    val app: String = "BoloKhata",
    val version: Int = 2,
    val exportedAt: String? = null,
    val graph: LedgerGraph? = null,
)

val BoloJson: Json = Json {
    ignoreUnknownKeys = true
    encodeDefaults = true
    isLenient = true
    prettyPrint = true
}

data class CustomerView(
    val customer: CustomerNode,
    val credits: List<LedgerNode>,
    val payments: List<LedgerNode>,
    val events: List<LedgerNode>,
    val balance: Double,
    val advance: Double,
    val udhaarTotal: Double,
    val jamaTotal: Double,
    val lastAt: Long?,
)

// ------------------------------------------------------------------ commands

sealed interface PendingIntent {
    data class Customer(
        val direction: String,
        val amount: Double,
        val items: List<String>,
        val candidates: List<String>,
    ) : PendingIntent

    data class Amount(
        val direction: String,
        val customerName: String,
        val items: List<String>,
        val candidates: List<Double>,
    ) : PendingIntent
}

sealed interface Command {
    data class Log(
        val direction: String,
        val customerName: String,
        val amount: Double,
        val items: List<String>,
        val corrected: Boolean,
    ) : Command

    data class Restock(val name: String, val qty: Double, val unit: String) : Command
    data class Query(val customerName: String?) : Command
    data object Undo : Command
    data class Clarify(val question: String, val pending: PendingIntent) : Command
    data class Ignored(val reason: String) : Command
}

data class Snapshot(
    val graph: LedgerGraph,
    val undoUntil: Long = 0L,
    val undoLabel: String? = null,
)
