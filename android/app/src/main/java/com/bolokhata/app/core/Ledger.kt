package com.bolokhata.app.core

import java.util.UUID
import kotlin.math.max
import kotlin.math.min

fun newId(prefix: String): String = "$prefix-${UUID.randomUUID()}"

private fun norm(value: String): String = value.trim().lowercase()

fun emptyGraph(): LedgerGraph = LedgerGraph()

fun findCustomer(graph: LedgerGraph, name: String): CustomerNode? =
    graph.customers.firstOrNull { norm(it.name) == norm(name) }

private fun sumAllocated(node: LedgerNode): Double =
    round2(node.allocations.sumOf { it.amount })

fun creditPaid(credit: LedgerNode): Double = min(credit.amount, sumAllocated(credit))

fun creditRemaining(credit: LedgerNode): Double =
    round2(max(0.0, credit.amount - creditPaid(credit)))

/** "open" | "partial" | "paid" */
fun creditStatus(credit: LedgerNode): String {
    val paid = creditPaid(credit)
    if (paid <= 0.0) return "open"
    return if (paid >= credit.amount) "paid" else "partial"
}

fun paymentUnallocated(payment: LedgerNode): Double =
    round2(max(0.0, payment.amount - sumAllocated(payment)))

private fun link(
    nodes: List<LedgerNode>,
    creditId: String,
    paymentId: String,
    amount: Double,
    at: Long,
): List<LedgerNode> = nodes.map { node ->
    when (node.id) {
        creditId -> node.copy(
            allocations = node.allocations + Allocation(paymentId, amount, at),
        )
        paymentId -> node.copy(
            allocations = node.allocations + Allocation(creditId, amount, at),
        )
        else -> node
    }
}

private fun resolveCustomer(
    graph: LedgerGraph,
    name: String,
    customerId: String?,
    at: Long,
): Pair<CustomerNode, List<CustomerNode>> {
    val existing = if (customerId != null) {
        graph.customers.firstOrNull { it.id == customerId }
    } else {
        findCustomer(graph, name)
    }
    return if (existing != null) {
        existing to graph.customers
    } else {
        val created = CustomerNode(
            id = customerId ?: newId("cust"),
            name = name.trim(),
            createdAt = at,
        )
        created to (graph.customers + created)
    }
}

data class CreditResult(
    val graph: LedgerGraph,
    val customer: CustomerNode,
    val credit: LedgerNode,
    val appliedFromAdvance: Double,
)

/**
 * Creates a customer (if new) plus one credit. Any unallocated payment the
 * customer already has is applied oldest-first, so an advance settles a later
 * bill without a second entry.
 */
fun addCredit(
    graph: LedgerGraph,
    customerName: String,
    amount: Double,
    items: List<String> = emptyList(),
    at: Long = System.currentTimeMillis(),
    source: String = "voice",
    customerId: String? = null,
): CreditResult {
    val safeAmount = round2(max(0.0, amount))
    val (customer, customers) = resolveCustomer(graph, customerName, customerId, at)
    val credit = LedgerNode(
        id = newId("credit"),
        customerId = customer.id,
        kind = "credit",
        amount = safeAmount,
        items = items,
        at = at,
        source = source,
        allocations = emptyList(),
    )
    var nodes = graph.nodes + credit
    var applied = 0.0
    if (safeAmount > 0) {
        val advances = nodes.filter { it.kind == "payment" && it.customerId == customer.id }
            .sortedBy { it.at }
        for (advance in advances) {
            if (applied >= safeAmount) break
            val current = nodes.firstOrNull { it.id == advance.id } ?: continue
            val available = paymentUnallocated(current)
            if (available <= 0) continue
            val take = round2(min(available, safeAmount - applied))
            nodes = link(nodes, credit.id, advance.id, take, at)
            applied = round2(applied + take)
        }
    }
    return CreditResult(
        graph = graph.copy(customers = customers, nodes = nodes),
        customer = customer,
        credit = nodes.first { it.id == credit.id },
        appliedFromAdvance = applied,
    )
}

data class PaymentResult(
    val graph: LedgerGraph,
    val customer: CustomerNode,
    val payment: LedgerNode,
    val cleared: List<LedgerNode>,
    val applied: Double,
    val leftover: Double,
)

/** Records a payment and settles outstanding credits oldest-first. */
fun addPayment(
    graph: LedgerGraph,
    customerName: String,
    amount: Double,
    at: Long = System.currentTimeMillis(),
    source: String = "voice",
    customerId: String? = null,
): PaymentResult {
    val safeAmount = round2(max(0.0, amount))
    val (customer, customers) = resolveCustomer(graph, customerName, customerId, at)
    val payment = LedgerNode(
        id = newId("payment"),
        customerId = customer.id,
        kind = "payment",
        amount = safeAmount,
        at = at,
        source = source,
        allocations = emptyList(),
    )
    var nodes = graph.nodes + payment
    val outstanding = nodes
        .filter { it.kind == "credit" && it.customerId == customer.id && creditRemaining(it) > 0 }
        .sortedBy { it.at }

    var left = safeAmount
    for (credit in outstanding) {
        if (left <= 0) break
        val current = nodes.firstOrNull { it.id == credit.id } ?: continue
        val need = creditRemaining(current)
        val take = round2(min(need, left))
        if (take <= 0) continue
        nodes = link(nodes, credit.id, payment.id, take, at)
        left = round2(left - take)
    }

    val cleared = nodes
        .filter { it.kind == "credit" && it.customerId == customer.id }
        .filter { creditRemaining(it) == 0.0 && it.allocations.any { a -> a.counterpartId == payment.id } }
        .sortedBy { it.at }

    return PaymentResult(
        graph = graph.copy(customers = customers, nodes = nodes),
        customer = customer,
        payment = nodes.first { it.id == payment.id },
        cleared = cleared,
        applied = round2(safeAmount - left),
        leftover = round2(left),
    )
}

fun customerView(graph: LedgerGraph, customer: CustomerNode): CustomerView {
    val credits = graph.nodes
        .filter { it.kind == "credit" && it.customerId == customer.id }
        .sortedByDescending { it.at }
    val payments = graph.nodes
        .filter { it.kind == "payment" && it.customerId == customer.id }
        .sortedByDescending { it.at }
    val events = (credits + payments).sortedByDescending { it.at }
    return CustomerView(
        customer = customer,
        credits = credits,
        payments = payments,
        events = events,
        balance = round2(credits.sumOf { creditRemaining(it) }),
        advance = round2(payments.sumOf { paymentUnallocated(it) }),
        udhaarTotal = round2(credits.sumOf { it.amount }),
        jamaTotal = round2(payments.sumOf { it.amount }),
        lastAt = events.firstOrNull()?.at,
    )
}

fun customerViews(graph: LedgerGraph): List<CustomerView> =
    graph.customers
        .map { customerView(graph, it) }
        .sortedWith(compareByDescending<CustomerView> { it.balance }.thenBy { it.customer.name.lowercase() })

fun allEvents(graph: LedgerGraph): List<LedgerNode> = graph.nodes.sortedByDescending { it.at }

fun findView(graph: LedgerGraph, name: String): CustomerView? =
    findCustomer(graph, name)?.let { customerView(graph, it) }

fun pendingTotal(graph: LedgerGraph): Double =
    round2(customerViews(graph).sumOf { it.balance })

data class TodayTotals(val udhaar: Double, val jama: Double, val count: Int)

fun todayTotals(graph: LedgerGraph): TodayTotals {
    val calendar = java.util.Calendar.getInstance()
    calendar.set(java.util.Calendar.HOUR_OF_DAY, 0)
    calendar.set(java.util.Calendar.MINUTE, 0)
    calendar.set(java.util.Calendar.SECOND, 0)
    calendar.set(java.util.Calendar.MILLISECOND, 0)
    val start = calendar.timeInMillis
    var udhaar = 0.0
    var jama = 0.0
    var count = 0
    for (node in graph.nodes) {
        if (node.at < start) continue
        if (node.kind == "credit") udhaar += node.amount else jama += node.amount
        count += 1
    }
    return TodayTotals(round2(udhaar), round2(jama), count)
}
