package com.reviewapp.android.data.repository

import org.junit.Assert.assertEquals
import org.junit.Test

// The review list's "Filters (n)" button counts like the web's countReviewFilters
class ReviewFilterTest {

    @Test
    fun default_countsNothing() = assertEquals(0, ReviewFilter().activeCount)

    @Test
    fun sortOrder_countsOnce() = assertEquals(1, ReviewFilter(sortBy = "score_desc").activeCount)

    @Test
    fun scoreRange_countsOnceWhicheverEndMoved() {
        assertEquals(1, ReviewFilter(minScore = 3.0).activeCount)
        assertEquals(1, ReviewFilter(maxScore = 8.5).activeCount)
        assertEquals(1, ReviewFilter(minScore = 3.0, maxScore = 8.5).activeCount)
    }

    @Test
    fun everything_countsThree() =
        assertEquals(3, ReviewFilter(sortBy = "created_asc", minScore = 2.0, maxScore = 9.0, writtenOnly = true).activeCount)
}
