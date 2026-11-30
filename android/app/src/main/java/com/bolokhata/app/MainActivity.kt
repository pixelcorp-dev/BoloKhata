package com.bolokhata.app

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.runtime.getValue
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.bolokhata.app.data.AppSettings
import com.bolokhata.app.data.LedgerStore
import com.bolokhata.app.ui.BoloApp
import com.bolokhata.app.ui.BoloTheme
import com.bolokhata.app.voice.SpeechController

class MainActivity : ComponentActivity() {

    private lateinit var store: LedgerStore
    private lateinit var settings: AppSettings
    private lateinit var speech: SpeechController

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        store = LedgerStore(applicationContext)
        settings = AppSettings(applicationContext)
        speech = SpeechController(applicationContext)

        setContent {
            val state by settings.state.collectAsStateWithLifecycle()
            BoloTheme(state.theme) {
                BoloApp(store, settings, speech)
            }
        }
    }

    override fun onDestroy() {
        speech.shutdown()
        store.shutdown()
        super.onDestroy()
    }
}
