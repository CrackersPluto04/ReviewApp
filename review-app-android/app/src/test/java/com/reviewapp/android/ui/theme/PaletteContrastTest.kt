package com.reviewapp.android.ui.theme

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

/**
 * WCAG AA contrast of the palette in both modes, the pairs of the web's `tests/theme/palette.test.ts` plus the
 * Material 3 roles Android derives from it (containers, outline, the input fill).
 */
class PaletteContrastTest {

    private val palettes = listOf("light" to LightPalette, "dark" to DarkPalette)

    /** The surfaces text sits on: the page, cards, dialogs, recessed areas and the input fill (sand in dark mode). */
    private fun ModePalette.backgrounds() =
        listOfNotNull(surface.page, surface.paper, surface.raised, surface.sunken, surface.sand.takeIf { isDark })

    private fun ModePalette.accents() =
        listOf("primary" to primary, "secondary" to secondary, "success" to success, "warning" to warning, "error" to error, "info" to info)

    private fun assertContrast(what: String, a: Long, b: Long, minimum: Double) {
        val ratio = contrastRatio(a, b)
        assertTrue("$what: ${"%.2f".format(ratio)} < $minimum", ratio >= minimum)
    }

    @Test
    fun bodyAndSecondaryText_areReadableOnEverySurface() {
        for ((mode, p) in palettes) for (bg in p.backgrounds()) {
            assertContrast("$mode text on ${hex(bg)}", p.text.primary, bg, AA)
            assertContrast("$mode secondary text on ${hex(bg)}", p.text.secondary, bg, AA)
        }
    }

    @Test
    fun accents_areReadableAsTextAndAsFills() {
        for ((mode, p) in palettes) for ((name, accent) in p.accents()) {
            for (bg in listOf(p.surface.page, p.surface.paper, p.surface.raised, p.surface.sunken))
                assertContrast("$mode $name on ${hex(bg)}", accent.main, bg, AA)
            assertContrast("$mode text on $name", accent.contrastText, accent.main, AA)
        }
    }

    @Test
    fun derivedContainers_keepTheirTextReadable() {
        for ((mode, p) in palettes) for ((name, accent) in p.accents())
            assertContrast("$mode on-$name-container", p.onContainerOf(accent), p.containerOf(accent), AA)
    }

    @Test
    fun goldText_isReadableOnEverySurface() {
        for ((mode, p) in palettes) {
            for (bg in p.backgrounds()) assertContrast("$mode gold text on ${hex(bg)}", p.premiumText, bg, AA)
            assertContrast("$mode text on gold", p.premium.contrastText, p.premium.main, AA)
        }
    }

    @Test
    fun outline_meetsNonTextContrastOnPageAndInputFill() {
        for ((mode, p) in palettes) {
            val inputFill = if (p.isDark) p.surface.sand else p.surface.sunken
            for (bg in listOf(p.surface.page, p.surface.paper, inputFill)) assertContrast("$mode outline on ${hex(bg)}", p.outline, bg, UI)
        }
    }

    @Test
    fun noSurfaceIsPureWhiteOrBlack() {
        for ((_, p) in palettes) {
            val s = p.surface
            for (bg in listOf(s.page, s.paper, s.raised, s.sunken, s.sand, s.border)) {
                assertFalse(bg == 0xFFFFFFFF)
                assertFalse(bg == 0xFF000000)
            }
        }
    }

    @Test
    fun colorMath_matchesKnownValues() {
        assertEquals(21.0, contrastRatio(0xFF000000, 0xFFFFFFFF), 0.01)
        assertEquals(1.0, contrastRatio(0xFFA64A28, 0xFFA64A28), 0.0)
        assertEquals(0xFF808080, blendArgb(0xFFFFFFFF, 0xFF000000, 0.5))
        assertEquals(0xFFFFFFFF, blendArgb(0xFFFFFFFF, 0xFF000000, 1.0))
        assertEquals(0xFF000000, blendArgb(0xFFFFFFFF, 0xFF000000, 0.0))
    }

    private fun hex(argb: Long) = "#%06X".format(argb and 0xFFFFFF)

    private companion object {
        /** WCAG AA for normal text. */
        const val AA = 4.5

        /** WCAG AA for user interface parts (outlines of inputs and buttons). */
        const val UI = 3.0
    }
}
