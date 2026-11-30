package com.bolokhata.app.ai

import com.bolokhata.app.core.Command
import com.bolokhata.app.core.findNumbers
import com.bolokhata.app.core.tokenize
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.add
import kotlinx.serialization.json.buildJsonArray
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.contentOrNull
import kotlinx.serialization.json.doubleOrNull
import kotlinx.serialization.json.jsonArray
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive
import kotlinx.serialization.json.put
import java.io.BufferedReader
import java.net.HttpURLConnection
import java.net.URL
import kotlin.math.abs

class AiException(message: String) : Exception(message)

/**
 * Turns one Hinglish sentence into ledger commands with a user-chosen provider.
 *
 * This is deliberately a *fallback*: the deterministic on-device parser runs
 * first, and only text it could not read is ever sent here. The ledger is never
 * uploaded, and no key is stored in this class.
 */
object AiAssist {

    private val json = Json { ignoreUnknownKeys = true; isLenient = true }

    private val systemPrompt = """
        You convert a neighbourhood shopkeeper's Hinglish (Hindi written in Latin script) sentence
        into JSON for a ledger app.

        Return ONLY a JSON object shaped exactly like:
        {"commands":[{"type":"log","direction":"udhaar","customer":"Ramesh Sharma","amount":140,"items":["Doodh","Chini"]}]}

        Rules:
        - "udhaar" means the customer took goods on credit (they now owe the shop).
        - "jama" means the customer paid money.
        - Restock orders look like: {"type":"restock","name":"Fortune Oil","qty":2,"unit":"peti"}
        - Amounts are in rupees, always a number, never a string. Never invent an amount.
        - Customer names stay as spoken, in Title Case. Items are short Title Case words.
        - If the sentence is not a ledger entry, return {"commands":[]}.
        - Do not add explanations, markdown or any other keys.
    """.trimIndent()

    suspend fun parse(
        text: String,
        provider: AiProvider,
        model: String,
        baseUrl: String,
        key: String,
    ): List<Command> = withContext(Dispatchers.IO) {
        if (key.isBlank()) throw AiException("no_key")
        val raw = when (provider) {
            AiProvider.GEMINI -> gemini(text, model, baseUrl, key)
            else -> openAiCompatible(text, model, baseUrl, key)
        }
        groundCommands(readCommands(raw), text)
    }

    /**
     * A model must never invent money: every amount it returns has to appear in
     * the sentence the shopkeeper actually said.
     */
    private fun groundCommands(commands: List<Command>, text: String): List<Command> {
        val spokenAmounts = findNumbers(tokenize(text)).map { it.value }
        return commands.filter { command ->
            when (command) {
                is Command.Log -> spokenAmounts.any { abs(it - command.amount) < 0.005 }
                else -> true
            }
        }
    }

    suspend fun test(
        provider: AiProvider,
        model: String,
        baseUrl: String,
        key: String,
    ): Int = withContext(Dispatchers.IO) {
        val commands = parse("Ramesh Sharma ke khaate mein 50 rupaye doodh likho", provider, model, baseUrl, key)
        if (commands.isEmpty()) throw AiException("empty")
        commands.size
    }

    // --------------------------------------------------------------- requests

    private fun gemini(text: String, model: String, baseUrl: String, key: String): String {
        val body = buildJsonObject {
            put("contents", buildJsonArray {
                add(buildJsonObject {
                    put("role", "user")
                    put("parts", buildJsonArray { add(buildJsonObject { put("text", systemPrompt + "\n\nSentence: " + text) }) })
                })
            })
            put("generationConfig", buildJsonObject {
                put("temperature", 0)
                put("responseMimeType", "application/json")
            })
        }.toString()
        val base = baseUrl.trimEnd('/').ifBlank { AiProvider.GEMINI.baseUrl }
        val url = "$base/models/$model:generateContent?key=$key"
        val response = post(url, body, mapOf("Content-Type" to "application/json"))
        val root = json.parseToJsonElement(response).jsonObject
        val parts = root["candidates"]?.jsonArray?.firstOrNull()
            ?.jsonObject?.get("content")?.jsonObject?.get("parts")?.jsonArray
        val content = parts?.firstOrNull()?.jsonObject?.get("text")?.jsonPrimitive?.contentOrNull
        return content ?: throw AiException("empty")
    }

    private fun openAiCompatible(text: String, model: String, baseUrl: String, key: String): String {
        val body = buildJsonObject {
            put("model", model)
            put("temperature", 0)
            put("messages", buildJsonArray {
                add(buildJsonObject { put("role", "system"); put("content", systemPrompt) })
                add(buildJsonObject { put("role", "user"); put("content", text) })
            })
        }.toString()
        val base = baseUrl.trimEnd('/').ifBlank { AiProvider.GROQ.baseUrl }
        val url = if (base.endsWith("/chat/completions")) base else "$base/chat/completions"
        val response = post(
            url,
            body,
            mapOf(
                "Content-Type" to "application/json",
                "Authorization" to "Bearer $key",
            ),
        )
        val root = json.parseToJsonElement(response).jsonObject
        val content = root["choices"]?.jsonArray?.firstOrNull()
            ?.jsonObject?.get("message")?.jsonObject?.get("content")?.jsonPrimitive?.contentOrNull
        return content ?: throw AiException("empty")
    }

    private fun post(url: String, body: String, headers: Map<String, String>): String {
        val connection = (URL(url).openConnection() as HttpURLConnection).apply {
            requestMethod = "POST"
            connectTimeout = 20_000
            readTimeout = 30_000
            doOutput = true
            setRequestProperty("Accept", "application/json")
            headers.forEach { (name, value) -> setRequestProperty(name, value) }
        }
        try {
            connection.outputStream.use { it.write(body.toByteArray(Charsets.UTF_8)) }
            val code = connection.responseCode
            val stream = if (code in 200..299) connection.inputStream else connection.errorStream
            val payload = stream?.bufferedReader()?.use(BufferedReader::readText) ?: ""
            if (code !in 200..299) {
                throw AiException("http_$code: " + payload.take(300))
            }
            return payload
        } finally {
            connection.disconnect()
        }
    }

    // ---------------------------------------------------------------- parsing

    private fun readCommands(raw: String): List<Command> {
        val cleaned = raw.trim()
            .removePrefix("```json").removePrefix("```").removeSuffix("```").trim()
        val start = cleaned.indexOf('{')
        val end = cleaned.lastIndexOf('}')
        if (start < 0 || end <= start) throw AiException("bad_json")
        val root = runCatching { json.parseToJsonElement(cleaned.substring(start, end + 1)).jsonObject }
            .getOrElse { throw AiException("bad_json") }
        val array: JsonArray = root["commands"]?.jsonArray
            ?: root["entries"]?.jsonArray
            ?: return emptyList()

        val commands = mutableListOf<Command>()
        for (element in array) {
            val item: JsonObject = runCatching { element.jsonObject }.getOrNull() ?: continue
            when (item["type"]?.jsonPrimitive?.contentOrNull) {
                "log" -> {
                    val name = item["customer"]?.jsonPrimitive?.contentOrNull?.trim()
                        ?: item["name"]?.jsonPrimitive?.contentOrNull?.trim()
                        ?: continue
                    val amount = item["amount"]?.jsonPrimitive?.doubleOrNull ?: continue
                    if (name.isBlank() || amount <= 0) continue
                    val direction = if (item["direction"]?.jsonPrimitive?.contentOrNull == "jama") "jama" else "udhaar"
                    val items = item["items"]?.let { value ->
                        runCatching {
                            value.jsonArray.mapNotNull { it.jsonPrimitive.contentOrNull?.trim() }
                                .filter { it.isNotBlank() }
                        }.getOrElse { emptyList() }
                    } ?: emptyList()
                    commands.add(
                        Command.Log(
                            direction = direction,
                            customerName = name,
                            amount = amount,
                            items = items,
                            corrected = false,
                        ),
                    )
                }

                "restock" -> {
                    val name = item["name"]?.jsonPrimitive?.contentOrNull?.trim()
                        ?: item["item"]?.jsonPrimitive?.contentOrNull?.trim()
                        ?: continue
                    if (name.isBlank()) continue
                    val qty = item["qty"]?.jsonPrimitive?.doubleOrNull ?: 1.0
                    val unit = item["unit"]?.jsonPrimitive?.contentOrNull?.trim().orEmpty().ifBlank { "packet" }
                    commands.add(Command.Restock(name, if (qty > 0) qty else 1.0, unit))
                }
            }
        }
        return commands
    }
}
