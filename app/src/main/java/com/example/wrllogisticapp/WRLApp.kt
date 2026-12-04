package com.example.wrllogisticapp

import androidx.activity.compose.BackHandler
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.isImeVisible
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBars
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.layout.windowInsetsPadding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material.icons.filled.FileUpload
import androidx.compose.material.icons.filled.Inventory2
import androidx.compose.material.icons.filled.LocalShipping
import androidx.compose.material.icons.filled.QrCodeScanner
import androidx.compose.material.icons.filled.Settings
import androidx.compose.material.icons.filled.Warning
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.NavigationBarItemDefaults
import androidx.compose.material3.Scaffold
import androidx.compose.material3.SnackbarDuration
import androidx.compose.material3.SnackbarHost
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.SnackbarVisuals
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.lifecycle.viewmodel.compose.viewModel
import com.example.wrllogisticapp.data.ApiClient
import com.example.wrllogisticapp.data.ApiException
import com.example.wrllogisticapp.data.AppSettings
import com.example.wrllogisticapp.data.normalizeBaseUrl
import com.example.wrllogisticapp.ui.components.AppTextField
import com.example.wrllogisticapp.ui.screens.ExportScreen
import com.example.wrllogisticapp.ui.screens.FgUnloadingScreen
import com.example.wrllogisticapp.ui.screens.HomeScreen
import com.example.wrllogisticapp.ui.screens.TruckLoadingScreen
import com.example.wrllogisticapp.ui.theme.Beam
import com.example.wrllogisticapp.ui.theme.DataFont
import com.example.wrllogisticapp.ui.theme.Fog
import com.example.wrllogisticapp.ui.theme.Ink
import com.example.wrllogisticapp.ui.theme.Line
import com.example.wrllogisticapp.ui.theme.PanelBg
import com.example.wrllogisticapp.ui.theme.Paper
import com.example.wrllogisticapp.ui.theme.SignalGreen
import com.example.wrllogisticapp.ui.theme.SignalRed
import com.example.wrllogisticapp.viewmodel.ExportViewModel
import com.example.wrllogisticapp.viewmodel.FgUnloadingViewModel
import com.example.wrllogisticapp.viewmodel.TruckLoadingViewModel
import com.example.wrllogisticapp.viewmodel.UiMessage
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Job
import kotlinx.coroutines.coroutineScope
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch

/** Mirrors the web routes: "/", "/fg-unloading", "/truck-loading", "/export". */
enum class Screen { Home, Unloading, Loading, Export }

private data class NavTab(val screen: Screen, val label: String, val icon: ImageVector)

private val navTabs = listOf(
    NavTab(Screen.Unloading, "Unloading", Icons.Default.Inventory2),
    NavTab(Screen.Loading, "Loading", Icons.Default.LocalShipping),
    NavTab(Screen.Export, "Export", Icons.Default.FileUpload),
)

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun WRLApp() {
    // Activity-scoped, so an in-progress loading session survives switching tabs.
    val fgVm: FgUnloadingViewModel = viewModel()
    val truckVm: TruckLoadingViewModel = viewModel()
    val exportVm: ExportViewModel = viewModel()

    var screen by rememberSaveable { mutableStateOf(Screen.Home) }
    var showSettings by rememberSaveable { mutableStateOf(!AppSettings.configured) }

    val snackbarHostState = remember { SnackbarHostState() }
    val scope = rememberCoroutineScope()
    val toaster = remember { ToastController(snackbarHostState, scope) }

    LaunchedEffect(fgVm, truckVm, exportVm) {
        launch { fgVm.messages.collect { toaster.show(it) } }
        launch { truckVm.messages.collect { toaster.show(it) } }
        launch { exportVm.messages.collect { toaster.show(it) } }
    }

    BackHandler(enabled = screen != Screen.Home) { screen = Screen.Home }

    // Hide the tab bar while the on-screen keyboard is up to leave room for the form.
    val imeVisible = WindowInsets.isImeVisible

    Box(Modifier.fillMaxSize()) {
        Scaffold(
            containerColor = Ink,
            topBar = { AppHeader(onHome = { screen = Screen.Home }, onSettings = { showSettings = true }) },
            bottomBar = { if (!imeVisible) BottomNav(current = screen, onSelect = { screen = it }) },
        ) { inner ->
            Box(Modifier.fillMaxSize().padding(inner), contentAlignment = Alignment.TopCenter) {
                val content = Modifier.widthIn(max = 480.dp).fillMaxSize()
                when (screen) {
                    Screen.Home -> HomeScreen(onNavigate = { screen = it }, modifier = content)
                    Screen.Unloading -> FgUnloadingScreen(fgVm, content)
                    Screen.Loading -> TruckLoadingScreen(truckVm, content)
                    Screen.Export -> ExportScreen(exportVm, content)
                }
            }
        }

        // Toasts sit at the top-centre, like react-hot-toast's "top-center".
        SnackbarHost(
            hostState = snackbarHostState,
            modifier = Modifier
                .align(Alignment.TopCenter)
                .windowInsetsPadding(WindowInsets.statusBars)
                .padding(top = 64.dp),
        ) { data ->
            val isError = (data.visuals as? ToastVisuals)?.isError == true
            Surface(
                shape = RoundedCornerShape(8.dp),
                color = PanelBg,
                border = BorderStroke(1.dp, Line),
                modifier = Modifier.padding(horizontal = 16.dp),
            ) {
                Row(Modifier.padding(horizontal = 14.dp, vertical = 12.dp), verticalAlignment = Alignment.CenterVertically) {
                    Icon(
                        imageVector = if (isError) Icons.Default.Warning else Icons.Default.CheckCircle,
                        contentDescription = null,
                        tint = if (isError) SignalRed else SignalGreen,
                        modifier = Modifier.size(20.dp),
                    )
                    Spacer(Modifier.width(10.dp))
                    Text(data.visuals.message, color = Paper, fontSize = 14.sp)
                }
            }
        }
    }

    if (showSettings) {
        SettingsDialog(firstRun = !AppSettings.configured, onDismiss = { showSettings = false })
    }
}

@Composable
private fun AppHeader(onHome: () -> Unit, onSettings: () -> Unit) {
    Column(Modifier.fillMaxWidth().background(Ink)) {
        Row(
            Modifier
                .windowInsetsPadding(WindowInsets.statusBars)
                .padding(start = 16.dp, end = 4.dp, top = 8.dp, bottom = 8.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Row(
                Modifier.weight(1f).clickable(onClick = onHome),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Icon(Icons.Default.QrCodeScanner, contentDescription = null, tint = Beam, modifier = Modifier.size(28.dp))
                Spacer(Modifier.width(8.dp))
                Column {
                    Text("Dispatch Scanner", color = Paper, fontWeight = FontWeight.SemiBold, fontSize = 18.sp)
                    Text("WWMS Logistics", color = Fog, fontSize = 12.sp, fontFamily = DataFont)
                }
            }
            IconButton(onClick = onSettings) {
                Icon(Icons.Default.Settings, contentDescription = "Server settings", tint = Fog)
            }
        }
        Box(Modifier.fillMaxWidth().height(1.dp).background(Line))
    }
}

@Composable
private fun BottomNav(current: Screen, onSelect: (Screen) -> Unit) {
    Column {
        Box(Modifier.fillMaxWidth().height(1.dp).background(Line))
        NavigationBar(containerColor = PanelBg, contentColor = Fog) {
            navTabs.forEach { tab ->
                NavigationBarItem(
                    selected = current == tab.screen,
                    onClick = { onSelect(tab.screen) },
                    icon = { Icon(tab.icon, contentDescription = tab.label) },
                    label = { Text(tab.label, fontSize = 12.sp, fontWeight = FontWeight.Medium) },
                    colors = NavigationBarItemDefaults.colors(
                        selectedIconColor = Beam,
                        selectedTextColor = Beam,
                        unselectedIconColor = Fog,
                        unselectedTextColor = Fog,
                        indicatorColor = Beam.copy(alpha = 0.12f),
                    ),
                )
            }
        }
    }
}

// ---- Toasts ---------------------------------------------------------------------------------

private data class ToastVisuals(override val message: String, val isError: Boolean) : SnackbarVisuals {
    override val actionLabel: String? = null
    override val withDismissAction: Boolean = false
    override val duration: SnackbarDuration = SnackbarDuration.Indefinite
}

/**
 * Shows one toast at a time; a new scan replaces the previous toast immediately
 * (rapid scanning would otherwise queue up seconds of stale messages).
 */
private class ToastController(private val host: SnackbarHostState, private val scope: CoroutineScope) {
    private var job: Job? = null

    fun show(message: UiMessage) {
        job?.cancel()
        job = scope.launch {
            coroutineScope {
                launch { host.showSnackbar(ToastVisuals(message.text, message.isError)) }
                delay(if (message.isError) 3500L else 1500L)
                host.currentSnackbarData?.dismiss()
            }
        }
    }
}

// ---- Server address -------------------------------------------------------------------------

@Composable
private fun SettingsDialog(firstRun: Boolean, onDismiss: () -> Unit) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    var url by remember { mutableStateOf(if (firstRun) "" else AppSettings.baseUrl) }
    var testing by remember { mutableStateOf(false) }
    var result by remember { mutableStateOf<Pair<Boolean, String>?>(null) }

    fun save() {
        AppSettings.saveBaseUrl(context, url)
        onDismiss()
    }

    AlertDialog(
        onDismissRequest = onDismiss,
        containerColor = PanelBg,
        titleContentColor = Paper,
        textContentColor = Fog,
        title = { Text("Server address", fontWeight = FontWeight.SemiBold) },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                Text(
                    "Enter the address of the dispatch server, e.g. 192.168.1.20:3000. " +
                        "On the Android emulator use 10.0.2.2:3000.",
                    fontSize = 13.sp,
                )
                AppTextField(
                    label = "Server URL",
                    value = url,
                    onValueChange = {
                        url = it
                        result = null
                    },
                    modifier = Modifier.fillMaxWidth(),
                    placeholder = "http://192.168.1.20:3000",
                    keyboardType = KeyboardType.Uri,
                    imeAction = ImeAction.Done,
                    onDone = { save() },
                )
                result?.let { (ok, text) ->
                    Text(text, color = if (ok) SignalGreen else SignalRed, fontSize = 13.sp)
                }
            }
        },
        confirmButton = {
            TextButton(onClick = { save() }) { Text("Save", color = Beam, fontWeight = FontWeight.SemiBold) }
        },
        dismissButton = {
            Row {
                TextButton(
                    enabled = !testing,
                    onClick = {
                        testing = true
                        scope.launch {
                            result = try {
                                ApiClient.checkHealth(normalizeBaseUrl(url))
                                true to "Connected to the server."
                            } catch (e: ApiException) {
                                false to (e.message ?: "Could not connect.")
                            }
                            testing = false
                        }
                    },
                ) { Text(if (testing) "Testing…" else "Test", color = Fog) }
                TextButton(onClick = onDismiss) { Text("Cancel", color = Fog) }
            }
        },
    )
}
