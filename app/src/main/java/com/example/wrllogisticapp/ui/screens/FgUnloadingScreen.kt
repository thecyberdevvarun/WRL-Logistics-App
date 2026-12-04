package com.example.wrllogisticapp.ui.screens

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Inventory2
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.text.input.KeyboardCapitalization
import androidx.compose.ui.unit.dp
import com.example.wrllogisticapp.ui.components.AppButton
import com.example.wrllogisticapp.ui.components.AppTextField
import com.example.wrllogisticapp.ui.components.Panel
import com.example.wrllogisticapp.ui.components.ScanInput
import com.example.wrllogisticapp.ui.components.ScreenHeader
import com.example.wrllogisticapp.ui.components.SectionTitle
import com.example.wrllogisticapp.ui.components.block
import com.example.wrllogisticapp.ui.components.scanListGroup
import com.example.wrllogisticapp.viewmodel.FgUnloadingViewModel

/** Process 01 – FG Unloading (pages/FGUnloading.jsx). */
@Composable
fun FgUnloadingScreen(vm: FgUnloadingViewModel, modifier: Modifier = Modifier) {
    val form = vm.form
    val serialFocus = remember { FocusRequester() }

    // Focus the serial field on open and again after every scan so the next barcode lands in it.
    LaunchedEffect(vm.loading) {
        if (!vm.loading) runCatching { serialFocus.requestFocus() }
    }

    LazyColumn(modifier = modifier.fillMaxSize(), contentPadding = PaddingValues(16.dp)) {
        block {
            ScreenHeader(
                title = "FG Unloading",
                subtitle = "Scan finished goods as they're unloaded.",
                icon = Icons.Default.Inventory2,
            )
        }

        block {
            Panel {
                Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                    AppTextField(
                        label = "Model Name",
                        value = form.modelName,
                        onValueChange = { v -> vm.updateForm { it.copy(modelName = v) } },
                        modifier = Modifier.weight(1f),
                        placeholder = "e.g. FG-2201",
                        required = true,
                        capitalization = KeyboardCapitalization.Characters,
                    )
                    AppTextField(
                        label = "Scanner No",
                        value = form.scannerNo,
                        onValueChange = { v -> vm.updateForm { it.copy(scannerNo = v) } },
                        modifier = Modifier.weight(1f),
                        placeholder = "Device ID",
                    )
                }

                ScanInput(
                    label = "FG Serial No",
                    value = form.fgSerialNo,
                    onValueChange = { v -> vm.updateForm { it.copy(fgSerialNo = v) } },
                    onSubmit = { vm.submit() },
                    focusRequester = serialFocus,
                    flash = vm.flash,
                )

                Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                    AppTextField(
                        label = "Asset Code",
                        value = form.assetCode,
                        onValueChange = { v -> vm.updateForm { it.copy(assetCode = v) } },
                        modifier = Modifier.weight(1f),
                        placeholder = "Optional",
                    )
                    AppTextField(
                        label = "Batch Code",
                        value = form.batchCode,
                        onValueChange = { v -> vm.updateForm { it.copy(batchCode = v) } },
                        modifier = Modifier.weight(1f),
                        placeholder = "Optional",
                    )
                }

                AppButton(
                    text = if (vm.loading) "Logging..." else "Log Scan",
                    onClick = { vm.submit() },
                    enabled = !vm.loading,
                    modifier = Modifier.fillMaxWidth(),
                )
            }
        }

        item { SectionTitle("Recent scans") }
        scanListGroup(
            items = vm.recent,
            emptyIcon = Icons.Default.Inventory2,
            emptyTitle = "No scans yet",
            emptyMessage = "Logged items will show up here.",
            showTime = true,
        )
    }
}
