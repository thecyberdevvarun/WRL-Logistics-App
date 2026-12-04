package com.example.wrllogisticapp

import com.example.wrllogisticapp.data.DEFAULT_BASE_URL
import com.example.wrllogisticapp.data.normalizeBaseUrl
import com.example.wrllogisticapp.data.serverRootOf
import org.junit.Assert.assertEquals
import org.junit.Test

class UrlUtilsTest {
    @Test fun addsSchemeAndApiSuffix() =
        assertEquals("http://192.168.1.20:3000/api", normalizeBaseUrl("192.168.1.20:3000"))

    @Test fun keepsAlreadyCorrectUrl() =
        assertEquals("http://host:3000/api", normalizeBaseUrl("http://host:3000/api"))

    @Test fun stripsTrailingSlash() =
        assertEquals("https://wrl.example.com/api", normalizeBaseUrl("https://wrl.example.com/"))

    @Test fun blankFallsBackToDefault() = assertEquals(DEFAULT_BASE_URL, normalizeBaseUrl("   "))

    @Test fun rootForHealthCheck() = assertEquals("http://host:3000", serverRootOf("http://host:3000/api"))
}
