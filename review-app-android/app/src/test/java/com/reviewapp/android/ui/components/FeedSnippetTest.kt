package com.reviewapp.android.ui.components

import org.junit.Assert.assertEquals
import org.junit.Test

// The home feed card's text follows the web's snippet: the text, else the pros, else the cons
class FeedSnippetTest {

    @Test
    fun reviewText_winsOverProsAndCons() = assertEquals("Great", feedSnippet("Great", "Cast", "Long"))

    @Test
    fun blankText_fallsBackToPros() = assertEquals("Pros: Cast", feedSnippet("  ", "Cast", "Long"))

    @Test
    fun noTextNorPros_fallsBackToCons() = assertEquals("Cons: Long", feedSnippet(null, "", "Long"))

    @Test
    fun nothingWritten_isEmpty() = assertEquals("", feedSnippet(null, null, " "))
}
