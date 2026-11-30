package com.bolokhata.app

import com.bolokhata.app.core.BoloJson
import com.bolokhata.app.core.Command
import com.bolokhata.app.core.LedgerGraph
import com.bolokhata.app.core.addCredit
import com.bolokhata.app.core.addPayment
import com.bolokhata.app.core.creditRemaining
import com.bolokhata.app.core.creditStatus
import com.bolokhata.app.core.customerView
import com.bolokhata.app.core.findNumbers
import com.bolokhata.app.core.parseCommands
import com.bolokhata.app.core.paymentUnallocated
import com.bolokhata.app.core.resolvePending
import com.bolokhata.app.core.rupees
import com.bolokhata.app.core.tokenize
import com.bolokhata.app.i18n.Lang
import com.bolokhata.app.i18n.Tr
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertTrue
import org.junit.Test

class CoreTest {

    private val tr = Tr(Lang.HINGLISH)

    // ------------------------------------------------------------- numbers

    @Test
    fun `number words combine with multipliers`() {
        assertEquals(250.0, findNumbers(tokenize("do sau pachas")).first().value, 0.001)
    }

    @Test
    fun `fractions and units are read`() {
        val found = findNumbers(tokenize("dedh kilo doodh"))
        assertEquals(1.5, found.first().value, 0.001)
        assertEquals("kilo", found.first().unit)
    }

    @Test
    fun `rupees use indian grouping`() {
        assertEquals("₹1,250", rupees(1250.0))
        assertEquals("₹140", rupees(140.0))
    }

    // -------------------------------------------------------------- parser

    @Test
    fun `credit sentence is understood`() {
        val command = parseCommands(
            "Ramesh Sharma ke khaate mein 140 rupaye doodh aur chini likho",
            emptyList(),
            tr,
        ).first()
        assertTrue(command is Command.Log)
        command as Command.Log
        assertEquals("udhaar", command.direction)
        assertEquals("Ramesh Sharma", command.customerName)
        assertEquals(140.0, command.amount, 0.001)
        assertEquals(listOf("Doodh", "Chini"), command.items)
    }

    @Test
    fun `correction replaces the earlier amount`() {
        val command = parseCommands(
            "Sunita didi ka 200 nahi 250 rupaye jama kar lo",
            emptyList(),
            tr,
        ).first() as Command.Log
        assertEquals("jama", command.direction)
        assertEquals(250.0, command.amount, 0.001)
        assertEquals("Sunita Didi", command.customerName)
        assertTrue(command.corrected)
    }

    @Test
    fun `restock keeps quantity and unit`() {
        val command = parseCommands(
            "Kal ke liye 2 peti Fortune oil mangwana hai",
            emptyList(),
            tr,
        ).first() as Command.Restock
        assertEquals(2.0, command.qty, 0.001)
        assertEquals("peti", command.unit)
        assertTrue(command.name.contains("Fortune", ignoreCase = true))
    }

    @Test
    fun `pending query has no name`() {
        val command = parseCommands("Aaj kis kis ka udhaar baaki hai", emptyList(), tr).first()
        assertTrue(command is Command.Query)
        assertEquals(null, (command as Command.Query).customerName)
    }

    @Test
    fun `undo phrase is recognised`() {
        val command = parseCommands("Galti ho gayi, pichla hatao", emptyList(), tr).first()
        assertEquals(Command.Undo, command)
    }

    @Test
    fun `two matching names ask instead of guessing`() {
        val customers = listOf(
            com.bolokhata.app.core.CustomerNode("1", "Ramesh Sharma"),
            com.bolokhata.app.core.CustomerNode("2", "Ramesh Verma"),
        )
        val command = parseCommands("Ramesh ke khaate mein 100 likho", customers, tr).first()
        assertTrue(command is Command.Clarify)
        val pending = (command as Command.Clarify).pending
        assertTrue(pending is com.bolokhata.app.core.PendingIntent.Customer)
        assertEquals(2, (pending as com.bolokhata.app.core.PendingIntent.Customer).candidates.size)
    }

    @Test
    fun `clarify answer resolves to the picked customer`() {
        val customers = listOf(
            com.bolokhata.app.core.CustomerNode("1", "Ramesh Sharma"),
            com.bolokhata.app.core.CustomerNode("2", "Ramesh Verma"),
        )
        val pending = com.bolokhata.app.core.PendingIntent.Customer(
            direction = "udhaar",
            amount = 100.0,
            items = emptyList(),
            candidates = listOf("Ramesh Sharma", "Ramesh Verma"),
        )
        val resolved = resolvePending(pending, "Ramesh Verma", customers, tr) as Command.Log
        assertEquals("Ramesh Verma", resolved.customerName)
        assertEquals(100.0, resolved.amount, 0.001)
    }

    @Test
    fun `hands-free ignores chatter without a command verb`() {
        val command = parseCommands("aaj mausam accha hai", emptyList(), tr, requireVerb = true).first()
        assertTrue(command is Command.Ignored)
    }

    // -------------------------------------------------------------- ledger

    @Test
    fun `payment settles the oldest bill first`() {
        var graph = LedgerGraph()
        graph = addCredit(graph, "Ramesh Sharma", 300.0, listOf("Atta")).graph
        graph = addCredit(graph, "Ramesh Sharma", 350.0, listOf("Tel")).graph

        val firstPayment = addPayment(graph, "Ramesh Sharma", 100.0)
        graph = firstPayment.graph
        var view = customerView(graph, firstPayment.customer)
        assertEquals(550.0, view.balance, 0.001)
        assertEquals(0, firstPayment.cleared.size)

        val secondPayment = addPayment(graph, "Ramesh Sharma", 250.0)
        graph = secondPayment.graph
        view = customerView(graph, secondPayment.customer)
        assertEquals(300.0, view.balance, 0.001)
        assertEquals(1, secondPayment.cleared.size)

        val oldest = view.credits.minByOrNull { it.at }!!
        assertEquals("paid", creditStatus(oldest))
    }

    @Test
    fun `advance is applied to a later bill`() {
        var graph = LedgerGraph()
        graph = addPayment(graph, "Meena didi", 500.0).graph
        val credit = addCredit(graph, "Meena didi", 300.0, listOf("Bread"))
        graph = credit.graph

        val view = customerView(graph, credit.customer)
        assertEquals(0.0, view.balance, 0.001)
        assertEquals(200.0, view.advance, 0.001)
        assertEquals(300.0, credit.appliedFromAdvance, 0.001)

        val creditNode = view.credits.first()
        assertEquals(300.0, (creditNode.amount - creditRemaining(creditNode)), 0.001)

        val payment = view.payments.first()
        assertEquals(200.0, paymentUnallocated(payment), 0.001)
    }

    @Test
    fun `symmetric allocations are written on both nodes`() {
        var graph = LedgerGraph()
        graph = addCredit(graph, "Anil bhai", 150.0, listOf("Sabun")).graph
        graph = addPayment(graph, "Anil bhai", 150.0).graph

        val credit = graph.nodes.first { it.kind == "credit" }
        val payment = graph.nodes.first { it.kind == "payment" }
        assertEquals(payment.id, credit.allocations.first().counterpartId)
        assertEquals(credit.id, payment.allocations.first().counterpartId)
        assertEquals(150.0, credit.allocations.first().amount, 0.001)
    }

    @Test
    fun `graph survives a json round trip`() {
        var graph = LedgerGraph()
        graph = addCredit(graph, "Irfan", 85.0, listOf("Cold drink")).graph
        graph = addPayment(graph, "Irfan", 40.0).graph

        val text = BoloJson.encodeToString(LedgerGraph.serializer(), graph)
        val restored = BoloJson.decodeFromString(LedgerGraph.serializer(), text)
        assertEquals(graph.customers.size, restored.customers.size)
        assertEquals(graph.nodes.size, restored.nodes.size)
        assertEquals(
            customerView(graph, graph.customers.first()).balance,
            customerView(restored, restored.customers.first()).balance,
            0.001,
        )
    }

    @Test
    fun `restock item name survives an empty item name`() {
        val command = parseCommands("2 packet mangwana", emptyList(), tr).first()
        assertNotNull(command)
    }
}
