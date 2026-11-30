package com.bolokhata.app.ai

enum class AiProvider(
    val id: String,
    val label: String,
    val defaultModel: String,
    val baseUrl: String,
    val keyUrl: String,
    val freeNote: String,
) {
    GEMINI(
        id = "gemini",
        label = "Google Gemini",
        defaultModel = "gemini-2.0-flash",
        baseUrl = "https://generativelanguage.googleapis.com/v1beta",
        keyUrl = "https://aistudio.google.com/apikey",
        freeNote = "Free tier",
    ),
    GROQ(
        id = "groq",
        label = "Groq (Llama)",
        defaultModel = "llama-3.3-70b-versatile",
        baseUrl = "https://api.groq.com/openai/v1",
        keyUrl = "https://console.groq.com/keys",
        freeNote = "Free tier",
    ),
    OPENROUTER(
        id = "openrouter",
        label = "OpenRouter",
        defaultModel = "meta-llama/llama-3.3-70b-instruct:free",
        baseUrl = "https://openrouter.ai/api/v1",
        keyUrl = "https://openrouter.ai/keys",
        freeNote = "Free models",
    ),
    OPENAI(
        id = "openai",
        label = "OpenAI / compatible",
        defaultModel = "gpt-4o-mini",
        baseUrl = "https://api.openai.com/v1",
        keyUrl = "https://platform.openai.com/api-keys",
        freeNote = "Paid",
    ),
    ;

    companion object {
        fun from(id: String?): AiProvider = entries.firstOrNull { it.id == id } ?: GEMINI
    }
}
