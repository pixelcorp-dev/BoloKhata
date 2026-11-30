package com.bolokhata.app.core

import com.bolokhata.app.i18n.Tr
import java.net.URLEncoder
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

private val dayFormat = SimpleDateFormat("dd MMM", Locale.ENGLISH)
private val timeFormat = SimpleDateFormat("hh:mm a", Locale.ENGLISH)

fun formatDate(at: Long): String = dayFormat.format(Date(at))
fun formatTime(at: Long): String = timeFormat.format(Date(at))

fun reminderMessage(view: CustomerView, tr: Tr): String {
    val lines = mutableListOf(
        tr.s("reminder.greeting", "name" to view.customer.name),
        "",
        tr.s("reminder.title"),
        tr.s("reminder.due", "amount" to rupees(view.balance)),
    )

    val open = view.credits.filter { creditRemaining(it) > 0 }.take(6)
    if (open.isNotEmpty()) {
        lines.add("")
        lines.add(tr.s("reminder.bills"))
        for (credit in open) {
            val paid = round2(credit.amount - creditRemaining(credit))
            val items = if (credit.items.isNotEmpty()) " (${credit.items.joinToString(", ")})" else ""
            val paidText = if (paid > 0) {
                tr.s(
                    "reminder.partial",
                    "paid" to rupees(paid),
                    "left" to rupees(creditRemaining(credit)),
                )
            } else ""
            lines.add("+${rupees(credit.amount)} ${formatDate(credit.at)}$items$paidText")
        }
    }

    if (view.advance > 0) {
        lines.add("")
        lines.add(tr.s("reminder.advance", "amount" to rupees(view.advance)))
    }

    lines.add("")
    lines.add(tr.s("reminder.closing"))
    return lines.joinToString("\n")
}

fun whatsappLink(view: CustomerView, tr: Tr): String {
    val phone = view.customer.phone?.replace(Regex("\\D"), "") ?: ""
    // URLEncoder writes a space as "+"; wa.me expects %20 in the text query.
    val text = URLEncoder.encode(reminderMessage(view, tr), "UTF-8").replace("+", "%20")
    return if (phone.isNotEmpty()) "https://wa.me/$phone?text=$text" else "https://wa.me/?text=$text"
}

fun dialLink(phone: String): String = "tel:" + phone.replace(Regex("[^\\d+]"), "")
