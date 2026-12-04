package com.example.wrllogisticapp.data

import android.content.Context

/**
 * Stores the backend address. The web app used VITE_API_BASE_URL at build time;
 * on a phone the address has to be changeable at runtime (the server's LAN IP differs per site).
 */
object AppSettings {
    private const val PREFS = "wrl_settings"
    private const val KEY_BASE_URL = "base_url"

    @Volatile
    var baseUrl: String = DEFAULT_BASE_URL
        private set

    /** False until the operator has saved an address at least once. */
    @Volatile
    var configured: Boolean = false
        private set

    fun init(context: Context) {
        val saved = context.applicationContext
            .getSharedPreferences(PREFS, Context.MODE_PRIVATE)
            .getString(KEY_BASE_URL, null)
        if (saved != null) {
            baseUrl = normalizeBaseUrl(saved)
            configured = true
        }
    }

    fun saveBaseUrl(context: Context, input: String) {
        val normalized = normalizeBaseUrl(input)
        context.applicationContext
            .getSharedPreferences(PREFS, Context.MODE_PRIVATE)
            .edit()
            .putString(KEY_BASE_URL, normalized)
            .apply()
        baseUrl = normalized
        configured = true
    }
}
