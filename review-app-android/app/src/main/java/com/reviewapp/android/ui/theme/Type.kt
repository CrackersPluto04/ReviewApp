package com.reviewapp.android.ui.theme

import androidx.compose.material3.Typography
import androidx.compose.ui.text.ExperimentalTextApi
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.Font
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontVariation
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.sp
import com.reviewapp.android.R

/*
 * The web's fonts, bundled as variable TTFs in `res/font` (Google Fonts, SIL Open Font License; the license texts
 * are in `assets/licenses`), so they need no download and work offline. One `Font` per weight the app uses: each
 * sets the file's weight axis to that value (variable fonts work from API 26, the app's minimum).
 */

@OptIn(ExperimentalTextApi::class)
private fun variableWeight(resId: Int, weight: FontWeight) =
    Font(resId, weight = weight, variationSettings = FontVariation.Settings(FontVariation.weight(weight.weight)))

/** Plus Jakarta Sans, the interface font (the web's `FONT_BODY`). */
val JakartaSans = FontFamily(
    listOf(FontWeight.Normal, FontWeight.Medium, FontWeight.SemiBold, FontWeight.Bold, FontWeight.ExtraBold)
        .map { variableWeight(R.font.plus_jakarta_sans, it) },
)

/**
 * Fraunces, the display font (the web's `FONT_DISPLAY`): only for the wordmark, the titles of the top-level
 * screens, the media title in the details hero, the profile username and the login screen, which use the
 * `display*` / `headline*` styles.
 */
val Fraunces = FontFamily(
    listOf(FontWeight.Medium, FontWeight.SemiBold, FontWeight.Bold).map { variableWeight(R.font.fraunces, it) },
)

private val Base = Typography()

private fun TextStyle.body(weight: FontWeight = FontWeight.Normal) = copy(fontFamily = JakartaSans, fontWeight = weight)
private fun TextStyle.display(weight: FontWeight = FontWeight.SemiBold) =
    copy(fontFamily = Fraunces, fontWeight = weight, letterSpacing = (-0.2).sp)

/**
 * The Material 3 type scale in the web's fonts: Fraunces for `display*` and `headline*` (page titles), Plus
 * Jakarta Sans with a slightly heavier hand for titles and labels, as the web's MUI theme does. The sizes stay
 * Material's, so the system font size scales them as usual.
 */
val Typography = Typography(
    displayLarge = Base.displayLarge.display(),
    displayMedium = Base.displayMedium.display(),
    displaySmall = Base.displaySmall.display(),
    headlineLarge = Base.headlineLarge.display(),
    headlineMedium = Base.headlineMedium.display(),
    headlineSmall = Base.headlineSmall.display(),
    titleLarge = Base.titleLarge.body(FontWeight.Bold).copy(letterSpacing = (-0.1).sp),
    titleMedium = Base.titleMedium.body(FontWeight.SemiBold),
    titleSmall = Base.titleSmall.body(FontWeight.SemiBold),
    bodyLarge = Base.bodyLarge.body(),
    bodyMedium = Base.bodyMedium.body(),
    bodySmall = Base.bodySmall.body(),
    labelLarge = Base.labelLarge.body(FontWeight.SemiBold),
    labelMedium = Base.labelMedium.body(FontWeight.SemiBold),
    labelSmall = Base.labelSmall.body(FontWeight.Medium),
)
