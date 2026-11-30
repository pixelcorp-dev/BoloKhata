package com.bolokhata.app.ui

import android.os.Handler
import android.os.Looper
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import com.bolokhata.app.voice.SpeechController

/**
 * Dictation state machine on top of [SpeechController]. Hands-free mode restarts
 * the recognizer after each utterance, with a pause so the reply is not recorded.
 */
class VoiceSession(
    private val speech: SpeechController,
    private val onText: (String, Boolean) -> Unit,
    private val message: (String) -> String,
) {
    var listening by mutableStateOf(false)
        private set
    var interim by mutableStateOf("")
        private set
    var error by mutableStateOf<String?>(null)
        private set
    var handsFree by mutableStateOf(false)
        private set

    private val handler = Handler(Looper.getMainLooper())
    private var active = false
    private var langTag = "hi-IN"
    private val restart = object : Runnable {
        override fun run() {
            if (!active || !handsFree) return
            // Let the spoken confirmation finish before the mic reopens.
            if (speech.speakingNow) {
                handler.postDelayed(this, 600)
            } else {
                begin()
            }
        }
    }

    /** Updates the visible switch without starting or stopping the recognizer. */
    fun syncHandsFree(on: Boolean) {
        handsFree = on
    }

    fun showError(text: String?) {
        error = text
    }

    fun start(tag: String, free: Boolean) {
        langTag = tag
        handsFree = free
        active = true
        error = null
        begin()
    }

    private fun begin() {
        handler.removeCallbacks(restart)
        speech.stopSpeaking()
        listening = true
        interim = ""
        speech.listen(
            langTag = langTag,
            onPartial = { if (active) interim = it },
            onResult = { text ->
                interim = ""
                if (active) onText(text, handsFree)
            },
            onError = { code ->
                // During a normal hands-free silence the engine reports no_match;
                // that is not an error the shopkeeper should see.
                val quiet = handsFree && code == "no_match"
                if (active && code != "cancelled" && !quiet) error = message(code)
            },
            onEnd = {
                listening = false
                if (active && handsFree) {
                    handler.removeCallbacks(restart)
                    handler.postDelayed(restart, 1800)
                }
            },
        )
    }

    fun toggleHandsFree(on: Boolean) {
        handsFree = on
        if (on) {
            active = true
            begin()
        } else if (active) {
            active = false
            handler.removeCallbacks(restart)
            speech.cancel()
            listening = false
        }
    }

    fun stop() {
        active = false
        handsFree = false
        handler.removeCallbacks(restart)
        speech.cancel()
        listening = false
        interim = ""
    }

    fun suspendListening() {
        active = false
        handler.removeCallbacks(restart)
        speech.cancel()
        listening = false
        interim = ""
    }
}

fun errorMessage(code: String, tr: com.bolokhata.app.i18n.Tr): String = when (code) {
    "permission" -> tr.s("mic.permission")
    "unavailable" -> tr.s("mic.unavailable")
    "no_match" -> tr.s("mic.noMatch")
    "network" -> tr.s("mic.network")
    "busy" -> tr.s("mic.busy")
    else -> tr.s("mic.error")
}
