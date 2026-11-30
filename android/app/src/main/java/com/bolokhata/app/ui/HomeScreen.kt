package com.bolokhata.app.ui

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawing
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.windowInsetsPadding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Add
import androidx.compose.material.icons.rounded.Delete
import androidx.compose.material.icons.rounded.Phone
import androidx.compose.material.icons.rounded.Settings
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.Checkbox
import androidx.compose.material3.ExtendedFloatingActionButton
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.NavigationBarItemDefaults
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.bolokhata.app.R
import com.bolokhata.app.core.CustomerView
import com.bolokhata.app.core.LedgerGraph
import com.bolokhata.app.core.LedgerNode
import com.bolokhata.app.core.allEvents
import com.bolokhata.app.core.creditPaid
import com.bolokhata.app.core.creditRemaining
import com.bolokhata.app.core.creditStatus
import com.bolokhata.app.core.customerViews
import com.bolokhata.app.core.formatDate
import com.bolokhata.app.core.formatQty
import com.bolokhata.app.core.formatTime
import com.bolokhata.app.core.paymentUnallocated
import com.bolokhata.app.core.pendingTotal
import com.bolokhata.app.core.reminderMessage
import com.bolokhata.app.core.rupees
import com.bolokhata.app.core.todayTotals
import com.bolokhata.app.core.whatsappLink
import com.bolokhata.app.data.AppSettings
import com.bolokhata.app.data.Intents
import com.bolokhata.app.data.LedgerStore
import com.bolokhata.app.i18n.Lang
import com.bolokhata.app.i18n.Tr
import com.bolokhata.app.voice.SpeechController

enum class MainTab { LEDGER, HISTORY, RESTOCK }

@Composable
fun MainScreen(
    store: LedgerStore,
    settings: AppSettings,
    speech: SpeechController,
    controller: BoloController,
    tr: Tr,
    lang: Lang,
    onSettings: () -> Unit,
    onLegal: (LegalTab) -> Unit,
) {
    val snapshot by store.snapshot.collectAsStateWithLifecycle()
    val graph = snapshot.graph
    val views = remember(graph) { customerViews(graph) }
    val due = remember(graph) { pendingTotal(graph) }
    val totals = remember(graph) { todayTotals(graph) }
    var tab by remember { mutableStateOf(MainTab.LEDGER) }
    var sheetOpen by remember { mutableStateOf(false) }

    Box(
        Modifier
            .fillMaxSize()
            .windowInsetsPadding(WindowInsets.safeDrawing),
    ) {
        Scaffold(
            containerColor = MaterialTheme.colorScheme.background,
            contentWindowInsets = WindowInsets(0, 0, 0, 0),
            topBar = {
                Column {
                    ScreenHeader(
                        title = "BoloKhata",
                        subtitle = tr.s("app.tagline"),
                        trailing = {
                            IconButton(onClick = onSettings) {
                                Icon(Icons.Rounded.Settings, contentDescription = tr.s("action.settings"))
                            }
                        },
                    )
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(horizontal = 16.dp, vertical = 4.dp),
                        horizontalArrangement = Arrangement.spacedBy(10.dp),
                    ) {
                        StatTile(
                            label = tr.s("stat.due"),
                            value = rupees(due),
                            note = tr.s("stat.customers", "n" to views.count { it.balance > 0 }),
                            accent = BrandAmber,
                            modifier = Modifier.weight(1f),
                        )
                        StatTile(
                            label = tr.s("stat.collected"),
                            value = rupees(totals.jama),
                            note = tr.s("stat.entries", "n" to totals.count),
                            accent = BrandGreen,
                            modifier = Modifier.weight(1f),
                        )
                    }
                }
            },
            bottomBar = {
                NavigationBar(containerColor = MaterialTheme.colorScheme.surface) {
                    NavigationBarItem(
                        selected = tab == MainTab.LEDGER,
                        onClick = { tab = MainTab.LEDGER },
                        icon = { Icon(painterResource(R.drawable.ic_receipt), contentDescription = null) },
                        label = { Text(tr.s("nav.ledger"), style = MaterialTheme.typography.labelMedium) },
                        colors = NavigationBarItemDefaults.colors(
                            selectedIconColor = MaterialTheme.colorScheme.onPrimary,
                            indicatorColor = MaterialTheme.colorScheme.primary,
                        ),
                    )
                    NavigationBarItem(
                        selected = tab == MainTab.HISTORY,
                        onClick = { tab = MainTab.HISTORY },
                        icon = { Icon(painterResource(R.drawable.ic_history), contentDescription = null) },
                        label = { Text(tr.s("nav.history"), style = MaterialTheme.typography.labelMedium) },
                        colors = NavigationBarItemDefaults.colors(
                            selectedIconColor = MaterialTheme.colorScheme.onPrimary,
                            indicatorColor = MaterialTheme.colorScheme.primary,
                        ),
                    )
                    NavigationBarItem(
                        selected = tab == MainTab.RESTOCK,
                        onClick = { tab = MainTab.RESTOCK },
                        icon = { Icon(painterResource(R.drawable.ic_inventory), contentDescription = null) },
                        label = {
                            val pending = graph.restock.count { !it.done }
                            Text(
                                if (pending > 0) "${tr.s("nav.restock")} $pending" else tr.s("nav.restock"),
                                style = MaterialTheme.typography.labelMedium,
                            )
                        },
                        colors = NavigationBarItemDefaults.colors(
                            selectedIconColor = MaterialTheme.colorScheme.onPrimary,
                            indicatorColor = MaterialTheme.colorScheme.primary,
                        ),
                    )
                }
            },
            floatingActionButton = {
                ExtendedFloatingActionButton(
                    onClick = {
                        controller.clearReplies()
                        sheetOpen = true
                    },
                    containerColor = MaterialTheme.colorScheme.primary,
                    contentColor = MaterialTheme.colorScheme.onPrimary,
                    icon = { Icon(painterResource(R.drawable.ic_mic), contentDescription = null) },
                    text = { Text(tr.s("action.speak"), fontWeight = FontWeight.SemiBold) },
                )
            },
        ) { padding ->
            Column(
                Modifier
                    .padding(padding)
                    .fillMaxSize()
                    .imePadding(),
            ) {
                when (tab) {
                    MainTab.LEDGER -> LedgerTab(
                        graph = graph,
                        views = views,
                        tr = tr,
                        store = store,
                    )
                    MainTab.HISTORY -> HistoryTab(graph = graph, tr = tr)
                    MainTab.RESTOCK -> RestockTab(graph = graph, tr = tr, store = store)
                }
            }
        }

        if (sheetOpen) {
            VoiceSheet(
                controller = controller,
                speech = speech,
                store = store,
                settings = settings,
                tr = tr,
                lang = lang,
                onDismiss = { sheetOpen = false },
                onOpenTab = {
                    tab = it
                    sheetOpen = false
                },
            )
        }
    }
}

// ------------------------------------------------------------------- ledger

@Composable
private fun LedgerTab(
    graph: LedgerGraph,
    views: List<CustomerView>,
    tr: Tr,
    store: LedgerStore,
) {
    var search by remember { mutableStateOf("") }
    var newCustomer by remember { mutableStateOf(false) }
    val filtered = remember(views, search) {
        if (search.isBlank()) views
        else views.filter {
            it.customer.name.contains(search, ignoreCase = true) ||
                it.customer.phone?.contains(search) == true
        }
    }
    val pending = filtered.filter { it.balance > 0 }
    val cleared = filtered.filter { it.balance == 0.0 }
    val ordered = pending + cleared

    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = androidx.compose.foundation.layout.PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(10.dp),
    ) {
        item {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Column(Modifier.weight(1f)) {
                    Text(tr.s("khaata.title"), style = MaterialTheme.typography.titleLarge)
                    Text(
                        tr.s(
                            "khaata.note",
                            "due" to pending.size,
                            "clear" to cleared.size,
                        ),
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                    )
                }
                TextButton(onClick = { newCustomer = true }) {
                    Icon(Icons.Rounded.Add, contentDescription = null, modifier = Modifier.size(18.dp))
                    Spacer(Modifier.width(4.dp))
                    Text(tr.s("khaata.new"))
                }
            }
        }

        if (views.size > 3) {
            item {
                OutlinedTextField(
                    value = search,
                    onValueChange = { search = it },
                    modifier = Modifier.fillMaxWidth(),
                    placeholder = { Text(tr.s("action.search"), style = MaterialTheme.typography.bodySmall) },
                    singleLine = true,
                    shape = RoundedCornerShape(14.dp),
                )
            }
        }

        if (ordered.isEmpty()) {
            item {
                EmptyState(
                    title = if (views.isEmpty()) tr.s("khaata.empty") else tr.s("khaata.noMatch"),
                    note = tr.s("app.offline"),
                )
            }
        }

        items(ordered, key = { it.customer.id }) { view ->
            CustomerCard(view = view, tr = tr, store = store)
        }

        item {
            Text(
                tr.s("app.offline"),
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
                textAlign = TextAlign.Center,
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(vertical = 12.dp),
            )
        }
        item {
            Text(
                tr.s("app.disclaimer"),
                style = MaterialTheme.typography.labelSmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
                textAlign = TextAlign.Center,
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(bottom = 72.dp),
            )
        }
    }

    if (newCustomer) {
        NewCustomerDialog(
            tr = tr,
            onDismiss = { newCustomer = false },
            onAdd = { name, phone ->
                store.addCustomer(name, phone)
                newCustomer = false
            },
        )
    }
}

@Composable
private fun NewCustomerDialog(tr: Tr, onDismiss: () -> Unit, onAdd: (String, String?) -> Unit) {
    var name by remember { mutableStateOf("") }
    var phone by remember { mutableStateOf("") }
    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text(tr.s("khaata.new")) },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                OutlinedTextField(
                    value = name,
                    onValueChange = { name = it },
                    label = { Text(tr.s("intro.field.customer")) },
                    singleLine = true,
                )
                OutlinedTextField(
                    value = phone,
                    onValueChange = { phone = it },
                    label = { Text(tr.s("khaata.phone")) },
                    singleLine = true,
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Phone),
                )
            }
        },
        confirmButton = {
            TextButton(onClick = { onAdd(name.trim(), phone.ifBlank { null }) }, enabled = name.isNotBlank()) {
                Text(tr.s("action.save"))
            }
        },
        dismissButton = {
            TextButton(onClick = onDismiss) { Text(tr.s("action.cancel")) }
        },
    )
}

@Composable
private fun CustomerCard(
    view: CustomerView,
    tr: Tr,
    store: LedgerStore,
) {
    val context = LocalContext.current
    var expanded by remember { mutableStateOf(false) }
    var confirmDelete by remember { mutableStateOf(false) }
    var phoneDraft by remember(view.customer.id, view.customer.phone) {
        mutableStateOf(view.customer.phone.orEmpty())
    }

    Card(
        shape = RoundedCornerShape(18.dp),
        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
        elevation = CardDefaults.cardElevation(defaultElevation = 0.dp),
    ) {
        Column {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .clickable { expanded = !expanded }
                    .padding(14.dp),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Box(
                    Modifier
                        .size(40.dp)
                        .clip(CircleShape)
                        .background(MaterialTheme.colorScheme.primary.copy(alpha = 0.14f)),
                    contentAlignment = Alignment.Center,
                ) {
                    Text(
                        view.customer.name.take(1).uppercase(),
                        style = MaterialTheme.typography.titleMedium,
                        color = MaterialTheme.colorScheme.primary,
                        fontWeight = FontWeight.Bold,
                    )
                }
                Spacer(Modifier.width(12.dp))
                Column(Modifier.weight(1f)) {
                    Text(
                        view.customer.name,
                        style = MaterialTheme.typography.titleMedium,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis,
                    )
                    val last = view.events.firstOrNull()
                    Text(
                        if (last != null) {
                            tr.s(
                                "khaata.lastEntry",
                                "kind" to if (last.kind == "credit") tr.s("khaata.udhaar") else tr.s("khaata.jama"),
                                "amount" to rupees(last.amount),
                                "date" to formatDate(last.at),
                            )
                        } else {
                            view.customer.phone ?: tr.s("khaata.clearBadge")
                        },
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis,
                    )
                }
                Spacer(Modifier.width(8.dp))
                Column(horizontalAlignment = Alignment.End) {
                    Text(
                        if (view.balance > 0) rupees(view.balance) else if (view.advance > 0) "+${rupees(view.advance)}" else tr.s("khaata.clearBadge"),
                        style = MaterialTheme.typography.titleMedium,
                        fontWeight = FontWeight.Bold,
                        color = when {
                            view.balance > 0 -> MaterialTheme.colorScheme.tertiary
                            view.advance > 0 -> BrandGreen
                            else -> MaterialTheme.colorScheme.onSurfaceVariant
                        },
                    )
                    Text(
                        when {
                            view.balance > 0 -> tr.s("status.baaki")
                            view.advance > 0 -> tr.s("khaata.advance")
                            else -> tr.s("khaata.clearBadge")
                        },
                        style = MaterialTheme.typography.labelSmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                    )
                }
            }

            AnimatedVisibility(visible = expanded) {
                Column(Modifier.padding(start = 14.dp, end = 14.dp, bottom = 14.dp)) {
                    Row(horizontalArrangement = Arrangement.spacedBy(14.dp)) {
                        Text(
                            tr.s("khaata.udhaar") + " " + rupees(view.udhaarTotal),
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                            modifier = Modifier.weight(1f),
                        )
                        Text(
                            tr.s("khaata.jama") + " " + rupees(view.jamaTotal),
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                            modifier = Modifier.weight(1f),
                        )
                        if (view.advance > 0) {
                            Text(
                                tr.s("khaata.advance") + " " + rupees(view.advance),
                                style = MaterialTheme.typography.bodySmall,
                                color = BrandGreen,
                                modifier = Modifier.weight(1f),
                            )
                        }
                    }

                    if (view.credits.isNotEmpty()) {
                        Spacer(Modifier.height(10.dp))
                        Text(
                            tr.s("khaata.bills", "n" to view.credits.size),
                            style = MaterialTheme.typography.labelMedium,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                        )
                        view.credits.forEach { credit -> BillRow(credit, tr) }
                    }

                    if (view.payments.isNotEmpty()) {
                        Spacer(Modifier.height(10.dp))
                        Text(
                            tr.s("khaata.payments", "n" to view.payments.size),
                            style = MaterialTheme.typography.labelMedium,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                        )
                        view.payments.forEach { payment -> PaymentRow(payment, tr) }
                    }

                    Spacer(Modifier.height(12.dp))
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        OutlinedTextField(
                            value = phoneDraft,
                            onValueChange = { phoneDraft = it },
                            modifier = Modifier.weight(1f),
                            label = { Text(tr.s("khaata.phone"), style = MaterialTheme.typography.labelSmall) },
                            singleLine = true,
                            keyboardOptions = KeyboardOptions(
                                keyboardType = KeyboardType.Phone,
                                imeAction = ImeAction.Done,
                            ),
                            keyboardActions = KeyboardActions(
                                onDone = { store.setPhone(view.customer.id, phoneDraft) },
                            ),
                            shape = RoundedCornerShape(12.dp),
                        )
                        Spacer(Modifier.width(8.dp))
                        TextButton(onClick = { store.setPhone(view.customer.id, phoneDraft) }) {
                            Text(tr.s("action.save"))
                        }
                    }

                    Spacer(Modifier.height(10.dp))
                    if (view.balance > 0) {
                        Button(
                            onClick = {
                                Intents.whatsapp(
                                    context,
                                    whatsappLink(view, tr),
                                    reminderMessage(view, tr),
                                )
                            },
                            modifier = Modifier.fillMaxWidth(),
                            shape = RoundedCornerShape(12.dp),
                            colors = ButtonDefaults.buttonColors(containerColor = Color(0xFF1FA855)),
                        ) {
                            Icon(
                                painter = painterResource(R.drawable.ic_whatsapp),
                                contentDescription = null,
                                modifier = Modifier.size(18.dp),
                            )
                            Spacer(Modifier.width(8.dp))
                            Text(tr.s("khaata.whatsapp"))
                        }
                        Spacer(Modifier.height(6.dp))
                        OutlinedButton(
                            onClick = {
                                Intents.shareText(context, reminderMessage(view, tr), tr.s("khaata.share"))
                            },
                            modifier = Modifier.fillMaxWidth(),
                            shape = RoundedCornerShape(12.dp),
                        ) {
                            Text(tr.s("khaata.share"))
                        }
                    }

                    Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                        if (!view.customer.phone.isNullOrBlank()) {
                            OutlinedButton(
                                onClick = { Intents.dial(context, view.customer.phone.orEmpty()) },
                                shape = RoundedCornerShape(12.dp),
                            ) {
                                Icon(Icons.Rounded.Phone, contentDescription = null, modifier = Modifier.size(16.dp))
                                Spacer(Modifier.width(6.dp))
                                Text(tr.s("action.call"))
                            }
                        }
                        TextButton(onClick = { confirmDelete = true }) {
                            Icon(
                                Icons.Rounded.Delete,
                                contentDescription = null,
                                tint = MaterialTheme.colorScheme.error,
                                modifier = Modifier.size(16.dp),
                            )
                            Spacer(Modifier.width(6.dp))
                            Text(tr.s("khaata.delete"), color = MaterialTheme.colorScheme.error)
                        }
                    }
                }
            }
        }
    }

    if (confirmDelete) {
        AlertDialog(
            onDismissRequest = { confirmDelete = false },
            title = { Text(tr.s("dialog.deleteTitle")) },
            text = { Text(tr.s("khaata.deleteConfirm", "name" to view.customer.name)) },
            confirmButton = {
                TextButton(onClick = {
                    store.deleteCustomer(view.customer.id)
                    confirmDelete = false
                }) {
                    Text(tr.s("action.delete"), color = MaterialTheme.colorScheme.error)
                }
            },
            dismissButton = {
                TextButton(onClick = { confirmDelete = false }) { Text(tr.s("action.cancel")) }
            },
        )
    }
}

@Composable
private fun BillRow(credit: LedgerNode, tr: Tr) {
    val status = creditStatus(credit)
    val paid = creditPaid(credit)
    val remaining = creditRemaining(credit)
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .padding(vertical = 5.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Column(Modifier.weight(1f)) {
            Text(rupees(credit.amount), style = MaterialTheme.typography.bodyMedium, fontWeight = FontWeight.SemiBold)
            Text(
                (if (credit.items.isNotEmpty()) credit.items.joinToString(", ") else tr.s("khaata.udhaar")) +
                    " · " + formatDate(credit.at) + " " + formatTime(credit.at) +
                    if (status == "partial") " · " + tr.s("status.remaining", "amount" to rupees(remaining)) else "",
                style = MaterialTheme.typography.labelSmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
            )
        }
        val (container, content) = when (status) {
            "paid" -> BrandGreen.copy(alpha = 0.16f) to BrandGreen
            "partial" -> BrandAmber.copy(alpha = 0.16f) to BrandAmber
            else -> MaterialTheme.colorScheme.errorContainer to MaterialTheme.colorScheme.onErrorContainer
        }
        Pill(
            text = when (status) {
                "paid" -> tr.s("status.paid")
                "partial" -> tr.s("status.partial", "amount" to rupees(paid))
                else -> tr.s("status.baaki")
            },
            container = container,
            contentColor = content,
        )
    }
}

@Composable
private fun PaymentRow(payment: LedgerNode, tr: Tr) {
    val advance = paymentUnallocated(payment)
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .padding(vertical = 5.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Column(Modifier.weight(1f)) {
            Text(rupees(payment.amount), style = MaterialTheme.typography.bodyMedium, fontWeight = FontWeight.SemiBold)
            Text(
                (if (payment.allocations.isNotEmpty()) tr.s("payment.settled", "n" to payment.allocations.size) else tr.s("payment.advance")) +
                    " · " + formatDate(payment.at) + " " + formatTime(payment.at) +
                    if (advance > 0 && payment.allocations.isNotEmpty()) " · " + tr.s("payment.advanceExtra", "amount" to rupees(advance)) else "",
                style = MaterialTheme.typography.labelSmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
            )
        }
        Pill(tr.s("khaata.jama"), BrandGreen.copy(alpha = 0.16f), BrandGreen)
    }
}

// ------------------------------------------------------------------ history

@Composable
private fun HistoryTab(graph: LedgerGraph, tr: Tr) {
    val events = remember(graph) { allEvents(graph) }
    val names = remember(graph) { graph.customers.associate { it.id to it.name } }

    if (events.isEmpty()) {
        EmptyState(tr.s("entries.empty"), tr.s("app.offline"))
        return
    }

    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = androidx.compose.foundation.layout.PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(8.dp),
    ) {
        item {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Text(tr.s("entries.title"), style = MaterialTheme.typography.titleLarge, modifier = Modifier.weight(1f))
                Text(
                    tr.s("entries.note", "n" to events.size),
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                )
            }
        }
        items(events, key = { it.id }) { event ->
            SectionCard {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Column(Modifier.weight(1f)) {
                        Text(
                            names[event.customerId] ?: tr.s("entries.customer"),
                            style = MaterialTheme.typography.titleSmall,
                        )
                        Text(
                            formatDate(event.at) + " · " + formatTime(event.at) +
                                if (event.items.isNotEmpty()) " · " + event.items.joinToString(", ") else "",
                            style = MaterialTheme.typography.labelSmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                        )
                    }
                    Column(horizontalAlignment = Alignment.End) {
                        Text(
                            (if (event.kind == "credit") "+" else "−") + rupees(event.amount),
                            style = MaterialTheme.typography.titleMedium,
                            fontWeight = FontWeight.Bold,
                            color = if (event.kind == "credit") MaterialTheme.colorScheme.tertiary else BrandGreen,
                        )
                        Text(
                            if (event.kind == "credit") tr.s("khaata.udhaar") else tr.s("khaata.jama"),
                            style = MaterialTheme.typography.labelSmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                        )
                    }
                }
            }
        }
        item { Spacer(Modifier.height(72.dp)) }
    }
}

// ------------------------------------------------------------------ restock

@Composable
private fun RestockTab(graph: LedgerGraph, tr: Tr, store: LedgerStore) {
    val pending = graph.restock.count { !it.done }
    var deleteId by remember { mutableStateOf<String?>(null) }
    if (graph.restock.isEmpty()) {
        Column {
            ScreenHeader(title = tr.s("restock.title"), subtitle = tr.s("restock.note", "n" to 0))
            EmptyState(tr.s("restock.empty"), tr.s("intro.f5d"))
        }
        return
    }

    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = androidx.compose.foundation.layout.PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(8.dp),
    ) {
        item {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Text(tr.s("restock.title"), style = MaterialTheme.typography.titleLarge, modifier = Modifier.weight(1f))
                Text(
                    tr.s("restock.note", "n" to pending),
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                )
            }
        }
        items(graph.restock, key = { it.id }) { item ->
            Card(
                shape = RoundedCornerShape(16.dp),
                colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
                elevation = CardDefaults.cardElevation(defaultElevation = 0.dp),
            ) {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(horizontal = 10.dp, vertical = 8.dp),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Checkbox(checked = item.done, onCheckedChange = { store.toggleRestock(item.id) })
                    Column(Modifier.weight(1f)) {
                        Text(
                            item.name,
                            style = MaterialTheme.typography.bodyLarge,
                            fontWeight = FontWeight.Medium,
                        )
                        Text(
                            formatQty(item.qty) + " " + item.unit + " · " + formatDate(item.at),
                            style = MaterialTheme.typography.labelSmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                        )
                    }
                    Pill(
                        if (item.done) tr.s("restock.done") else tr.s("restock.pending"),
                        if (item.done) BrandGreen.copy(alpha = 0.16f) else BrandAmber.copy(alpha = 0.16f),
                        if (item.done) BrandGreen else BrandAmber,
                    )
                    IconButton(onClick = { deleteId = item.id }) {
                        Icon(
                            Icons.Rounded.Delete,
                            contentDescription = tr.s("restock.delete"),
                            tint = MaterialTheme.colorScheme.onSurfaceVariant,
                            modifier = Modifier.size(18.dp),
                        )
                    }
                }
            }
        }
        item { Spacer(Modifier.height(72.dp)) }
    }

    // Removing a restock item cannot be undone, so confirm the tap first.
    val target = graph.restock.firstOrNull { it.id == deleteId }
    if (target != null) {
        AlertDialog(
            onDismissRequest = { deleteId = null },
            title = { Text(tr.s("restock.delete")) },
            text = { Text(tr.s("restock.deleteConfirm", "name" to target.name)) },
            confirmButton = {
                TextButton(onClick = {
                    store.deleteRestock(target.id)
                    deleteId = null
                }) {
                    Text(tr.s("action.delete"), color = MaterialTheme.colorScheme.error)
                }
            },
            dismissButton = {
                TextButton(onClick = { deleteId = null }) { Text(tr.s("action.cancel")) }
            },
        )
    }
}
