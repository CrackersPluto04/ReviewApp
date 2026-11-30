package com.reviewapp.android.ui.theme

import org.junit.Assert.assertEquals
import org.junit.Assume.assumeTrue
import org.junit.Test
import java.io.File

/**
 * The Android palette mirrors the web's `review-app/src/theme/palette.ts`, the source of truth: every hex value
 * of its `LIGHT`, `DARK` and `TIER_COLORS` must be the same here. Skipped when the web project isn't next to this
 * one (the test runs from the `app` module directory).
 */
class PaletteParityTest {

    private val webPalette = File("../../review-app/src/theme/palette.ts")

    @Test
    fun lightPalette_matchesWeb() = assertParity("LIGHT", LightPalette)

    @Test
    fun darkPalette_matchesWeb() = assertParity("DARK", DarkPalette)

    @Test
    fun tierColors_matchWeb() {
        val web = hexValues(block("TIER_COLORS"))
        assertEquals(mapOf("Bronze" to TierPalette.BRONZE, "Silver" to TierPalette.SILVER, "Gold" to TierPalette.GOLD).mapValues { hex(it.value) }, web)
    }

    private fun assertParity(name: String, palette: ModePalette) {
        val web = hexValues(block(name))
        val android = flatten(palette)
        assertEquals("keys of $name", web.keys, android.keys)
        for ((key, value) in web) assertEquals("$name.$key", value, android[key])
    }

    /** The text of `export const <name> ... = { ... }` in the web file, up to its unindented closing brace. */
    private fun block(name: String): String {
        assumeTrue("web palette not found at ${webPalette.absolutePath}", webPalette.isFile)
        val text = webPalette.readText()
        val start = text.indexOf("export const $name")
        check(start >= 0) { "$name not found in palette.ts" }
        return text.substring(start, text.indexOf("\n}", start))
    }

    /**
     * The hex values of a block keyed by their path: `surface.page`, `primary.main`, or `Bronze` at the top
     * level. A `key: {` line opens a group, a line with `}` closes it; one-line groups are handled per line.
     */
    private fun hexValues(block: String): Map<String, String> {
        val result = linkedMapOf<String, String>()
        var group: String? = null
        val entry = Regex("""(\w+): '#([0-9A-Fa-f]{6})'""")
        for (line in block.lines().drop(1)) {
            val oneLineGroup = Regex("""^\s*(\w+): \{(.*)}""").find(line)
            when {
                oneLineGroup != null -> entry.findAll(oneLineGroup.groupValues[2]).forEach {
                    result["${oneLineGroup.groupValues[1]}.${it.groupValues[1]}"] = it.groupValues[2].uppercase()
                }
                Regex("""^\s*(\w+): \{\s*$""").find(line) != null -> group = Regex("""(\w+):""").find(line)!!.groupValues[1]
                line.trim().startsWith("}") -> group = null
                else -> entry.find(line)?.let {
                    result[listOfNotNull(group, it.groupValues[1]).joinToString(".")] = it.groupValues[2].uppercase()
                }
            }
        }
        return result
    }

    private fun flatten(p: ModePalette): Map<String, String> {
        val map = linkedMapOf<String, String>()
        with(p.surface) {
            listOf("page" to page, "paper" to paper, "raised" to raised, "sunken" to sunken, "sand" to sand, "border" to border)
                .forEach { (k, v) -> map["surface.$k"] = hex(v) }
        }
        map["text.primary"] = hex(p.text.primary)
        map["text.secondary"] = hex(p.text.secondary)
        map["text.disabled"] = hex(p.text.disabled)
        listOf(
            "primary" to p.primary, "secondary" to p.secondary, "success" to p.success, "warning" to p.warning,
            "error" to p.error, "info" to p.info, "premium" to p.premium,
        ).forEach { (name, a) ->
            map["$name.main"] = hex(a.main)
            map["$name.light"] = hex(a.light)
            map["$name.dark"] = hex(a.dark)
            map["$name.contrastText"] = hex(a.contrastText)
        }
        return map
    }

    private fun hex(argb: Long) = "%06X".format(argb and 0xFFFFFF)
}
