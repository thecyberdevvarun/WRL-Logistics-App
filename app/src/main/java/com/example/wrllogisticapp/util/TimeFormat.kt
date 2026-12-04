package com.example.wrllogisticapp.util

import java.text.DateFormat
import java.text.ParseException
import java.text.SimpleDateFormat
import java.util.Locale
import java.util.TimeZone

/** Port of frontend/src/utils/time.js: "2026-08-13T10:35:20.097Z" -> local short time (e.g. "4:05 PM"). */
object TimeFormat {
    private val patterns = listOf("yyyy-MM-dd'T'HH:mm:ss.SSSX", "yyyy-MM-dd'T'HH:mm:ssX")

    fun formatTime(iso: String?): String {
        if (iso.isNullOrBlank()) return ""
        for (pattern in patterns) {
            try {
                val parser = SimpleDateFormat(pattern, Locale.US).apply { timeZone = TimeZone.getTimeZone("UTC") }
                val date = parser.parse(iso) ?: continue
                return DateFormat.getTimeInstance(DateFormat.SHORT).format(date)
            } catch (_: ParseException) {
                // try next pattern
            }
        }
        return ""
    }
}
