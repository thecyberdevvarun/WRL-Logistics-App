package com.example.wrllogisticapp.data

import android.net.Uri
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import org.json.JSONObject
import java.io.IOException
import java.net.HttpURLConnection
import java.net.SocketTimeoutException
import java.net.URL

/** Error with a message that is safe to show to the operator (mirrors `throw new Error(message)` in the web client). */
class ApiException(message: String) : Exception(message)

/**
 * Port of frontend/src/api/client.js: JSON in, JSON out, and the backend's
 * `{ success, message }` error shape is surfaced as the exception message.
 */
object ApiClient {
    private const val CONNECT_TIMEOUT_MS = 10_000
    private const val READ_TIMEOUT_MS = 20_000

    suspend fun get(path: String): JSONObject =
        withContext(Dispatchers.IO) { execute(AppSettings.baseUrl.trimEnd('/') + path, "GET", null) }

    suspend fun post(path: String, body: JSONObject): JSONObject =
        withContext(Dispatchers.IO) { execute(AppSettings.baseUrl.trimEnd('/') + path, "POST", body) }

    /** Calls GET /health on the server root. Throws [ApiException] if unreachable. */
    suspend fun checkHealth(baseUrl: String): String = withContext(Dispatchers.IO) {
        val json = execute(serverRootOf(baseUrl) + "/health", "GET", null)
        json.optString("message", "Server is running")
    }

    /** Encode a user-typed value for use as a URL path segment. */
    fun segment(value: String): String = Uri.encode(value.trim())

    private fun execute(url: String, method: String, body: JSONObject?): JSONObject {
        val conn = try {
            URL(url).openConnection() as HttpURLConnection
        } catch (e: IOException) {
            throw ApiException("Invalid server address: $url")
        }
        try {
            conn.requestMethod = method
            conn.connectTimeout = CONNECT_TIMEOUT_MS
            conn.readTimeout = READ_TIMEOUT_MS
            conn.setRequestProperty("Accept", "application/json")
            if (body != null) {
                conn.doOutput = true
                conn.setRequestProperty("Content-Type", "application/json")
                conn.outputStream.use { it.write(body.toString().toByteArray(Charsets.UTF_8)) }
            }

            val code = conn.responseCode
            val stream = if (code in 200..299) conn.inputStream else conn.errorStream
            val text = stream?.bufferedReader(Charsets.UTF_8)?.use { it.readText() }.orEmpty()
            val json = try {
                JSONObject(text)
            } catch (e: Exception) {
                null // body wasn't JSON
            }

            if (code !in 200..299) {
                val message = json?.optString("message").orEmpty()
                throw ApiException(message.ifBlank { "Request failed with status $code" })
            }
            return json ?: JSONObject()
        } catch (e: ApiException) {
            throw e
        } catch (e: SocketTimeoutException) {
            throw ApiException("The server took too long to respond. Check the connection and try again.")
        } catch (e: IOException) {
            throw ApiException(
                "Can't reach the server at ${serverRootOf(AppSettings.baseUrl)}. " +
                    "Check Wi-Fi and the server address in Settings."
            )
        } finally {
            conn.disconnect()
        }
    }
}
