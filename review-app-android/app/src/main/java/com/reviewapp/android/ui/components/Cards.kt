package com.reviewapp.android.ui.components

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.MaterialTheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Shape
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import com.reviewapp.android.ui.theme.AppTheme

/**
 * The app's card (the web's `Paper` cards): the paper surface, a hairline border and the medium radius, with a
 * soft warm shadow in light mode and none in dark mode, where the lighter tone already lifts it off the page.
 * Clickable when [onClick] is given.
 */
@Composable
fun AppCard(
    modifier: Modifier = Modifier,
    onClick: (() -> Unit)? = null,
    /** Another fill, e.g. a status tint; the paper tone by default. */
    containerColor: Color = MaterialTheme.colorScheme.surfaceContainerLow,
    /** The outline; the theme's border tone by default, null for none. */
    border: BorderStroke? = BorderStroke(1.dp, AppTheme.extendedColors.border),
    shape: Shape = MaterialTheme.shapes.medium,
    /** Extra lift (a dragged tile); its shadow is tinted like the resting one. */
    elevation: Dp = 0.dp,
    interactionSource: MutableInteractionSource? = null,
    content: @Composable ColumnScope.() -> Unit,
) {
    val x = AppTheme.extendedColors
    val lift = if (x.isDark) elevation else elevation + 2.dp
    val shadowed = if (lift > 0.dp) {
        modifier.shadow(lift, shape, clip = false, ambientColor = x.shadow.copy(alpha = 0.10f), spotColor = x.shadow.copy(alpha = 0.16f))
    } else {
        modifier
    }
    val colors = CardDefaults.cardColors(containerColor = containerColor)
    val flat = CardDefaults.cardElevation(defaultElevation = 0.dp, pressedElevation = 0.dp)
    if (onClick != null) {
        Card(onClick, shadowed, shape = shape, colors = colors, elevation = flat, border = border, interactionSource = interactionSource, content = content)
    } else {
        Card(shadowed, shape = shape, colors = colors, elevation = flat, border = border, content = content)
    }
}
