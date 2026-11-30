package com.reviewapp.android.util

import com.reviewapp.android.domain.model.Achievement
import com.reviewapp.android.domain.model.MediaType
import com.reviewapp.android.domain.model.ProfileReview
import com.reviewapp.android.domain.model.UserStats
import java.math.BigDecimal
import java.math.RoundingMode

/**
 * The rules of the profile's Overview tab, mirroring the web's `OverviewTab` and the backend's
 * `UserService.GetUserStatsAsync` (pure, unit-tested).
 */
object ProfileOverview {
    /** Titles in the "Top rated" and Favourites rows (the web's full row of five). */
    const val ROW_SIZE = 5

    /** Reviews in the "Recent reviews" block. */
    const val RECENT_COUNT = 3

    /** Achievements in the "Top achievements" card. */
    const val ACHIEVEMENT_COUNT = 4

    /** The highest earned achievements: most tiers first, then by title; nothing earned is left out. */
    fun topAchievements(achievements: List<Achievement>): List<Achievement> =
        achievements
            .filter { it.unlockedCount > 0 }
            .sortedWith(compareByDescending<Achievement> { it.unlockedCount }.thenBy(String.CASE_INSENSITIVE_ORDER) { it.title })
            .take(ACHIEVEMENT_COUNT)

    /**
     * The stats of the owner's own content, from the offline copy: the same counting as the backend (every own
     * review, written = any text, pros or cons, a score's bucket is its whole part, the average rounded half to
     * even like C#'s `Math.Round`). The tier counts aren't in the copy, so the caller passes them.
     */
    fun statsOf(reviews: List<ProfileReview>, collectionCount: Int, unlockedTierCount: Int, tierCount: Int): UserStats {
        val distribution = IntArray(10)
        reviews.forEach { distribution[kotlin.math.floor(it.score).toInt().coerceIn(1, 10) - 1]++ }
        val average = if (reviews.isEmpty()) null else reviews
            .fold(BigDecimal.ZERO) { sum, r -> sum + BigDecimal(r.score.toString()) }
            .divide(BigDecimal(reviews.size), 10, RoundingMode.HALF_EVEN)
            .setScale(1, RoundingMode.HALF_EVEN)
            .toDouble()
        return UserStats(
            reviewCount = reviews.size,
            writtenReviewCount = reviews.count { r -> listOf(r.reviewText, r.pros, r.cons).any { !it.isNullOrBlank() } },
            averageScore = average,
            movieReviewCount = reviews.count { it.mediaType == MediaType.Movie },
            seriesReviewCount = reviews.count { it.mediaType == MediaType.Series },
            musicReviewCount = reviews.count { it.mediaType == MediaType.Music },
            scoreDistribution = distribution.toList(),
            collectionCount = collectionCount,
            unlockedTierCount = unlockedTierCount,
            tierCount = tierCount,
        )
    }

    /** A bar's share of the chart's height: its count against the fullest bucket (0 for an empty bucket). */
    fun barFraction(count: Int, distribution: List<Int>): Float {
        val highest = distribution.maxOrNull() ?: 0
        return if (count <= 0 || highest <= 0) 0f else count.toFloat() / highest
    }
}
