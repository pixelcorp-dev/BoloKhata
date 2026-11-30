package com.bolokhata.app.data

import android.content.Context
import com.bolokhata.app.ai.AiProvider
import com.bolokhata.app.i18n.Lang
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow

enum class ThemeMode { SYSTEM, LIGHT, DARK }

data class SettingsState(
    val lang: Lang = Lang.HINGLISH,
    val theme: ThemeMode = ThemeMode.SYSTEM,
    val voiceReplies: Boolean = true,
    val consentAt: Long? = null,
    val onboarded: Boolean = false,
    val handsFree: Boolean = false,
    val aiEnabled: Boolean = false,
    val providerId: String = AiProvider.GEMINI.id,
    val model: String = AiProvider.GEMINI.defaultModel,
    val baseUrl: String = AiProvider.GEMINI.baseUrl,
    val hasKey: Boolean = false,
) {
    val provider: AiProvider get() = AiProvider.from(providerId)
}

/**
 * All non-ledger preferences. The API key itself lives in [SecretStore]; only a
 * boolean "has a key" flag is exposed here.
 */
class AppSettings(context: Context) {

    private val prefs = context.getSharedPreferences("bolokhata_settings", Context.MODE_PRIVATE)
    private val secrets = SecretStore(context)

    private val _state = MutableStateFlow(load())
    val state: StateFlow<SettingsState> = _state.asStateFlow()

    private fun load(): SettingsState {
        val lang = Lang.from(prefs.getString("lang", null))
        val theme = runCatching {
            ThemeMode.valueOf(prefs.getString("theme", ThemeMode.SYSTEM.name) ?: ThemeMode.SYSTEM.name)
        }.getOrDefault(ThemeMode.SYSTEM)
        val provider = AiProvider.from(prefs.getString("ai_provider", null))
        val model = prefs.getString("ai_model", null)?.takeIf { it.isNotBlank() } ?: provider.defaultModel
        val baseUrl = prefs.getString("ai_base", null)?.takeIf { it.isNotBlank() } ?: provider.baseUrl
        return SettingsState(
            lang = lang,
            theme = theme,
            voiceReplies = prefs.getBoolean("voice_replies", true),
            consentAt = prefs.getLong("consent_at", 0L).takeIf { it > 0L },
            onboarded = prefs.getBoolean("onboarded", false),
            handsFree = prefs.getBoolean("hands_free", false),
            aiEnabled = prefs.getBoolean("ai_enabled", false),
            providerId = provider.id,
            model = model,
            baseUrl = baseUrl,
            hasKey = secrets.has(keyName(provider.id)),
        )
    }

    private fun commit(transform: (SettingsState) -> SettingsState) {
        val next = transform(_state.value)
        _state.value = next
        prefs.edit()
            .putString("lang", next.lang.id)
            .putString("theme", next.theme.name)
            .putBoolean("voice_replies", next.voiceReplies)
            .putLong("consent_at", next.consentAt ?: 0L)
            .putBoolean("onboarded", next.onboarded)
            .putBoolean("hands_free", next.handsFree)
            .putBoolean("ai_enabled", next.aiEnabled)
            .putString("ai_provider", next.providerId)
            .putString("ai_model", next.model)
            .putString("ai_base", next.baseUrl)
            .apply()
    }

    private fun keyName(providerId: String) = "api_key_$providerId"

    fun setLang(lang: Lang) = commit { it.copy(lang = lang) }
    fun setTheme(theme: ThemeMode) = commit { it.copy(theme = theme) }
    fun setVoiceReplies(on: Boolean) = commit { it.copy(voiceReplies = on) }
    fun setHandsFree(on: Boolean) = commit { it.copy(handsFree = on) }
    fun acceptConsent() = commit {
        it.copy(consentAt = it.consentAt ?: System.currentTimeMillis(), onboarded = true)
    }

    fun setOnboarded(on: Boolean) = commit { it.copy(onboarded = on) }
    fun setAiEnabled(on: Boolean) = commit { it.copy(aiEnabled = on) }

    fun setProvider(provider: AiProvider) = commit {
        it.copy(
            providerId = provider.id,
            model = provider.defaultModel,
            baseUrl = provider.baseUrl,
            // "Key saved" must describe the newly selected provider, not the old one.
            hasKey = secrets.has(keyName(provider.id)),
        )
    }

    fun setModel(model: String) = commit {
        it.copy(model = model.trim().ifBlank { it.provider.defaultModel })
    }

    fun setBaseUrl(url: String) = commit {
        it.copy(baseUrl = url.trim().ifBlank { it.provider.baseUrl })
    }

    fun setKey(value: String) {
        val provider = _state.value.provider
        secrets.put(keyName(provider.id), value)
        commit { it.copy(hasKey = secrets.has(keyName(provider.id))) }
    }

    fun currentKey(): String = secrets.get(keyName(_state.value.providerId)).orEmpty()

    fun removeKey() {
        secrets.remove(keyName(_state.value.providerId))
        commit { it.copy(hasKey = false) }
    }

    fun keyFor(providerId: String): String = secrets.get(keyName(providerId)).orEmpty()

    /** True when there is a key for any provider, so the AI button can be shown. */
    fun anyKeyAvailable(): Boolean = AiProvider.entries.any { secrets.has(keyName(it.id)) }
}
