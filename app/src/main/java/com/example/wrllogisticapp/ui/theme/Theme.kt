package com.example.wrllogisticapp.ui.theme

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.runtime.Composable

/** Dark only (like the web app) — warehouses are dim and the amber-on-ink scheme is the product's look. */
private val WrlColorScheme = darkColorScheme(
    primary = Beam,
    onPrimary = Ink,
    secondary = PanelSoft,
    onSecondary = Paper,
    background = Ink,
    onBackground = Paper,
    surface = PanelBg,
    onSurface = Paper,
    surfaceVariant = PanelSoft,
    onSurfaceVariant = Fog,
    outline = Line,
    outlineVariant = Line,
    error = SignalRed,
    onError = Ink,
)

@Composable
fun WRLLogisticAppTheme(content: @Composable () -> Unit) {
    MaterialTheme(
        colorScheme = WrlColorScheme,
        typography = Typography,
        content = content
    )
}
