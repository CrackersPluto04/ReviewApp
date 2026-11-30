package com.reviewapp.android.ui.theme

import android.provider.Settings
import androidx.compose.animation.core.FiniteAnimationSpec
import androidx.compose.animation.core.FastOutSlowInEasing
import androidx.compose.animation.core.Spring
import androidx.compose.animation.core.spring
import androidx.compose.animation.core.tween
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.platform.LocalContext

/**
 * The app's motion values, so every transition has the same pace (the web's short 150-250 ms transitions).
 * Springs for things that move (lifted tiles, sheets), tweens for fades. Compose scales every duration with the
 * system's animator duration scale, so "Remove animations" already shortens these; [rememberReducedMotion]
 * covers the animations that would otherwise loop or stay half-way (the skeleton shimmer, shared elements).
 */
object Motion {
    /** Hover-like feedback and small state changes. */
    const val SHORT_MS = 150

    /** Expanding content, fades between states. */
    const val MEDIUM_MS = 250

    /** Screen transitions. */
    const val LONG_MS = 350

    /** A fade or color change. */
    fun <T> fade(durationMs: Int = MEDIUM_MS): FiniteAnimationSpec<T> = tween(durationMs, easing = FastOutSlowInEasing)

    /** Movement without bounce: offsets, sizes, screen slides. */
    fun <T> move(): FiniteAnimationSpec<T> = spring(dampingRatio = Spring.DampingRatioNoBouncy, stiffness = Spring.StiffnessMediumLow)

    /** Movement with a slight settle: a lifted tile, a toggled heart. */
    fun <T> bouncy(): FiniteAnimationSpec<T> = spring(dampingRatio = Spring.DampingRatioLowBouncy, stiffness = Spring.StiffnessMedium)
}

/**
 * True when the user switched animations off ("Remove animations" sets the animator duration scale to 0); read
 * once per composition entry. Looping or decorative animations check it and show their resting state instead.
 */
@Composable
fun rememberReducedMotion(): Boolean {
    val resolver = LocalContext.current.contentResolver
    return remember(resolver) {
        Settings.Global.getFloat(resolver, Settings.Global.ANIMATOR_DURATION_SCALE, 1f) == 0f
    }
}
