package com.example.wrllogisticapp.ui.screens

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.FileUpload
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.wrllogisticapp.ui.components.AppButton
import com.example.wrllogisticapp.ui.components.AppTextField
import com.example.wrllogisticapp.ui.components.ButtonVariant
import com.example.wrllogisticapp.ui.components.Panel
import com.example.wrllogisticapp.ui.components.ScreenHeader
import com.example.wrllogisticapp.ui.components.SectionTitle
import com.example.wrllogisticapp.ui.components.StatusBadge
import com.example.wrllogisticapp.ui.components.block
import com.example.wrllogisticapp.ui.components.scanListGroup
import com.example.wrllogisticapp.ui.theme.Beam
import com.example.wrllogisticapp.ui.theme.DataFont
import com.example.wrllogisticapp.ui.theme.Fog
import com.example.wrllogisticapp.ui.theme.PanelBg
import com.example.wrllogisticapp.ui.theme.Paper
import com.example.wrllogisticapp.viewmodel.ExportViewModel

/** Process 03 – Export Dispatch (pages/Export.jsx). */
@Composable
fun ExportScreen(vm: ExportViewModel, modifier: Modifier = Modifier) {
    var confirmExport by remember { mutableStateOf(false) }
    val doc = vm.trackingDoc

    LazyColumn(modifier = modifier.fillMaxSize(), contentPadding = PaddingValues(16.dp)) {
        block {
            ScreenHeader(
                title = "Export Dispatch",
                subtitle = "Finalize a document and push it to Dispatch Master.",
                icon = Icons.Default.FileUpload,
            )
        }

        block {
            Panel {
                AppTextField(
                    label = "Document ID",
                    value = vm.documentId,
                    onValueChange = { vm.updateDocumentId(it) },
                    modifier = Modifier.fillMaxWidth(),
                    placeholder = "e.g. 1042",
                    required = true,
                    keyboardType = KeyboardType.Number,
                    imeAction = ImeAction.Done,
                    onDone = { vm.load() },
                )
                AppButton(
                    text = if (vm.loading) "Loading..." else "Load Document",
                    onClick = { vm.load() },
                    enabled = !vm.loading,
                    variant = ButtonVariant.Secondary,
                    modifier = Modifier.fillMaxWidth(),
                )
            }
        }

        if (vm.loaded && doc != null) {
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
                                text = "${vm.items.size}",
                                color = Paper,
                                fontFamily = DataFont,
                                fontWeight = FontWeight.SemiBold,
                                fontSize = 18.sp,
                            )
                            Spacer(Modifier.width(6.dp))
                            Text("staged items", color = Fog, fontSize = 14.sp)
                        }
                        StatusBadge(doc.latestStatus)
                    }
                }
            }

            if (vm.items.isNotEmpty()) {
                block {
                    AppButton(
                        text = if (vm.loading) "Exporting..." else "Export ${vm.items.size} item(s) to Dispatch Master",
                        onClick = { confirmExport = true },
                        enabled = !vm.loading,
                        modifier = Modifier.fillMaxWidth(),
                    )
                }
            } else if (doc.latestStatus == "Exported") {
                block {
                    AppButton(
                        text = "View Exported Records",
                        onClick = { vm.viewExported() },
                        enabled = !vm.loading,
                        variant = ButtonVariant.Secondary,
                        modifier = Modifier.fillMaxWidth(),
                    )
                }
            }
        }

        item { SectionTitle(if (vm.exported.isNotEmpty()) "Exported records" else "Staged items") }
        scanListGroup(
            items = if (vm.exported.isNotEmpty()) vm.exported else vm.items,
            emptyIcon = Icons.Default.FileUpload,
            emptyTitle = "Nothing to show",
            emptyMessage = "Load a document to preview its items.",
        )
    }

    // Export moves rows into DispatchMaster and clears staging, so ask first (easy to mis-tap with gloves on).
    if (confirmExport) {
        AlertDialog(
            onDismissRequest = { confirmExport = false },
            containerColor = PanelBg,
            titleContentColor = Paper,
            textContentColor = Fog,
            title = { Text("Export ${vm.items.size} item(s)?", fontWeight = FontWeight.SemiBold) },
            text = {
                Text("This moves them to Dispatch Master and clears the staged list for Doc #${vm.documentId.trim()}.")
            },
            confirmButton = {
                TextButton(onClick = {
                    confirmExport = false
                    vm.export()
                }) { Text("Export", color = Beam, fontWeight = FontWeight.SemiBold) }
            },
            dismissButton = {
                TextButton(onClick = { confirmExport = false }) { Text("Cancel", color = Fog) }
            },
        )
    }
}
