package com.example.wrllogisticapp.ui.screens

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.foundation.layout.Column
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.LocalShipping
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardCapitalization
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.wrllogisticapp.ui.components.AppButton
import com.example.wrllogisticapp.ui.components.AppTextField
import com.example.wrllogisticapp.ui.components.ButtonVariant
import com.example.wrllogisticapp.ui.components.Panel
import com.example.wrllogisticapp.ui.components.ScanInput
import com.example.wrllogisticapp.ui.components.ScreenHeader
import com.example.wrllogisticapp.ui.components.SectionTitle
import com.example.wrllogisticapp.ui.components.StatusBadge
import com.example.wrllogisticapp.ui.components.block
import com.example.wrllogisticapp.ui.components.scanListGroup
import com.example.wrllogisticapp.ui.theme.Beam
import com.example.wrllogisticapp.ui.theme.DataFont
import com.example.wrllogisticapp.ui.theme.Fog
import com.example.wrllogisticapp.ui.theme.Paper
import com.example.wrllogisticapp.viewmodel.TruckLoadingViewModel

/** Process 02 – Truck Loading (pages/TruckLoading.jsx): session setup first, then the scanning view. */
@Composable
fun TruckLoadingScreen(vm: TruckLoadingViewModel, modifier: Modifier = Modifier) {
    if (!vm.sessionStarted) SessionSetup(vm, modifier) else ScanSession(vm, modifier)
}

@Composable
private fun SessionSetup(vm: TruckLoadingViewModel, modifier: Modifier) {
    val s = vm.sessionForm
    Column(
        modifier = modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(16.dp),
    ) {
        ScreenHeader(
            title = "Truck Loading",
            subtitle = "Start or resume a dispatch document.",
            icon = Icons.Default.LocalShipping,
        )
        Spacer(Modifier.height(24.dp))

        Panel {
            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                AppTextField(
                    label = "Document ID",
                    value = s.documentId,
                    onValueChange = { v -> vm.updateSession { it.copy(documentId = v) } },
                    modifier = Modifier.weight(1f),
                    placeholder = "e.g. 1042",
                    required = true,
                    keyboardType = KeyboardType.Number,
                )
                AppTextField(
                    label = "Session ID",
                    value = s.sessionId,
                    onValueChange = { v -> vm.updateSession { it.copy(sessionId = v) } },
                    modifier = Modifier.weight(1f),
                    placeholder = "e.g. WTDP2026...",
                    required = true,
                    capitalization = KeyboardCapitalization.Characters,
                )
            }
            AppTextField(
                label = "Added By",
                value = s.addedBy,
                onValueChange = { v -> vm.updateSession { it.copy(addedBy = v) } },
                modifier = Modifier.fillMaxWidth(),
                placeholder = "Operator name / ID",
                required = true,
            )
            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                AppTextField(
                    label = "Vehicle No",
                    value = s.vehicleNo,
                    onValueChange = { v -> vm.updateSession { it.copy(vehicleNo = v) } },
                    modifier = Modifier.weight(1f),
                    placeholder = "Required for new doc",
                    capitalization = KeyboardCapitalization.Characters,
                )
                AppTextField(
                    label = "Dock No",
                    value = s.dockNo,
                    onValueChange = { v -> vm.updateSession { it.copy(dockNo = v) } },
                    modifier = Modifier.weight(1f),
                    placeholder = "Optional",
                )
            }
            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                AppTextField(
                    label = "E-Way Bill No",
                    value = s.ewayBillNo,
                    onValueChange = { v -> vm.updateSession { it.copy(ewayBillNo = v) } },
                    modifier = Modifier.weight(1f),
                    placeholder = "Optional",
                )
                AppTextField(
                    label = "Location",
                    value = s.location,
                    onValueChange = { v -> vm.updateSession { it.copy(location = v) } },
                    modifier = Modifier.weight(1f),
                    placeholder = "Optional",
                )
            }
            AppTextField(
                label = "Type",
                value = s.type,
                onValueChange = { v -> vm.updateSession { it.copy(type = v) } },
                modifier = Modifier.fillMaxWidth(),
                placeholder = "Optional",
                keyboardType = KeyboardType.Number,
            )
            AppButton(
                text = if (vm.loading) "Loading..." else "Start / Resume Session",
                onClick = { vm.startSession() },
                enabled = !vm.loading,
                modifier = Modifier.fillMaxWidth(),
            )
        }
    }
}

@Composable
private fun ScanSession(vm: TruckLoadingViewModel, modifier: Modifier) {
    val scan = vm.scanForm
    val serialFocus = remember { FocusRequester() }

    LaunchedEffect(vm.loading) {
        if (!vm.loading) runCatching { serialFocus.requestFocus() }
    }

    LazyColumn(modifier = modifier.fillMaxSize(), contentPadding = PaddingValues(16.dp)) {
        block {
            ScreenHeader(
                title = "Truck Loading",
                subtitle = "Doc #${vm.sessionForm.documentId}",
                icon = Icons.Default.LocalShipping,
                subtitleMono = true,
                trailing = {
                    AppButton(text = "Change", onClick = { vm.changeSession() }, variant = ButtonVariant.Ghost)
                },
            )
        }

        block {
            Panel {
                Row(
                    Modifier.fillMaxWidth(),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.SpaceBetween,
                ) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Text("#", color = Beam, fontWeight = FontWeight.Bold, fontSize = 16.sp)
                        Spacer(Modifier.width(8.dp))
                        Text(
                            text = "${vm.trackingDoc?.count ?: vm.items.size}",
                            color = Paper,
                            fontFamily = DataFont,
                            fontWeight = FontWeight.SemiBold,
                            fontSize = 18.sp,
                        )
                        Spacer(Modifier.width(6.dp))
                        Text("items scanned", color = Fog, fontSize = 14.sp)
                    }
                    StatusBadge(vm.trackingDoc?.latestStatus)
                }
            }
        }

        block {
            Panel {
                Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                    AppTextField(
                        label = "Model Name",
                        value = scan.modelName,
                        onValueChange = { v -> vm.updateScan { it.copy(modelName = v) } },
                        modifier = Modifier.weight(1f),
                        placeholder = "e.g. CT40HCL",
                        required = true,
                        capitalization = KeyboardCapitalization.Characters,
                    )
                    AppTextField(
                        label = "Model Code",
                        value = scan.modelCode,
                        onValueChange = { v -> vm.updateScan { it.copy(modelCode = v) } },
                        modifier = Modifier.weight(1f),
                        placeholder = "e.g. 1795",
                        required = true,
                    )
                }

                ScanInput(
                    label = "FG Serial No",
                    value = scan.fgSerialNo,
                    onValueChange = { v -> vm.updateScan { it.copy(fgSerialNo = v) } },
                    onSubmit = { vm.scan() },
                    focusRequester = serialFocus,
                    flash = vm.flash,
                )

                AppTextField(
                    label = "Asset Code",
                    value = scan.assetCode,
                    onValueChange = { v -> vm.updateScan { it.copy(assetCode = v) } },
                    modifier = Modifier.fillMaxWidth(),
                    placeholder = "Optional",
                )

                AppButton(
                    text = if (vm.loading) "Logging..." else "Log Scan",
                    onClick = { vm.scan() },
                    enabled = !vm.loading,
                    modifier = Modifier.fillMaxWidth(),
                )
            }
        }

        item { SectionTitle("Items in this document") }
        // Newest first: on a phone you want the cabinet you just scanned at the top, not 200 rows down.
        scanListGroup(
            items = vm.items.asReversed(),
            emptyIcon = Icons.Default.LocalShipping,
            emptyTitle = "No items yet",
            emptyMessage = "Scanned items will show up here.",
        )
    }
}
