package com.example.wrllogisticapp.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowForward
import androidx.compose.material.icons.filled.FileUpload
import androidx.compose.material.icons.filled.Inventory2
import androidx.compose.material.icons.filled.LocalShipping
import androidx.compose.material3.Icon
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.wrllogisticapp.Screen
import com.example.wrllogisticapp.ui.components.ScreenHeader
import com.example.wrllogisticapp.ui.theme.Beam
import com.example.wrllogisticapp.ui.theme.Fog
import com.example.wrllogisticapp.ui.theme.Line
import com.example.wrllogisticapp.ui.theme.PanelBg
import com.example.wrllogisticapp.ui.theme.Paper

private data class ProcessCard(val target: Screen, val icon: ImageVector, val title: String, val description: String)

private val processes = listOf(
    ProcessCard(Screen.Unloading, Icons.Default.Inventory2, "FG Unloading", "Log finished goods as they come off the line."),
    ProcessCard(Screen.Loading, Icons.Default.LocalShipping, "Truck Loading", "Scan items onto a dispatch document as trucks load."),
    ProcessCard(Screen.Export, Icons.Default.FileUpload, "Export Dispatch", "Finalize a document and push it to Dispatch Master."),
)

@Composable
fun HomeScreen(onNavigate: (Screen) -> Unit, modifier: Modifier = Modifier) {
    Column(
        modifier = modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(16.dp),
    ) {
        ScreenHeader(title = "Select a process", subtitle = "Choose a stage to start scanning.")
        Spacer(Modifier.height(24.dp))
        Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
            processes.forEach { card ->
                val shape = RoundedCornerShape(12.dp)
                Row(
                    Modifier
                        .fillMaxWidth()
                        .clip(shape)
                        .background(PanelBg)
                        .border(1.dp, Line, shape)
                        .clickable { onNavigate(card.target) }
                        .padding(16.dp),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Box(
                        Modifier
                            .size(48.dp)
                            .clip(RoundedCornerShape(8.dp))
                            .background(Beam.copy(alpha = 0.10f)),
                        contentAlignment = Alignment.Center,
                    ) {
                        Icon(card.icon, contentDescription = null, tint = Beam, modifier = Modifier.size(24.dp))
                    }
                    Spacer(Modifier.width(16.dp))
                    Column(Modifier.weight(1f)) {
                        Text(card.title, color = Paper, fontWeight = FontWeight.SemiBold, fontSize = 16.sp)
                        Spacer(Modifier.height(2.dp))
                        Text(card.description, color = Fog, fontSize = 12.sp)
                    }
                    Spacer(Modifier.width(8.dp))
                    Icon(Icons.AutoMirrored.Filled.ArrowForward, contentDescription = null, tint = Fog, modifier = Modifier.size(20.dp))
                }
            }
        }
    }
}
