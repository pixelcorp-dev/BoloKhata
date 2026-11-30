package com.bolokhata.app.ui

import androidx.activity.compose.BackHandler
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.bolokhata.app.data.AppSettings
import com.bolokhata.app.data.LedgerStore
import com.bolokhata.app.i18n.Lang
import com.bolokhata.app.i18n.Tr
import com.bolokhata.app.voice.SpeechController

@Composable
fun BoloApp(store: LedgerStore, settings: AppSettings, speech: SpeechController) {
    val state by settings.state.collectAsStateWithLifecycle()
    val tr = remember(state.lang) { Tr(state.lang) }
    val controller = remember { BoloController(store, settings) }

    LaunchedEffect(state.lang, state.voiceReplies) {
        controller.speak = if (state.voiceReplies) {
            { text -> speech.speak(text, state.lang) }
        } else {
            null
        }
    }

    var route by remember { mutableStateOf<Route>(Route.Main) }
    var legal by remember { mutableStateOf<LegalTab?>(null) }

    // "Start over" can be tapped inside Settings; after re-onboarding, land on the ledger.
    LaunchedEffect(state.onboarded) {
        if (!state.onboarded) route = Route.Main
    }

    Surface(modifier = Modifier.fillMaxSize(), color = MaterialTheme.colorScheme.background) {
        if (!state.onboarded || state.consentAt == null) {
            OnboardingFlow(
                settings = settings,
                tr = tr,
                onLegal = { legal = it },
            )
        } else {
            when (route) {
                Route.Main -> MainScreen(
                    store = store,
                    settings = settings,
                    speech = speech,
                    controller = controller,
                    tr = tr,
                    lang = state.lang,
                    onSettings = { route = Route.Settings },
                    onLegal = { legal = it },
                )

                Route.Settings -> {
                    BackHandler { route = Route.Main }
                    SettingsScreen(
                        store = store,
                        settings = settings,
                        tr = tr,
                        onBack = { route = Route.Main },
                        onLegal = { legal = it },
                    )
                }
            }
        }

        legal?.let { tab ->
            LegalOverlay(tab = tab, tr = tr, lang = state.lang, onClose = { legal = null })
        }
    }
}

private sealed interface Route {
    data object Main : Route
    data object Settings : Route
}

@Composable
private fun OnboardingFlow(
    settings: AppSettings,
    tr: Tr,
    onLegal: (LegalTab) -> Unit,
) {
    var showIntro by remember { mutableStateOf(false) }

    BackHandler(enabled = showIntro) { showIntro = false }

    if (showIntro) {
        IntroScreen(
            tr = tr,
            onBack = { showIntro = false },
            // Consent is only accepted from the Welcome screen's explicit checkbox.
            onStart = { showIntro = false },
            onLegal = onLegal,
        )
    } else {
        WelcomeScreen(
            settings = settings,
            tr = tr,
            onStart = { settings.acceptConsent() },
            onIntro = { showIntro = true },
            onLegal = onLegal,
        )
    }
}
