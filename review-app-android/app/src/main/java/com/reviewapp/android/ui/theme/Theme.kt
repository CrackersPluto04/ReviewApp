package com.reviewapp.android.ui.theme

import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.ColorScheme
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Shapes
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.ReadOnlyComposable
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp
import com.reviewapp.android.domain.model.AchievementTier
import com.reviewapp.android.util.ScoreTier

/**
 * Builds the complete Material 3 color scheme of one mode from the [ModePalette], so no role falls back to
 * Material's baseline purple. The roles the web palette names map directly (accents, page, text, borders);
 * the rest are derived from the same tones:
 * - `*Container` / `on*Container`: [ModePalette.containerOf] / [ModePalette.onContainerOf]; `tertiary` is the
 *   info accent.
 * - `background` / `surface`: the page. The surface container levels follow the web's layers: `Lowest` the most
 *   recessed-or-bright end, `Low` and `Container` = paper (cards, sheets, the navigation bar, menus), `High` =
 *   raised (dialogs), `Highest` = the input fill (sunken in light mode, sand in dark mode, where lighter means
 *   higher).
 * - `outline` = [ModePalette.outline], `outlineVariant` = the border tone, `inverse*` = the other mode's tones
 *   (snackbars, the unlock banner).
 */
internal fun colorSchemeOf(p: ModePalette): ColorScheme {
    val other = if (p.isDark) LightPalette else DarkPalette
    val s = p.surface
    val base = if (p.isDark) darkColorScheme() else lightColorScheme()
    return base.copy(
        primary = Color(p.primary.main),
        onPrimary = Color(p.primary.contrastText),
        primaryContainer = Color(p.containerOf(p.primary)),
        onPrimaryContainer = Color(p.onContainerOf(p.primary)),
        inversePrimary = Color(other.primary.main),
        secondary = Color(p.secondary.main),
        onSecondary = Color(p.secondary.contrastText),
        secondaryContainer = Color(p.containerOf(p.secondary)),
        onSecondaryContainer = Color(p.onContainerOf(p.secondary)),
        tertiary = Color(p.info.main),
        onTertiary = Color(p.info.contrastText),
        tertiaryContainer = Color(p.containerOf(p.info)),
        onTertiaryContainer = Color(p.onContainerOf(p.info)),
        background = Color(s.page),
        onBackground = Color(p.text.primary),
        surface = Color(s.page),
        onSurface = Color(p.text.primary),
        surfaceVariant = Color(s.sunken),
        onSurfaceVariant = Color(p.text.secondary),
        surfaceTint = Color(p.primary.main),
        inverseSurface = Color(if (p.isDark) other.surface.sunken else other.surface.raised),
        inverseOnSurface = Color(other.text.primary),
        error = Color(p.error.main),
        onError = Color(p.error.contrastText),
        errorContainer = Color(p.containerOf(p.error)),
        onErrorContainer = Color(p.onContainerOf(p.error)),
        outline = Color(p.outline),
        outlineVariant = Color(s.border),
        scrim = Color(0xFF14110F),
        surfaceBright = Color(if (p.isDark) s.sand else s.raised),
        surfaceDim = Color(s.sunken),
        surfaceContainerLowest = Color(if (p.isDark) s.sunken else s.raised),
        surfaceContainerLow = Color(s.paper),
        surfaceContainer = Color(s.paper),
        surfaceContainerHigh = Color(s.raised),
        surfaceContainerHighest = Color(if (p.isDark) s.sand else s.sunken),
    )
}

/** Colors Material 3 has no slot for: the status accents beyond error, Premium gold, the medals and the web's extra surface tones. */
@Immutable
data class ExtendedColors(
    /** Whether these are the dark theme's colors (dark mode lifts surfaces by tone, light mode by soft shadows). */
    val isDark: Boolean,
    val success: Color,
    val onSuccess: Color,
    val successContainer: Color,
    val onSuccessContainer: Color,
    val warning: Color,
    val onWarning: Color,
    val warningContainer: Color,
    val onWarningContainer: Color,
    val info: Color,
    val infoContainer: Color,
    val onInfoContainer: Color,
    /** The pale error tint of the cons box and error banners (the same as the color scheme's `errorContainer`). */
    val errorContainer: Color,
    val onErrorContainer: Color,
    /** Premium gold for fills, borders and icons. */
    val premium: Color,
    /** Text and icons on a [premium] fill. */
    val onPremium: Color,
    /** The shade of Premium gold that is readable as text on the surfaces (gold itself is too light on cream). */
    val premiumText: Color,
    /** The filled heart of the Favourites collection; the web uses its error color for it. */
    val favourite: Color,
    val tierBronze: Color,
    val tierSilver: Color,
    val tierGold: Color,
    /** The web's paper tone: cards and sheets. */
    val surfacePaper: Color,
    /** The web's sunken tone: recessed areas. */
    val surfaceSunken: Color,
    /** The web's sand tone: skeletons and placeholders. */
    val surfaceSand: Color,
    /** The border of cards and dividers (the same as the color scheme's `outlineVariant`). */
    val border: Color,
    /** The color shadows are tinted with: warm brown in light mode, black in dark mode. */
    val shadow: Color,
)

internal fun extendedColorsOf(p: ModePalette) = ExtendedColors(
    isDark = p.isDark,
    success =Color(p.success.main),
    onSuccess = Color(p.success.contrastText),
    successContainer = Color(p.containerOf(p.success)),
    onSuccessContainer = Color(p.onContainerOf(p.success)),
    warning = Color(p.warning.main),
    onWarning = Color(p.warning.contrastText),
    warningContainer = Color(p.containerOf(p.warning)),
    onWarningContainer = Color(p.onContainerOf(p.warning)),
    info = Color(p.info.main),
    infoContainer = Color(p.containerOf(p.info)),
    onInfoContainer = Color(p.onContainerOf(p.info)),
    errorContainer = Color(p.containerOf(p.error)),
    onErrorContainer = Color(p.onContainerOf(p.error)),
    premium = Color(p.premium.main),
    onPremium = Color(p.premium.contrastText),
    premiumText = Color(p.premiumText),
    favourite = Color(p.error.main),
    tierBronze = Color(TierPalette.BRONZE),
    tierSilver = Color(TierPalette.SILVER),
    tierGold = Color(TierPalette.GOLD),
    surfacePaper = Color(p.surface.paper),
    surfaceSunken = Color(p.surface.sunken),
    surfaceSand = Color(p.surface.sand),
    border = Color(p.surface.border),
    shadow = Color(p.shadow),
)

private val LightExtendedColors = extendedColorsOf(LightPalette)
private val DarkExtendedColors = extendedColorsOf(DarkPalette)
private val LightColorScheme = colorSchemeOf(LightPalette)
private val DarkColorScheme = colorSchemeOf(DarkPalette)

private val LocalExtendedColors = staticCompositionLocalOf { LightExtendedColors }

/**
 * The corner radii of the web's `RADIUS` scale: `extraSmall` 8 (text fields, menus, snackbars), `small` a pill
 * (chips, badges, status chips: chips are pills on the web), `medium` 14 (cards), `large` 20 (hero and feature
 * areas), `extraLarge` 24 (dialogs, the top of bottom sheets). Buttons are pills by Material's own default.
 */
val AppShapes = Shapes(
    extraSmall = RoundedCornerShape(8.dp),
    small = CircleShape,
    medium = RoundedCornerShape(14.dp),
    large = RoundedCornerShape(20.dp),
    extraLarge = RoundedCornerShape(24.dp),
)

/** Access point for the theme values that [MaterialTheme] does not carry. */
object AppTheme {
    /** The [ExtendedColors] of the current (light or dark) theme. */
    val extendedColors: ExtendedColors
        @Composable @ReadOnlyComposable get() = LocalExtendedColors.current
}

/** The tier colors of the web's `ScoreBadge`: success, warning and error. */
@Composable
@ReadOnlyComposable
fun ScoreTier.color(): Color = when (this) {
    ScoreTier.Great -> AppTheme.extendedColors.success
    ScoreTier.Mixed -> AppTheme.extendedColors.warning
    ScoreTier.Poor -> MaterialTheme.colorScheme.error
}

/** Text on a filled [color] chip of the tier (the poster cards' score chip). */
@Composable
@ReadOnlyComposable
fun ScoreTier.onColor(): Color = when (this) {
    ScoreTier.Great -> AppTheme.extendedColors.onSuccess
    ScoreTier.Mixed -> AppTheme.extendedColors.onWarning
    ScoreTier.Poor -> MaterialTheme.colorScheme.onError
}

/** The medal color of an achievement tier (the web's `TIER_COLORS`), the same in both modes. */
val AchievementTier.color: Color
    @Composable @ReadOnlyComposable get() = when (this) {
        AchievementTier.Bronze -> AppTheme.extendedColors.tierBronze
        AchievementTier.Silver -> AppTheme.extendedColors.tierSilver
        AchievementTier.Gold -> AppTheme.extendedColors.tierGold
    }

/**
 * The app's theme: the brand palette (never the wallpaper's dynamic color, so the app keeps the web's identity)
 * in its light or dark variant, with the [AppShapes], the [Typography] and the [ExtendedColors]. [darkTheme] is
 * resolved by the caller from the user's theme setting, so "system" has already been mapped to a boolean.
 */
@Composable
fun ReviewAppTheme(
    darkTheme: Boolean,
    content: @Composable () -> Unit,
) {
    CompositionLocalProvider(LocalExtendedColors provides if (darkTheme) DarkExtendedColors else LightExtendedColors) {
        MaterialTheme(
            colorScheme = if (darkTheme) DarkColorScheme else LightColorScheme,
            shapes = AppShapes,
            typography = Typography,
            content = content,
        )
    }
}
