package com.example.wrllogisticapp.ui.components

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.RowScope
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyListScope
import androidx.compose.foundation.lazy.itemsIndexed
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Shape
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.wrllogisticapp.data.ScanItem
import com.example.wrllogisticapp.ui.theme.Beam
import com.example.wrllogisticapp.ui.theme.DataFont
import com.example.wrllogisticapp.ui.theme.Fog
import com.example.wrllogisticapp.ui.theme.Ink
import com.example.wrllogisticapp.ui.theme.Line
import com.example.wrllogisticapp.ui.theme.PanelBg
import com.example.wrllogisticapp.ui.theme.PanelSoft
import com.example.wrllogisticapp.ui.theme.Paper
import com.example.wrllogisticapp.ui.theme.SignalGreen
import com.example.wrllogisticapp.util.TimeFormat

/** Rounded bordered card (`rounded-xl border border-line bg-panel p-4`). */
@Composable
fun Panel(
    modifier: Modifier = Modifier,
    padding: PaddingValues = PaddingValues(16.dp),
    spacing: Dp = 16.dp,
    content: @Composable ColumnScope.() -> Unit,
) {
    val shape = RoundedCornerShape(12.dp)
    Column(
        modifier = modifier
            .fillMaxWidth()
            .clip(shape)
            .background(PanelBg)
            .border(1.dp, Line, shape)
            .padding(padding),
        verticalArrangement = Arrangement.spacedBy(spacing),
        content = content,
    )
}

enum class ButtonVariant { Primary, Secondary, Ghost }

@Composable
fun AppButton(
    text: String,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    variant: ButtonVariant = ButtonVariant.Primary,
    enabled: Boolean = true,
    icon: ImageVector? = null,
) {
    val shape = RoundedCornerShape(8.dp)
    val content: @Composable RowScope.() -> Unit = {
        if (icon != null) {
            Icon(icon, contentDescription = null, modifier = Modifier.size(18.dp))
            Spacer(Modifier.width(8.dp))
        }
        Text(text, fontWeight = FontWeight.SemiBold, fontSize = 14.sp)
    }
    when (variant) {
        ButtonVariant.Primary -> Button(
            onClick = onClick,
            modifier = modifier.height(48.dp),
            enabled = enabled,
            shape = shape,
            colors = ButtonDefaults.buttonColors(
                containerColor = Beam,
                contentColor = Ink,
                disabledContainerColor = Beam.copy(alpha = 0.4f),
                disabledContentColor = Ink.copy(alpha = 0.7f),
            ),
            content = content,
        )

        ButtonVariant.Secondary -> Button(
            onClick = onClick,
            modifier = modifier.height(48.dp),
            enabled = enabled,
            shape = shape,
            border = BorderStroke(1.dp, Line),
            colors = ButtonDefaults.buttonColors(
                containerColor = PanelSoft,
                contentColor = Paper,
                disabledContainerColor = PanelSoft.copy(alpha = 0.5f),
                disabledContentColor = Paper.copy(alpha = 0.5f),
            ),
            content = content,
        )

        ButtonVariant.Ghost -> TextButton(
            onClick = onClick,
            modifier = modifier.height(48.dp),
            enabled = enabled,
            shape = shape,
            colors = ButtonDefaults.textButtonColors(
                contentColor = Fog,
                disabledContentColor = Fog.copy(alpha = 0.4f),
            ),
            content = content,
        )
    }
}

/** Green / amber / grey pill (components/StatusBadge.jsx). */
@Composable
fun StatusBadge(status: String?, modifier: Modifier = Modifier) {
    val known = status == "Scanned" || status == "Exported"
    val color = when (status) {
        "Scanned" -> Beam
        "Exported" -> SignalGreen
        else -> Fog
    }
    Text(
        text = status ?: "Pending",
        color = color,
        fontSize = 12.sp,
        fontWeight = FontWeight.Medium,
        fontFamily = DataFont,
        modifier = modifier
            .clip(CircleShape)
            .background(if (known) color.copy(alpha = 0.15f) else PanelSoft)
            .border(1.dp, if (known) color.copy(alpha = 0.3f) else Line, CircleShape)
            .padding(horizontal = 10.dp, vertical = 4.dp),
    )
}

@Composable
fun EmptyState(icon: ImageVector, title: String, message: String? = null, modifier: Modifier = Modifier) {
    Column(
        modifier = modifier
            .fillMaxWidth()
            .padding(vertical = 40.dp, horizontal = 16.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
    ) {
        Icon(icon, contentDescription = null, tint = Line, modifier = Modifier.size(32.dp))
        Spacer(Modifier.height(12.dp))
        Text(title, color = Paper, fontSize = 14.sp, fontWeight = FontWeight.Medium, textAlign = TextAlign.Center)
        if (message != null) {
            Spacer(Modifier.height(4.dp))
            Text(message, color = Fog, fontSize = 12.sp, textAlign = TextAlign.Center)
        }
    }
}

@Composable
fun SectionTitle(text: String, modifier: Modifier = Modifier) {
    Text(
        text = text.uppercase(),
        color = Paper,
        fontSize = 14.sp,
        fontWeight = FontWeight.SemiBold,
        letterSpacing = 0.5.sp,
        modifier = modifier.padding(bottom = 8.dp),
    )
}

/** Page title row: optional icon, big title, muted subtitle, optional trailing action. */
@Composable
fun ScreenHeader(
    title: String,
    subtitle: String,
    icon: ImageVector? = null,
    subtitleMono: Boolean = false,
    trailing: @Composable (() -> Unit)? = null,
) {
    Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.Top) {
        Column(Modifier.weight(1f)) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                if (icon != null) {
                    Icon(icon, contentDescription = null, tint = Beam, modifier = Modifier.size(26.dp))
                    Spacer(Modifier.width(8.dp))
                }
                Text(title, color = Paper, fontSize = 24.sp, fontWeight = FontWeight.Bold)
            }
            Spacer(Modifier.height(4.dp))
            Text(
                subtitle,
                color = Fog,
                fontSize = 14.sp,
                fontFamily = if (subtitleMono) DataFont else null,
            )
        }
        if (trailing != null) trailing()
    }
}

/** One scanned item row (components/ScanLogItem.jsx). */
@Composable
fun ScanLogItem(
    primary: String,
    secondary: String?,
    time: String?,
    shape: Shape,
    showDivider: Boolean,
) {
    Column(
        Modifier
            .fillMaxWidth()
            .clip(shape)
            .background(PanelBg)
    ) {
        Row(
            Modifier
                .fillMaxWidth()
                .padding(horizontal = 16.dp, vertical = 12.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Icon(Icons.Default.CheckCircle, contentDescription = null, tint = SignalGreen, modifier = Modifier.size(20.dp))
            Spacer(Modifier.width(12.dp))
            Column(Modifier.weight(1f)) {
                Text(primary, color = Paper, fontSize = 14.sp, fontFamily = DataFont, maxLines = 1, overflow = TextOverflow.Ellipsis)
                if (!secondary.isNullOrBlank()) {
                    Text(secondary, color = Fog, fontSize = 12.sp, maxLines = 1, overflow = TextOverflow.Ellipsis)
                }
            }
            if (!time.isNullOrBlank()) {
                Spacer(Modifier.width(8.dp))
                Text(time, color = Fog, fontSize = 12.sp, fontFamily = DataFont)
            }
        }
        if (showDivider) {
            Box(
                Modifier
                    .padding(horizontal = 16.dp)
                    .fillMaxWidth()
                    .height(1.dp)
                    .background(Line)
            )
        }
    }
}

/** Adds a top-level screen block with the standard 24dp gap below it. */
fun LazyListScope.block(content: @Composable () -> Unit) {
    item { Box(Modifier.padding(bottom = 24.dp)) { content() } }
}

/**
 * Emits a list of scan rows as one visual group (or an empty state).
 * Rows are lazy, so a truck with hundreds of cabinets stays smooth.
 * Index-based on purpose: the same serial can legitimately appear twice in a list.
 */
fun LazyListScope.scanListGroup(
    items: List<ScanItem>,
    emptyIcon: ImageVector,
    emptyTitle: String,
    emptyMessage: String,
    showTime: Boolean = false,
) {
    if (items.isEmpty()) {
        item {
            Panel(padding = PaddingValues(0.dp)) {
                EmptyState(icon = emptyIcon, title = emptyTitle, message = emptyMessage)
            }
        }
        return
    }
    itemsIndexed(items) { index, item ->
        val first = index == 0
        val last = index == items.lastIndex
        val shape = RoundedCornerShape(
            topStart = if (first) 12.dp else 0.dp,
            topEnd = if (first) 12.dp else 0.dp,
            bottomStart = if (last) 12.dp else 0.dp,
            bottomEnd = if (last) 12.dp else 0.dp,
        )
        ScanLogItem(
            primary = item.fgSerialNo,
            secondary = item.modelName,
            time = if (showTime) TimeFormat.formatTime(item.time) else null,
            shape = shape,
            showDivider = !last,
        )
    }
}
