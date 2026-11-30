package com.reviewapp.android.ui.theme

import androidx.compose.runtime.Composable
import androidx.compose.runtime.Stable
import androidx.compose.runtime.remember
import androidx.compose.ui.hapticfeedback.HapticFeedback
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.platform.LocalHapticFeedback

/**
 * The few haptic cues of the app, named by what happened rather than by the vibration: light and rare (a
 * favourite, a follow, picking up and dropping a tile). They go through the view's haptic feedback, so the
 * system's touch feedback setting switches them off.
 */
@Stable
class AppHaptics internal constructor(private val feedback: HapticFeedback) {
    /** Something was switched on or off (favourite, follow). */
    fun toggle(on: Boolean) = feedback.performHapticFeedback(if (on) HapticFeedbackType.ToggleOn else HapticFeedbackType.ToggleOff)

    /** A long press started something (a drag, a menu). */
    fun longPress() = feedback.performHapticFeedback(HapticFeedbackType.LongPress)

    /** A dragged item passed another one. */
    fun tick() = feedback.performHapticFeedback(HapticFeedbackType.SegmentFrequentTick)

    /** A dragged item was dropped. */
    fun drop() = feedback.performHapticFeedback(HapticFeedbackType.GestureEnd)
}

/** The [AppHaptics] of the current view. */
@Composable
fun rememberAppHaptics(): AppHaptics {
    val feedback = LocalHapticFeedback.current
    return remember(feedback) { AppHaptics(feedback) }
}
