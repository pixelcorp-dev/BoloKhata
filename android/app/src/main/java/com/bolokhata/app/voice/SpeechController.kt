package com.bolokhata.app.voice

import android.content.Context
import android.content.Intent
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.speech.RecognitionListener
import android.speech.RecognizerIntent
import android.speech.SpeechRecognizer
import android.speech.tts.TextToSpeech
import android.speech.tts.UtteranceProgressListener
import com.bolokhata.app.i18n.Lang
import java.util.Locale

/**
 * One-shot dictation through the platform recognizer and spoken confirmations
 * through the platform TTS engine. Both are on-device services chosen by the
 * user's phone; the app never uploads audio itself.
 */
class SpeechController(context: Context) {

    private val appContext = context.applicationContext
    private val main = Handler(Looper.getMainLooper())

    private var recognizer: SpeechRecognizer? = null
    private var listening = false

    private var tts: TextToSpeech? = null
    private var ttsReady = false
    private var pendingText: String? = null
    private var pendingLang: Lang? = null
    private var pendingDone: (() -> Unit)? = null

    var listeningNow: Boolean = false
        private set

    /** True while a reply is being spoken, so hands-free listening can wait. */
    var speakingNow: Boolean = false
        private set

    init {
        tts = TextToSpeech(appContext) { status ->
            ttsReady = status == TextToSpeech.SUCCESS
            if (ttsReady) {
                tts?.setOnUtteranceProgressListener(object : UtteranceProgressListener() {
                    override fun onStart(utteranceId: String?) = Unit
                    override fun onDone(utteranceId: String?) = finishSpeech()
                    // onError(String) is deprecated in the platform API but still needs an override.
                    @Suppress("OVERRIDE_DEPRECATION")
                    override fun onError(utteranceId: String?) = finishSpeech()
                    override fun onError(utteranceId: String?, errorCode: Int) = finishSpeech()
                })
                val queued = pendingText
                if (queued != null) {
                    doSpeak(queued, pendingLang ?: Lang.HINGLISH)
                }
            } else {
                // Without a working engine, leave tts null so later replies do not
                // stay queued (which would keep hands-free listening paused).
                ttsReady = false
                runCatching { tts?.shutdown() }
                tts = null
                finishSpeech()
            }
        }
    }

    fun isRecognitionAvailable(): Boolean = SpeechRecognizer.isRecognitionAvailable(appContext)

    fun listen(
        langTag: String,
        onPartial: (String) -> Unit,
        onResult: (String) -> Unit,
        onError: (String) -> Unit,
        onEnd: () -> Unit,
    ) {
        cancel()
        if (!isRecognitionAvailable()) {
            onError("unavailable")
            onEnd()
            return
        }
        val engine = recognizer ?: SpeechRecognizer.createSpeechRecognizer(appContext).also { recognizer = it }
        engine.setRecognitionListener(object : RecognitionListener {
            override fun onReadyForSpeech(params: Bundle?) = Unit
            override fun onBeginningOfSpeech() = Unit
            override fun onRmsChanged(rmsdB: Float) = Unit
            override fun onBufferReceived(buffer: ByteArray?) = Unit
            override fun onEndOfSpeech() = Unit

            override fun onError(error: Int) {
                listening = false
                listeningNow = false
                onError(mapError(error))
                onEnd()
            }

            override fun onResults(results: Bundle?) {
                listening = false
                listeningNow = false
                val text = results?.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION)
                    ?.firstOrNull().orEmpty()
                if (text.isBlank()) onError("no_match") else onResult(text)
                onEnd()
            }

            override fun onPartialResults(partialResults: Bundle?) {
                val text = partialResults?.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION)
                    ?.firstOrNull().orEmpty()
                if (text.isNotBlank()) onPartial(text)
            }

            override fun onEvent(eventType: Int, params: Bundle?) = Unit
        })

        val intent = Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).apply {
            putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
            putExtra(RecognizerIntent.EXTRA_LANGUAGE, langTag)
            putExtra(RecognizerIntent.EXTRA_LANGUAGE_PREFERENCE, langTag)
            putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true)
            putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 1)
            putExtra(RecognizerIntent.EXTRA_CALLING_PACKAGE, appContext.packageName)
            putExtra(RecognizerIntent.EXTRA_PROMPT, "")
        }
        runCatching {
            engine.startListening(intent)
            listening = true
            listeningNow = true
        }.onFailure {
            listening = false
            listeningNow = false
            onError("error")
            onEnd()
        }
    }

    /** Finishes the current utterance and delivers its transcript. */
    fun stop() {
        if (!listening) return
        runCatching { recognizer?.stopListening() }
    }

    fun cancel() {
        if (!listening) return
        listening = false
        listeningNow = false
        runCatching { recognizer?.cancel() }
    }

    fun speak(text: String, lang: Lang, onDone: () -> Unit = {}) {
        if (text.isBlank()) {
            onDone()
            return
        }
        pendingText = text
        pendingLang = lang
        pendingDone = onDone
        // Also true while the engine is still initialising, so hands-free
        // listening waits for the reply instead of cutting it off.
        speakingNow = true
        if (ttsReady) {
            doSpeak(text, lang)
        } else if (tts == null) {
            finishSpeech()
        }
    }

    private fun doSpeak(text: String, lang: Lang) {
        val engine = tts ?: return finishSpeech()
        speakingNow = true
        val locale = Locale.forLanguageTag(if (lang == Lang.EN) "en-IN" else "hi-IN")
        val available = engine.isLanguageAvailable(locale)
        if (available == TextToSpeech.LANG_MISSING_DATA || available == TextToSpeech.LANG_NOT_SUPPORTED) {
            engine.language = Locale.forLanguageTag("en-IN")
        } else {
            engine.language = locale
        }
        engine.setSpeechRate(1.02f)
        engine.setOnUtteranceProgressListener(object : UtteranceProgressListener() {
            override fun onStart(utteranceId: String?) = Unit
            override fun onDone(utteranceId: String?) = finishSpeech()
            // onError(String) is deprecated in the platform API but still needs an override.
            @Suppress("OVERRIDE_DEPRECATION")
            override fun onError(utteranceId: String?) = finishSpeech()
            override fun onError(utteranceId: String?, errorCode: Int) = finishSpeech()
        })
        val result = engine.speak(text, TextToSpeech.QUEUE_FLUSH, null, "bolokhata-${System.nanoTime()}")
        if (result == TextToSpeech.ERROR) finishSpeech()
    }

    private fun finishSpeech() {
        speakingNow = false
        val done = pendingDone ?: return
        pendingDone = null
        pendingText = null
        pendingLang = null
        main.post { done() }
    }

    fun stopSpeaking() {
        speakingNow = false
        pendingDone = null
        pendingText = null
        runCatching { tts?.stop() }
    }

    fun shutdown() {
        stopSpeaking()
        speakingNow = false
        listening = false
        listeningNow = false
        runCatching { recognizer?.cancel() }
        runCatching { recognizer?.destroy() }
        recognizer = null
        runCatching { tts?.shutdown() }
        tts = null
        ttsReady = false
    }

    private fun mapError(error: Int): String = when (error) {
        SpeechRecognizer.ERROR_NO_MATCH, SpeechRecognizer.ERROR_SPEECH_TIMEOUT -> "no_match"
        SpeechRecognizer.ERROR_NETWORK, SpeechRecognizer.ERROR_NETWORK_TIMEOUT,
        SpeechRecognizer.ERROR_SERVER, SpeechRecognizer.ERROR_SERVER_DISCONNECTED,
        -> "network"
        SpeechRecognizer.ERROR_RECOGNIZER_BUSY -> "busy"
        SpeechRecognizer.ERROR_INSUFFICIENT_PERMISSIONS -> "permission"
        SpeechRecognizer.ERROR_CLIENT -> "cancelled"
        else -> "error"
    }
}
