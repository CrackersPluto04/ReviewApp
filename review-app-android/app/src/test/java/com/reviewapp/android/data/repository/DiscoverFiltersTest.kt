package com.reviewapp.android.data.repository

import org.junit.Assert.assertEquals
import org.junit.Test

// The "Filters (n)" button counts like the web's countDiscoverFilters / countMusicFilters
class DiscoverFiltersTest {

    @Test
    fun tmdbDefaults_countNothing() = assertEquals(0, TmdbDiscoverFilters().activeCount)

    @Test
    fun tmdbFilters_countEachSetValueAndEachRuntimeEnd() {
        assertEquals(1, TmdbDiscoverFilters(sortBy = "vote_average.desc").activeCount)
        assertEquals(2, TmdbDiscoverFilters(genreId = "28", year = 2020).activeCount)
        assertEquals(2, TmdbDiscoverFilters(minRuntime = 90, maxRuntime = 120).activeCount)
        assertEquals(5, TmdbDiscoverFilters("title.asc", "28", 2020, 90, 120).activeCount)
    }

    @Test
    fun musicDefaults_countNothing() = assertEquals(0, MusicDiscoverFilters().activeCount)

    @Test
    fun musicFilters_countGenreMarketAndEachYearEnd() {
        assertEquals(1, MusicDiscoverFilters(genre = "rock").activeCount)
        assertEquals(1, MusicDiscoverFilters(market = "HU").activeCount)
        assertEquals(2, MusicDiscoverFilters(yearFrom = 1990, yearTo = 1999).activeCount)
    }
}
