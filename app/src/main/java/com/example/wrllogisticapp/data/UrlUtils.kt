package com.example.wrllogisticapp.data

/** Android emulator's alias for the host machine's localhost. Real devices need the PC's LAN IP. */
const val DEFAULT_BASE_URL = "http://10.0.2.2:3000/api"

/**
 * Turns whatever the operator typed ("192.168.1.20:3000", "http://host:3000/") into
 * a clean API base URL ("http://host:3000/api").
 */
fun normalizeBaseUrl(input: String): String {
    var url = input.trim()
    if (url.isEmpty()) return DEFAULT_BASE_URL
    if (!url.startsWith("http://", ignoreCase = true) && !url.startsWith("https://", ignoreCase = true)) {
        url = "http://$url"
    }
    url = url.trimEnd('/')
    if (!url.endsWith("/api", ignoreCase = true)) url += "/api"
    return url
}

/** "http://host:3000/api" -> "http://host:3000" (used for the /health check). */
fun serverRootOf(baseUrl: String): String = baseUrl.trimEnd('/').removeSuffix("/api")
