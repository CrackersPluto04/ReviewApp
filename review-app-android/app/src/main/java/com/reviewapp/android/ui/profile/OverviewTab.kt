package com.reviewapp.android.ui.profile

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.IntrinsicSize
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.lazy.LazyListScope
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.CollectionsBookmark
import androidx.compose.material.icons.outlined.EmojiEvents
import androidx.compose.material.icons.outlined.Movie
import androidx.compose.material.icons.outlined.MusicNote
import androidx.compose.material.icons.outlined.RateReview
import androidx.compose.material.icons.outlined.StarOutline
import androidx.compose.material.icons.outlined.Tv
import androidx.compose.material3.Button
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.RectangleShape
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.reviewapp.android.data.repository.ReviewFilter
import com.reviewapp.android.domain.model.FeedReview
import com.reviewapp.android.domain.model.Media
import com.reviewapp.android.domain.model.MediaType
import com.reviewapp.android.domain.model.ProfileReview
import com.reviewapp.android.domain.model.ScoreStats
import com.reviewapp.android.domain.model.UserStats
import com.reviewapp.android.ui.achievements.AchievementIcon
import com.reviewapp.android.ui.achievements.TierMedals
import com.reviewapp.android.ui.components.AppCard
import com.reviewapp.android.ui.components.ErrorState
import com.reviewapp.android.ui.components.EmptyState
import com.reviewapp.android.ui.components.FeedReviewCard
import com.reviewapp.android.ui.components.LimitFontScale
import com.reviewapp.android.ui.components.MediaPosterCard
import com.reviewapp.android.ui.components.MediaPosterCardSkeleton
import com.reviewapp.android.ui.components.Poster
import com.reviewapp.android.ui.components.ReviewCardSkeleton
import com.reviewapp.android.ui.components.ScoreBadge
import com.reviewapp.android.ui.components.SectionTitle
import com.reviewapp.android.ui.components.loadingSemantics
import com.reviewapp.android.ui.components.posterAspect
import com.reviewapp.android.ui.components.shimmer
import com.reviewapp.android.ui.theme.AppTheme
import com.reviewapp.android.ui.theme.color
import com.reviewapp.android.util.ProfileOverview
import com.reviewapp.android.util.pluralize
import com.reviewapp.android.util.scoreTier

/** Width of the tiles in the Overview's "Top rated" and Favourites rows (the Home rows' size). */
private val ROW_TILE_WIDTH = 150.dp

/** Height of the fullest bar of the score distribution. */
private val CHART_HEIGHT = 120.dp

/** Where the Overview tab leads: the other tabs, the titles, the reviews and the Favourites collection. */
class OverviewActions(
    val onSelectTab: (ProfileTab) -> Unit,
    /** Opens the Reviews tab with a filter ("See all" of a review block). */
    val onOpenReviews: (ReviewFilter) -> Unit,
    val onOpenMedia: (MediaType, String) -> Unit,
    val onOpenReview: (Int) -> Unit,
    val onOpenCollection: (Int) -> Unit,
    /** The owner's way out of an empty profile: the Movies tab. */
    val onOpenDiscover: () -> Unit,
    val onNeedStats: (Media) -> Unit,
    val onRetry: (OverviewSection) -> Unit,
    val onRetryAchievements: () -> Unit,
)

/**
 * The Overview tab's rows (the web's `OverviewTab`): the numbers as four tiles leading to their tabs, how the user
 * scores (distribution and media types), the top achievements, the five highest-scored titles, the newest reviews
 * and the first titles of the Favourites. Each block loads, fails and retries on its own, and the title rows and
 * the reviews are left out when there is nothing to show (no visible reviews, an empty or hidden Favourites).
 */
fun LazyListScope.overviewItems(
    state: ProfileUiState,
    scoreStats: Map<String, ScoreStats>,
    actions: OverviewActions,
) {
    val overview = state.overview
    val stats = overview.stats
    item(key = "overview-stats") {
        when {
            stats.isInitialLoading -> StatsSkeleton()
            stats.data == null && stats.error != null -> ErrorState(stats.error, { actions.onRetry(OverviewSection.Stats) })
            stats.data != null -> StatsGrid(stats.data, actions.onSelectTab)
        }
    }
    item(key = "overview-ratings") {
        when {
            stats.isInitialLoading -> Box(
                Modifier.padding(horizontal = 16.dp).fillMaxWidth().height(300.dp).shimmer(MaterialTheme.shapes.medium).loadingSemantics(),
            )
            stats.data != null -> RatingsCard(stats.data, onFindSomething = actions.onOpenDiscover.takeIf { state.isOwner })
        }
    }
    item(key = "overview-achievements") {
        AchievementHighlights(state.achievements, actions)
    }

    val topRated = overview.topRated
    if (topRated.isLoading || topRated.error != null || !topRated.data.isNullOrEmpty()) {
        item(key = "overview-top-rated") {
            OverviewSectionBlock("Top rated", onSeeAll = { actions.onOpenReviews(ReviewFilter(sortBy = ProfileViewModel.TOP_RATED_SORT)) }) {
                when {
                    topRated.isInitialLoading -> TileSkeletons()
                    topRated.data == null && topRated.error != null ->
                        ErrorState(topRated.error, { actions.onRetry(OverviewSection.TopRated) })
                    else -> LazyRow(
                        contentPadding = PaddingValues(horizontal = 16.dp),
                        horizontalArrangement = Arrangement.spacedBy(12.dp),
                    ) {
                        items(topRated.data.orEmpty(), key = { it.id }) { review ->
                            RatedTile(review, onClick = { actions.onOpenMedia(review.mediaType, review.externalApiId) })
                        }
                    }
                }
            }
        }
    }

    val recent = overview.recent
    if (recent.isLoading || recent.error != null || !recent.data.isNullOrEmpty()) {
        item(key = "overview-recent") {
            OverviewSectionBlock("Recent reviews", onSeeAll = { actions.onOpenReviews(ReviewFilter()) }) {
                when {
                    recent.isInitialLoading -> Column(
                        Modifier.padding(horizontal = 16.dp).loadingSemantics(),
                        verticalArrangement = Arrangement.spacedBy(12.dp),
                    ) {
                        repeat(ProfileOverview.RECENT_COUNT) { ReviewCardSkeleton() }
                    }
                    recent.data == null && recent.error != null ->
                        ErrorState(recent.error, { actions.onRetry(OverviewSection.Recent) })
                    else -> Column(Modifier.padding(horizontal = 16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                        val username = state.profile?.username.orEmpty()
                        recent.data.orEmpty().forEach { review ->
                            FeedReviewCard(
                                review = review.toFeedReview(username),
                                onClick = { actions.onOpenReview(review.id) },
                                onOpenMedia = { actions.onOpenMedia(review.mediaType, review.externalApiId) },
                                onOpenProfile = {},
                                showAuthor = false,
                            )
                        }
                    }
                }
            }
        }
    }

    val favourites = overview.favourites
    if (favourites.isLoading || favourites.error != null || !favourites.data?.items.isNullOrEmpty()) {
        item(key = "overview-favourites") {
            val collectionId = favourites.data?.collectionId
            OverviewSectionBlock("Favourites", onSeeAll = collectionId?.let { id -> { actions.onOpenCollection(id) } }) {
                when {
                    favourites.isInitialLoading -> TileSkeletons()
                    favourites.data == null && favourites.error != null ->
                        ErrorState(favourites.error, { actions.onRetry(OverviewSection.Favourites) })
                    else -> LazyRow(
                        contentPadding = PaddingValues(horizontal = 16.dp),
                        horizontalArrangement = Arrangement.spacedBy(12.dp),
                    ) {
                        items(favourites.data?.items.orEmpty(), key = { it.key }) { media ->
                            MediaPosterCard(
                                media = media,
                                stats = scoreStats[media.key],
                                onNeedStats = actions.onNeedStats,
                                onClick = { actions.onOpenMedia(it.mediaType, it.externalApiId) },
                                modifier = Modifier.width(ROW_TILE_WIDTH),
                            )
                        }
                    }
                }
            }
        }
    }
}

/** A profile review as the feed card shows it; the profile's lists carry the media instead of the author. */
private fun ProfileReview.toFeedReview(username: String) = FeedReview(
    id = id,
    username = username,
    profilePictureUrl = null,
    mediaTitle = mediaTitle,
    posterUrl = posterUrl,
    mediaType = mediaType,
    externalApiId = externalApiId,
    score = score,
    reviewText = reviewText,
    pros = pros,
    cons = cons,
    createdAt = createdAt,
    replyCount = replyCount,
)

/** A titled block of the Overview with an optional "See all" to the place that has the whole list. */
@Composable
private fun OverviewSectionBlock(title: String, onSeeAll: (() -> Unit)?, content: @Composable () -> Unit) {
    Column(Modifier.padding(top = 12.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
        SectionTitle(title, Modifier.padding(start = 16.dp, end = 4.dp).heightIn(min = 48.dp)) {
            onSeeAll?.let { TextButton(onClick = it) { Text("See all") } }
        }
        content()
    }
}

/**
 * Reviews, average score, collections and achievements, two tiles per row; three of them open their tab. From
 * 1.3x font size each tile gets a row of its own, because a label like "Achievements" no longer fits half the
 * width and would break mid-word.
 */
@Composable
private fun StatsGrid(stats: UserStats, onSelectTab: (ProfileTab) -> Unit) {
    val tiles: List<@Composable (Modifier) -> Unit> = listOf(
        { modifier ->
            StatTile(
                icon = Icons.Outlined.RateReview,
                label = "Reviews",
                detail = "${stats.writtenReviewCount} with written text",
                onClick = { onSelectTab(ProfileTab.Reviews) },
                modifier = modifier,
            ) { StatNumber(stats.reviewCount.toString()) }
        },
        { modifier ->
            StatTile(
                icon = Icons.Outlined.StarOutline,
                label = "Average score",
                detail = if (stats.averageScore != null) "Across ${pluralize(stats.reviewCount, "review")}" else "No reviews yet",
                onClick = null,
                modifier = modifier,
            ) {
                if (stats.averageScore != null) ScoreBadge(stats.averageScore) else StatNumber("–")
            }
        },
        { modifier ->
            StatTile(
                icon = Icons.Outlined.CollectionsBookmark,
                label = "Collections",
                detail = null,
                onClick = { onSelectTab(ProfileTab.Collections) },
                modifier = modifier,
            ) { StatNumber(stats.collectionCount.toString()) }
        },
        { modifier ->
            StatTile(
                icon = Icons.Outlined.EmojiEvents,
                label = "Achievements",
                detail = "Tiers earned",
                onClick = { onSelectTab(ProfileTab.Achievements) },
                modifier = modifier,
            ) {
                // The total isn't known when the numbers come from the offline copy alone
                if (stats.tierCount > 0) {
                    Row(verticalAlignment = Alignment.Bottom) {
                        StatNumber(stats.unlockedTierCount.toString())
                        Text(
                            " / ${stats.tierCount}",
                            style = MaterialTheme.typography.bodyLarge,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                            modifier = Modifier.padding(bottom = 4.dp),
                        )
                    }
                } else {
                    StatNumber("–")
                }
            }
        },
    )
    val perRow = if (LocalDensity.current.fontScale >= 1.3f) 1 else 2
    Column(Modifier.padding(horizontal = 16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
        tiles.chunked(perRow).forEach { row ->
            // Tiles of a row share the taller one's height
            Row(Modifier.height(IntrinsicSize.Min), horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                row.forEach { tile -> tile(Modifier.weight(1f).fillMaxHeight()) }
            }
        }
    }
}

/** One number of the grid: an icon and label, the value, an optional detail line. */
@Composable
private fun StatTile(
    icon: ImageVector,
    label: String,
    detail: String?,
    onClick: (() -> Unit)?,
    modifier: Modifier = Modifier,
    value: @Composable () -> Unit,
) {
    AppCard(modifier.semantics(mergeDescendants = true) {}, onClick = onClick) {
        Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Icon(icon, contentDescription = null, tint = MaterialTheme.colorScheme.onSurfaceVariant, modifier = Modifier.size(18.dp))
                Spacer(Modifier.width(6.dp))
                Text(
                    label,
                    style = MaterialTheme.typography.labelLarge,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                )
            }
            Box(Modifier.heightIn(min = 40.dp), contentAlignment = Alignment.CenterStart) { value() }
            detail?.let { Text(it, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant) }
        }
    }
}

/** A large number in the UI font (the display font is for headings). */
@Composable
private fun StatNumber(text: String) {
    Text(text, style = MaterialTheme.typography.titleLarge.copy(fontSize = 28.sp, lineHeight = 34.sp), fontWeight = FontWeight.Bold)
}

/** The grid's skeleton: four tiles. */
@Composable
private fun StatsSkeleton() {
    Column(Modifier.padding(horizontal = 16.dp).loadingSemantics(), verticalArrangement = Arrangement.spacedBy(12.dp)) {
        repeat(2) {
            Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                repeat(2) { Box(Modifier.weight(1f).height(112.dp).shimmer(MaterialTheme.shapes.medium)) }
            }
        }
    }
}

/**
 * How the user scores: one bar per whole score (with its half point) in the score's tier color, and the split of
 * the reviews between movies, series and music. Each bar and row is read out as one sentence ("Score 7: 3
 * reviews"), so TalkBack gives the same numbers the chart shows. Without reviews it is an empty state, with a
 * way to discover titles for the owner ([onFindSomething]).
 */
@Composable
private fun RatingsCard(stats: UserStats, onFindSomething: (() -> Unit)?) {
    AppCard(Modifier.fillMaxWidth().padding(horizontal = 16.dp)) {
        if (stats.reviewCount == 0) {
            EmptyState(
                "No ratings to show yet. The score distribution and reviewed media appear after the first review.",
                icon = Icons.Outlined.StarOutline,
                action = onFindSomething?.let { { Button(onClick = it) { Text("Find something to review") } } },
            )
            return@AppCard
        }
        Column(Modifier.padding(16.dp)) {
            CardHeading("Score distribution")
            Spacer(Modifier.height(12.dp))
            // The labels sit in fixed narrow columns, so they are capped instead of being cut off at large font sizes
            LimitFontScale(1.3f) {
                Row(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalAlignment = Alignment.Bottom) {
                    stats.scoreDistribution.forEachIndexed { index, count ->
                        ScoreBar(score = index + 1, count = count, fraction = ProfileOverview.barFraction(count, stats.scoreDistribution), Modifier.weight(1f))
                    }
                }
            }
            Spacer(Modifier.height(24.dp))
            CardHeading("Reviewed media")
            Spacer(Modifier.height(12.dp))
            Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                MediaShareRow(Icons.Outlined.Movie, "Movies", stats.movieReviewCount, stats.reviewCount, MaterialTheme.colorScheme.primary)
                MediaShareRow(Icons.Outlined.Tv, "Series", stats.seriesReviewCount, stats.reviewCount, MaterialTheme.colorScheme.secondary)
                MediaShareRow(Icons.Outlined.MusicNote, "Music", stats.musicReviewCount, stats.reviewCount, AppTheme.extendedColors.premium)
            }
        }
    }
}

/** A heading inside an Overview card. */
@Composable
private fun CardHeading(text: String, modifier: Modifier = Modifier) {
    Text(text, style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.SemiBold, modifier = modifier.semantics { heading() })
}

/** One bar of the distribution: its count above, the bar, the score below; an empty score is a thin baseline. */
@Composable
private fun ScoreBar(score: Int, count: Int, fraction: Float, modifier: Modifier = Modifier) {
    val barHeight: Dp = if (count > 0) (CHART_HEIGHT * fraction).coerceAtLeast(8.dp) else 3.dp
    val color = if (count > 0) scoreTier(score.toDouble()).color().copy(alpha = 0.85f) else AppTheme.extendedColors.border
    Column(
        modifier.clearAndSetSemantics { contentDescription = "Score $score: ${pluralize(count, "review")}" },
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.spacedBy(4.dp),
    ) {
        Text(
            if (count > 0) count.toString() else "",
            style = MaterialTheme.typography.labelSmall,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
            maxLines = 1,
        )
        Box(Modifier.fillMaxWidth().height(barHeight).background(color, MaterialTheme.shapes.extraSmall))
        Text(score.toString(), style = MaterialTheme.typography.labelMedium, fontWeight = FontWeight.SemiBold, maxLines = 1)
    }
}

/** A media type's share of the reviews as a filled track with its count. */
@Composable
private fun MediaShareRow(icon: ImageVector, label: String, count: Int, total: Int, color: Color) {
    Row(
        Modifier.fillMaxWidth().clearAndSetSemantics { contentDescription = "$label: ${pluralize(count, "review")}" },
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Icon(icon, contentDescription = null, tint = MaterialTheme.colorScheme.onSurfaceVariant, modifier = Modifier.size(20.dp))
        Spacer(Modifier.width(10.dp))
        Text(label, style = MaterialTheme.typography.bodyMedium, fontWeight = FontWeight.SemiBold, modifier = Modifier.widthIn(min = 56.dp))
        Spacer(Modifier.width(8.dp))
        Box(Modifier.weight(1f).height(10.dp).clip(CircleShape).background(AppTheme.extendedColors.surfaceSand)) {
            if (total > 0 && count > 0) {
                Box(Modifier.fillMaxWidth(count.toFloat() / total).fillMaxHeight().clip(CircleShape).background(color))
            }
        }
        Text(
            count.toString(),
            style = MaterialTheme.typography.bodyMedium,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
            textAlign = TextAlign.End,
            modifier = Modifier.widthIn(min = 32.dp),
        )
    }
}

/** The user's highest earned achievements with their medals, from the same load as the Achievements tab. */
@Composable
private fun AchievementHighlights(achievements: AchievementsState, actions: OverviewActions) {
    AppCard(Modifier.fillMaxWidth().padding(horizontal = 16.dp)) {
        Column(Modifier.padding(start = 16.dp, end = 4.dp, top = 4.dp, bottom = 16.dp)) {
            Row(Modifier.heightIn(min = 48.dp), verticalAlignment = Alignment.CenterVertically) {
                CardHeading("Top achievements", Modifier.weight(1f))
                TextButton(onClick = { actions.onSelectTab(ProfileTab.Achievements) }) { Text("See all") }
            }
            Column(Modifier.padding(end = 12.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                val top = ProfileOverview.topAchievements(achievements.items)
                when {
                    achievements.items.isEmpty() && (achievements.isLoading || !achievements.loaded && achievements.error == null) ->
                        Column(Modifier.loadingSemantics(), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                            repeat(ProfileOverview.ACHIEVEMENT_COUNT) {
                                Box(Modifier.fillMaxWidth().height(64.dp).shimmer(MaterialTheme.shapes.medium))
                            }
                        }
                    achievements.items.isEmpty() && achievements.error != null ->
                        ErrorState(achievements.error, actions.onRetryAchievements)
                    top.isEmpty() -> Text(
                        "No achievements earned yet.",
                        style = MaterialTheme.typography.bodyMedium,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                    )
                    else -> top.forEach { achievement ->
                        Row(
                            Modifier
                                .fillMaxWidth()
                                .clip(MaterialTheme.shapes.medium)
                                .background(MaterialTheme.colorScheme.surfaceContainerHighest)
                                .padding(10.dp)
                                .semantics(mergeDescendants = true) {},
                            verticalAlignment = Alignment.CenterVertically,
                        ) {
                            AchievementIcon(achievement.iconKey, locked = false, modifier = Modifier.size(44.dp))
                            Spacer(Modifier.width(12.dp))
                            Text(
                                achievement.title,
                                style = MaterialTheme.typography.bodyLarge,
                                fontWeight = FontWeight.SemiBold,
                                modifier = Modifier.weight(1f),
                            )
                            TierMedals(achievement)
                        }
                    }
                }
            }
        }
    }
}

/** A title the user scored highly: the poster, the title and the user's own score (not the community's). */
@Composable
private fun RatedTile(review: ProfileReview, onClick: () -> Unit) {
    AppCard(Modifier.width(ROW_TILE_WIDTH), onClick = onClick) {
        Poster(
            review.posterUrl,
            review.mediaType,
            Modifier.fillMaxWidth().aspectRatio(posterAspect(review.mediaType)),
            shape = RectangleShape,
        )
        Column(Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            Text(
                review.mediaTitle,
                style = MaterialTheme.typography.titleSmall,
                fontWeight = FontWeight.Bold,
                maxLines = 2,
                minLines = 2,
                overflow = TextOverflow.Ellipsis,
            )
            ScoreBadge(review.score)
        }
    }
}

/** Skeletons in the shape of a row of tiles. */
@Composable
private fun TileSkeletons() {
    Row(Modifier.padding(horizontal = 16.dp).loadingSemantics(), horizontalArrangement = Arrangement.spacedBy(12.dp)) {
        repeat(3) { MediaPosterCardSkeleton(Modifier.width(ROW_TILE_WIDTH)) }
    }
}
