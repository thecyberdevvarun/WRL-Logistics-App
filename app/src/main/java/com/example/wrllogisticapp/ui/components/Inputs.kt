package com.example.wrllogisticapp.ui.components

import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.animation.core.animateFloat
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.QrCodeScanner
import androidx.compose.material3.Icon
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.focus.onFocusChanged
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.input.key.Key
import androidx.compose.ui.input.key.KeyEventType
import androidx.compose.ui.input.key.key
import androidx.compose.ui.input.key.onPreviewKeyEvent
import androidx.compose.ui.input.key.type
import androidx.compose.ui.text.SpanStyle
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.buildAnnotatedString
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardCapitalization
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.withStyle
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.wrllogisticapp.ui.theme.Beam
import com.example.wrllogisticapp.ui.theme.DataFont
import com.example.wrllogisticapp.ui.theme.Fog
import com.example.wrllogisticapp.ui.theme.Line
import com.example.wrllogisticapp.ui.theme.PanelBg
import com.example.wrllogisticapp.ui.theme.Paper
import com.example.wrllogisticapp.ui.theme.SignalGreen
import com.example.wrllogisticapp.ui.theme.SignalRed
import com.example.wrllogisticapp.viewmodel.Flash

@Composable
fun FieldLabel(label: String, required: Boolean = false) {
    Text(
        text = buildAnnotatedString {
            append(label.uppercase())
            if (required) withStyle(SpanStyle(color = SignalRed)) { append(" *") }
        },
        color = Fog,
        fontSize = 12.sp,
        fontWeight = FontWeight.Medium,
        letterSpacing = 0.6.sp,
        modifier = Modifier.padding(bottom = 6.dp),
    )
}

/** Standard labelled text input (components/TextField.jsx). */
@Composable
fun AppTextField(
    label: String,
    value: String,
    onValueChange: (String) -> Unit,
    modifier: Modifier = Modifier,
    placeholder: String = "",
    required: Boolean = false,
    keyboardType: KeyboardType = KeyboardType.Text,
    capitalization: KeyboardCapitalization = KeyboardCapitalization.None,
    imeAction: ImeAction = ImeAction.Next,
    onDone: (() -> Unit)? = null,
) {
    var focused by remember { mutableStateOf(false) }
    val shape = RoundedCornerShape(8.dp)
    Column(modifier) {
        FieldLabel(label, required)
        BasicTextField(
            value = value,
            onValueChange = onValueChange,
            singleLine = true,
            textStyle = TextStyle(color = Paper, fontSize = 14.sp),
            cursorBrush = SolidColor(Beam),
            keyboardOptions = KeyboardOptions(
                capitalization = capitalization,
                keyboardType = keyboardType,
                imeAction = imeAction,
            ),
            keyboardActions = if (onDone != null) KeyboardActions(onDone = { onDone() }) else KeyboardActions.Default,
            modifier = Modifier
                .fillMaxWidth()
                .height(48.dp)
                .onFocusChanged { focused = it.isFocused }
                .clip(shape)
                .background(PanelBg)
                .border(1.dp, if (focused) Beam else Line, shape),
            decorationBox = { inner ->
                Box(Modifier.fillMaxSize().padding(horizontal = 12.dp), contentAlignment = Alignment.CenterStart) {
                    if (value.isEmpty()) {
                        Text(placeholder, color = Fog.copy(alpha = 0.5f), fontSize = 14.sp, maxLines = 1)
                    }
                    inner()
                }
            },
        )
    }
}

/**
 * The barcode field (components/ScanInput.jsx).
 *
 * Works with handheld/keyboard-wedge scanners: they type the code and send Enter, which submits.
 * Also submits on the on-screen keyboard's Done key. Shows the amber laser sweep while focused
 * and flashes green/red after a scan.
 */
@Composable
fun ScanInput(
    label: String,
    value: String,
    onValueChange: (String) -> Unit,
    onSubmit: () -> Unit,
    focusRequester: FocusRequester,
    modifier: Modifier = Modifier,
    placeholder: String = "Scan barcode...",
    flash: Flash? = null,
) {
    var focused by remember { mutableStateOf(false) }
    val shape = RoundedCornerShape(8.dp)
    val borderColor by animateColorAsState(
        targetValue = when {
            flash == Flash.Success -> SignalGreen
            flash == Flash.Error -> SignalRed
            focused -> Beam
            else -> Line
        },
        animationSpec = tween(150),
        label = "scanBorder",
    )
    val borderWidth = if (flash != null) 2.dp else 1.dp
    val textStyle = TextStyle(color = Paper, fontFamily = DataFont, fontSize = 16.sp)

    Column(modifier) {
        FieldLabel(label)
        Box(
            Modifier
                .fillMaxWidth()
                .height(56.dp)
                .clip(shape)
                .background(PanelBg)
                .border(borderWidth, borderColor, shape)
        ) {
            Row(
                Modifier.fillMaxSize().padding(horizontal = 12.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                Icon(Icons.Default.QrCodeScanner, contentDescription = null, tint = Fog, modifier = Modifier.size(20.dp))
                BasicTextField(
                    value = value,
                    onValueChange = onValueChange,
                    singleLine = true,
                    textStyle = textStyle,
                    cursorBrush = SolidColor(Beam),
                    keyboardOptions = KeyboardOptions(imeAction = ImeAction.Done),
                    keyboardActions = KeyboardActions(onDone = { onSubmit() }),
                    modifier = Modifier
                        .weight(1f)
                        .focusRequester(focusRequester)
                        .onFocusChanged { focused = it.isFocused }
                        .onPreviewKeyEvent { event ->
                            // Hardware scanners terminate the code with Enter.
                            if (event.key == Key.Enter || event.key == Key.NumPadEnter) {
                                if (event.type == KeyEventType.KeyDown) onSubmit()
                                true
                            } else {
                                false
                            }
                        },
                    decorationBox = { inner ->
                        Box(contentAlignment = Alignment.CenterStart) {
                            if (value.isEmpty()) {
                                Text(placeholder, color = Fog.copy(alpha = 0.6f), fontFamily = DataFont, fontSize = 16.sp, maxLines = 1)
                            }
                            inner()
                        }
                    },
                )
            }
            if (focused) ScanSweep(Modifier.matchParentSize())
        }
    }
}

/** Amber beam that sweeps across the field, echoing a handheld scanner (index.css `scan-sweep`). */
@Composable
private fun ScanSweep(modifier: Modifier = Modifier) {
    val transition = rememberInfiniteTransition(label = "scanSweep")
    val progress by transition.animateFloat(
        initialValue = 0f,
        targetValue = 1f,
        animationSpec = infiniteRepeatable(animation = tween(durationMillis = 1700, easing = LinearEasing)),
        label = "scanSweepProgress",
    )
    Canvas(modifier) {
        val beamWidth = size.width * 0.35f
        val x = -beamWidth + (size.width + beamWidth) * progress
        drawRect(
            brush = Brush.horizontalGradient(
                colors = listOf(Color.Transparent, Beam.copy(alpha = 0.45f), Color.Transparent),
                startX = x,
                endX = x + beamWidth,
            ),
            topLeft = Offset(x, 0f),
            size = Size(beamWidth, size.height),
        )
    }
}
