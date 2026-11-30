package com.reviewapp.android.ui.components

import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.composed
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Shape
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import com.reviewapp.android.ui.theme.AppTheme
import com.reviewapp.android.ui.theme.rememberReducedMotion

/*
 * Loading placeholders shaped like the content they stand for (the web's skeleton tiles), so a list doesn't jump
 * when it arrives. They are decorative: the group around them is announced once as "Loading"
 * ([loadingSemantics]).
 */

/**
 * Fills the element with the sand tone and pulses it gently. Under "Remove animations" it stays still, since an
 * infinite animation would otherwise never settle.
 */
fun Modifier.shimmer(shape: Shape? = null): Modifier = composed {
    val reduced = rememberReducedMotion()
    val alpha = if (reduced) {
        1f
    } else {
        val transition = rememberInfiniteTransition(label = "shimmer")
        val value by transition.animateFloat(
            initialValue = 1f,
            targetValue = 0.45f,
            animationSpec = infiniteRepeatable(tween(900, easing = LinearEasing), RepeatMode.Reverse),
            label = "shimmer-alpha",
        )
        value
    }
    val clipped = if (shape != null) clip(shape) else this
    clipped
        .graphicsLayer { this.alpha = alpha }
        .background(AppTheme.extendedColors.surfaceSand)
}

/** Marks a group of skeletons as one "Loading" for TalkBack. */
fun Modifier.loadingSemantics(): Modifier = semantics(mergeDescendants = true) { contentDescription = "Loading" }

/** One line of placeholder text; a null [width] fills the row. */
@Composable
fun SkeletonLine(width: Dp?, modifier: Modifier = Modifier, height: Dp = 14.dp) {
    val sized = if (width != null) modifier.width(width) else modifier.fillMaxWidth()
    Box(sized.height(height).shimmer(MaterialTheme.shapes.extraSmall))
}

/** A carousel tile: a 2:3 poster and two lines of title, [width] wide. */
@Composable
fun PosterTileSkeleton(modifier: Modifier = Modifier, width: Dp = 120.dp) {
    Column(modifier.width(width), verticalArrangement = Arrangement.spacedBy(6.dp)) {
        Box(Modifier.fillMaxWidth().aspectRatio(2f / 3f).shimmer(MaterialTheme.shapes.medium))
        SkeletonLine(width * 0.85f)
        SkeletonLine(width * 0.5f)
    }
}

/** A review card: avatar, name and date, the score, then three lines of text. */
@Composable
fun ReviewCardSkeleton(modifier: Modifier = Modifier) {
    AppCard(modifier.fillMaxWidth()) {
        Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
            Row {
                Box(Modifier.size(40.dp).shimmer(CircleShape))
                Spacer(Modifier.width(12.dp))
                Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    SkeletonLine(120.dp)
                    SkeletonLine(80.dp, height = 12.dp)
                }
                Box(Modifier.size(width = 64.dp, height = 28.dp).shimmer(MaterialTheme.shapes.small))
            }
            SkeletonLine(null)
            SkeletonLine(null)
            SkeletonLine(180.dp)
        }
    }
}

/** A card with a square icon and two lines (a collection, an achievement). */
@Composable
fun ListCardSkeleton(modifier: Modifier = Modifier) {
    AppCard(modifier.fillMaxWidth()) {
        Row(Modifier.padding(16.dp), verticalAlignment = Alignment.CenterVertically) {
            Box(Modifier.size(48.dp).shimmer(MaterialTheme.shapes.medium))
            Spacer(Modifier.width(16.dp))
            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                SkeletonLine(160.dp)
                SkeletonLine(100.dp, height = 12.dp)
            }
        }
    }
}

/** A list row: an avatar or icon and two lines. */
@Composable
fun ListRowSkeleton(modifier: Modifier = Modifier) {
    Row(modifier.fillMaxWidth().padding(horizontal = 16.dp, vertical = 12.dp)) {
        Box(Modifier.size(40.dp).shimmer(CircleShape))
        Spacer(Modifier.width(16.dp))
        Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
            SkeletonLine(160.dp)
            SkeletonLine(100.dp, height = 12.dp)
        }
    }
}
