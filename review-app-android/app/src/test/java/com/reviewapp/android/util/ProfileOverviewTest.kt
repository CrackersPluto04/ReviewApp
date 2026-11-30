package com.reviewapp.android.util

import com.reviewapp.android.domain.model.Achievement
import com.reviewapp.android.domain.model.AchievementTier
import com.reviewapp.android.domain.model.AchievementTierInfo
import com.reviewapp.android.domain.model.MediaType
import com.reviewapp.android.domain.model.ProfileReview
import com.reviewapp.android.domain.model.Visibility
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

class ProfileOverviewTest {

    private fun achievement(title: String, unlocked: Int) = Achievement(
        groupCode = title.uppercase(),
        title = title,
        iconKey = title.lowercase(),
        categories = emptySet(),
        currentProgress = unlocked,
        tiers = AchievementTier.entries.mapIndexed { i, tier -> AchievementTierInfo(tier, "", i + 1, i < unlocked) },
    )

    private var nextId = 1
    private fun review(
        score: Double,
        type: MediaType = MediaType.Movie,
        text: String? = null,
        pros: String? = null,
        cons: String? = null,
    ) = ProfileReview(
        id = nextId++, mediaTitle = "T", posterUrl = null, mediaType = type, externalApiId = "x$nextId",
        score = score, reviewText = text, pros = pros, cons = cons, createdAt = "2026-11-30", updatedAt = "2026-11-30",
        visibility = Visibility.Public, isOwner = true, replyCount = 0,
    )

    @Test
    fun topAchievements_mostTiersFirstThenTitle_withoutUnearnedAndAtMostFour() {
        val list = listOf(
            achievement("Zeta", 1), achievement("alpha", 1), achievement("Gold", 3), achievement("None", 0),
            achievement("Silver", 2), achievement("Beta", 1),
        )

        assertEquals(listOf("Gold", "Silver", "alpha", "Beta"), ProfileOverview.topAchievements(list).map { it.title })
    }

    @Test
    fun statsOf_countsLikeTheBackend() {
        val stats = ProfileOverview.statsOf(
            listOf(
                review(1.0, text = "x"),
                review(1.5, MediaType.Series, pros = " "),
                review(7.5, MediaType.Music, cons = "too long"),
                review(10.0),
            ),
            collectionCount = 3, unlockedTierCount = 5, tierCount = 48,
        )

        assertEquals(4, stats.reviewCount)
        // Blank pros don't make a review written
        assertEquals(2, stats.writtenReviewCount)
        assertEquals(2, stats.movieReviewCount)
        assertEquals(1, stats.seriesReviewCount)
        assertEquals(1, stats.musicReviewCount)
        // 1 and 1.5 share the first bucket, 10 is the last
        assertEquals(listOf(2, 0, 0, 0, 0, 0, 1, 0, 0, 1), stats.scoreDistribution)
        assertEquals(3, stats.collectionCount)
        assertEquals(5, stats.unlockedTierCount)
        assertEquals(48, stats.tierCount)
    }

    @Test
    fun statsOf_roundsTheAverageHalfToEvenLikeCSharp() {
        fun average(vararg scores: Double) = ProfileOverview.statsOf(scores.map { review(it) }, 0, 0, 0).averageScore!!

        // 6.25 -> 6.2 and 6.35 -> 6.4: a midpoint goes to the even digit (C#'s Math.Round on decimals)
        assertEquals(6.2, average(6.0, 6.5, 6.0, 6.5), 0.0)
        assertEquals(6.4, average(6.5, 6.5, 6.5, 6.5, 6.5, 6.0, 6.0, 6.0, 6.0, 7.0), 0.0)
        assertEquals(7.3, average(7.0, 7.5, 7.5), 0.0)
    }

    @Test
    fun statsOf_withoutReviews() {
        val stats = ProfileOverview.statsOf(emptyList(), collectionCount = 1, unlockedTierCount = 0, tierCount = 0)

        assertEquals(0, stats.reviewCount)
        assertNull(stats.averageScore)
        assertEquals(List(10) { 0 }, stats.scoreDistribution)
        assertEquals(1, stats.collectionCount)
    }

    @Test
    fun barFraction_isTheShareOfTheFullestBucket() {
        val distribution = listOf(0, 2, 0, 4, 0, 0, 0, 0, 0, 1)

        assertEquals(1f, ProfileOverview.barFraction(4, distribution))
        assertEquals(0.5f, ProfileOverview.barFraction(2, distribution))
        assertEquals(0f, ProfileOverview.barFraction(0, distribution))
        assertEquals(0f, ProfileOverview.barFraction(0, List(10) { 0 }))
    }
}
