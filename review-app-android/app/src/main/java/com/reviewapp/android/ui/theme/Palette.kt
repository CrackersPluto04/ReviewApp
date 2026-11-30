package com.reviewapp.android.ui.theme

import kotlin.math.pow
import kotlin.math.roundToInt

/*
 * The app's named design values, mirrored from the web app's `review-app/src/theme/palette.ts`, which is the
 * source of truth: the warm cream light theme, the slightly warm charcoal dark theme, the terracotta primary and
 * the muted sage secondary. Every value is an opaque ARGB `Long`, so the pure color math below and the JVM tests
 * (`PaletteContrastTest`, `PaletteParityTest`, which compares the values with the web file) need no Compose.
 * `Theme.kt` turns them into the Material 3 color scheme and the `ExtendedColors`.
 */

/** The page and surface tones of one mode, from the page itself to the most raised surface. */
data class SurfaceTones(
    /** The page background (screens, top bars). */
    val page: Long,
    /** Cards, sheets and the navigation bar. */
    val paper: Long,
    /** Dialogs and other surfaces one step above [paper]. */
    val raised: Long,
    /** Recessed areas: input fills, the hero's lower part, filter panels. */
    val sunken: Long,
    /** A deeper recessed tone: skeletons, placeholders, selected rows. */
    val sand: Long,
    /** Borders of cards and inputs, dividers. */
    val border: Long,
)

/** The text tones of one mode. */
data class TextTones(val primary: Long, val secondary: Long, val disabled: Long)

/**
 * One accent in the web's shades: [main] for fills and accent text, [light] / [dark] for the lighter and darker
 * variant, and [contrastText] for text and icons on [main].
 */
data class AccentShades(val main: Long, val light: Long, val dark: Long, val contrastText: Long)

/** Everything that differs between the light and the dark theme. */
data class ModePalette(
    val isDark: Boolean,
    val surface: SurfaceTones,
    val text: TextTones,
    val primary: AccentShades,
    val secondary: AccentShades,
    val success: AccentShades,
    val warning: AccentShades,
    val error: AccentShades,
    val info: AccentShades,
    /** Premium gold: [AccentShades.main] for fills and icons; [premiumText] is its shade readable as text. */
    val premium: AccentShades,
    /** The color shadows are tinted with (the web's `shadowRgb`). */
    val shadow: Long,
) {
    /** The shade of Premium gold that reads as text on this mode's surfaces (the web's `premiumText`). */
    val premiumText: Long get() = if (isDark) premium.light else premium.dark

    /** The text / icon color on an accent's container tint ([containerOf]): the darker shade in light mode, the lighter one in dark mode. */
    fun onContainerOf(accent: AccentShades): Long = if (isDark) accent.light else accent.dark

    /**
     * The pale container tint of an accent: its [AccentShades.main] blended into the page. Material 3 has
     * container roles the web palette has no value for, so they are derived from the same hue; the share is
     * larger in dark mode, where a faint tint would vanish in the charcoal.
     */
    fun containerOf(accent: AccentShades): Long = blendArgb(accent.main, surface.page, if (isDark) 0.28 else 0.16)

    /**
     * The outline of inputs and outlined buttons. The web uses [SurfaceTones.border] for those, but Material 3
     * draws text field and button outlines with this role, which needs 3:1 against the page and the input fill
     * (WCAG non-text contrast); the disabled text tone alone misses it in light mode, so it leans towards the
     * secondary text.
     */
    val outline: Long get() = blendArgb(text.secondary, text.disabled, 0.4)
}

/** The light theme: warm ivory / cream surfaces, a dark warm brown-grey text. */
val LightPalette = ModePalette(
    isDark = false,
    surface = SurfaceTones(
        page = 0xFFFBF6EC,
        paper = 0xFFFFFBF4,
        raised = 0xFFFFFCF7,
        sunken = 0xFFF3EADB,
        sand = 0xFFEADFCB,
        border = 0xFFE2D5BF,
    ),
    text = TextTones(primary = 0xFF2B241E, secondary = 0xFF6B5F54, disabled = 0xFFA39684),
    primary = AccentShades(main = 0xFFA64A28, light = 0xFFC2643F, dark = 0xFF82381C, contrastText = 0xFFFFF8F2),
    secondary = AccentShades(main = 0xFF44705F, light = 0xFF5F8C7C, dark = 0xFF2F5145, contrastText = 0xFFF4FBF8),
    success = AccentShades(main = 0xFF37713F, light = 0xFF529058, dark = 0xFF27532D, contrastText = 0xFFF3FAF4),
    warning = AccentShades(main = 0xFF8E5508, light = 0xFFAE7020, dark = 0xFF6B3F05, contrastText = 0xFFFFF8EC),
    error = AccentShades(main = 0xFFB23A32, light = 0xFFC95A50, dark = 0xFF8A2A24, contrastText = 0xFFFFF6F4),
    info = AccentShades(main = 0xFF3B6A8C, light = 0xFF5986A6, dark = 0xFF2A4E68, contrastText = 0xFFF3F8FC),
    premium = AccentShades(main = 0xFFD4AF37, light = 0xFFE2C25A, dark = 0xFF7F6410, contrastText = 0xFF2B241E),
    shadow = 0xFF4A341E,
)

/** The dark theme: layered, slightly warm charcoal greys, an off-white text. */
val DarkPalette = ModePalette(
    isDark = true,
    surface = SurfaceTones(
        page = 0xFF1D1B19,
        paper = 0xFF262321,
        raised = 0xFF2F2B28,
        sunken = 0xFF191715,
        sand = 0xFF38342F,
        border = 0xFF3F3A35,
    ),
    text = TextTones(primary = 0xFFEDE8E1, secondary = 0xFFA9A198, disabled = 0xFF6F6860),
    primary = AccentShades(main = 0xFFE68A64, light = 0xFFF0A887, dark = 0xFFC96A45, contrastText = 0xFF2A1A12),
    secondary = AccentShades(main = 0xFF8DBBAB, light = 0xFFAED2C5, dark = 0xFF6A9A8A, contrastText = 0xFF14211D),
    success = AccentShades(main = 0xFF7CC48A, light = 0xFF9DD5A8, dark = 0xFF5BA56A, contrastText = 0xFF122016),
    warning = AccentShades(main = 0xFFE3AE57, light = 0xFFECC37E, dark = 0xFFC79035, contrastText = 0xFF241A08),
    error = AccentShades(main = 0xFFEE8A7F, light = 0xFFF4A9A0, dark = 0xFFD4675C, contrastText = 0xFF2A1210),
    info = AccentShades(main = 0xFF86B6D6, light = 0xFFA7CBE3, dark = 0xFF6497B9, contrastText = 0xFF0F1C26),
    premium = AccentShades(main = 0xFFD4AF37, light = 0xFFE2C25A, dark = 0xFFA8891F, contrastText = 0xFF1D1B19),
    shadow = 0xFF000000,
)

/** The medal colors of the achievement tiers (the web's `TIER_COLORS`); the same in both modes. */
object TierPalette {
    const val BRONZE = 0xFFCD7F32
    const val SILVER = 0xFF7A90AE
    const val GOLD = 0xFFD4AF37
}

/**
 * Blends [foreground] over [background] with [amount] (0 = background, 1 = foreground) per sRGB channel, like a
 * translucent fill would; both are opaque ARGB values and so is the result.
 */
fun blendArgb(foreground: Long, background: Long, amount: Double): Long {
    fun channel(shift: Int): Long {
        val f = (foreground shr shift) and 0xFF
        val b = (background shr shift) and 0xFF
        return (b + (f - b) * amount).roundToInt().toLong().coerceIn(0, 255)
    }
    return (0xFFL shl 24) or (channel(16) shl 16) or (channel(8) shl 8) or channel(0)
}

/** The WCAG relative luminance of an opaque ARGB color. */
fun relativeLuminance(argb: Long): Double {
    fun linear(shift: Int): Double {
        val c = ((argb shr shift) and 0xFF) / 255.0
        return if (c <= 0.03928) c / 12.92 else ((c + 0.055) / 1.055).pow(2.4)
    }
    return 0.2126 * linear(16) + 0.7152 * linear(8) + 0.0722 * linear(0)
}

/** The WCAG contrast ratio of two opaque ARGB colors, 1 to 21 (4.5 = AA for normal text, 3 = AA for large text and UI parts). */
fun contrastRatio(a: Long, b: Long): Double {
    val la = relativeLuminance(a)
    val lb = relativeLuminance(b)
    return (maxOf(la, lb) + 0.05) / (minOf(la, lb) + 0.05)
}
