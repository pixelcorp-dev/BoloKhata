package com.bolokhata.app.data

import android.content.ActivityNotFoundException
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.widget.Toast

/** Small helpers around share/dial/browser intents with no permission requirements. */
object Intents {

    fun openUrl(context: Context, url: String, failure: String) {
        try {
            context.startActivity(
                Intent(Intent.ACTION_VIEW, Uri.parse(url)).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK),
            )
        } catch (_: ActivityNotFoundException) {
            Toast.makeText(context, failure, Toast.LENGTH_LONG).show()
        }
    }

    /** WhatsApp direct link when a number exists, otherwise the system chooser. */
    fun whatsapp(context: Context, link: String, text: String) {
        try {
            context.startActivity(
                Intent(Intent.ACTION_VIEW, Uri.parse(link)).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK),
            )
        } catch (_: ActivityNotFoundException) {
            shareText(context, text)
        }
    }

    fun dial(context: Context, phone: String) {
        val digits = phone.replace(Regex("[^\\d+]"), "")
        if (digits.isEmpty()) return
        try {
            context.startActivity(
                Intent(Intent.ACTION_DIAL, Uri.parse("tel:$digits"))
                    .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK),
            )
        } catch (_: ActivityNotFoundException) {
            Toast.makeText(context, "No dialer available", Toast.LENGTH_SHORT).show()
        }
    }

    fun shareText(context: Context, text: String, subject: String = "BoloKhata") {
        val intent = Intent(Intent.ACTION_SEND).apply {
            type = "text/plain"
            putExtra(Intent.EXTRA_TEXT, text)
            putExtra(Intent.EXTRA_SUBJECT, subject)
        }
        context.startActivity(
            Intent.createChooser(intent, subject).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK),
        )
    }
}
