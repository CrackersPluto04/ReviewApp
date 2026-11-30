package com.reviewapp.android.ui.components

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.IntrinsicSize
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.RectangleShape
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.reviewapp.android.domain.model.Media
import com.reviewapp.android.domain.model.MediaType
import com.reviewapp.android.domain.model.ScoreStats
import com.reviewapp.android.ui.collection.MediaCollectionButtons
import com.reviewapp.android.ui.theme.color
import com.reviewapp.android.ui.theme.onColor
import com.reviewapp.android.util.formatDate
import com.reviewapp.android.util.formatScore
import com.reviewapp.android.util.pluralize
import com.reviewapp.android.util.scoreTier

/**
 * Search/discover result: poster, title, release date, overview (artists for music) and the
 * average score. [onNeedStats] is called once when the card first appears so the score loads lazily.
 * Logged-in users also get the add-to-collection and favourite buttons ([MediaCollectionButtons]).
 */
@Composable
fun MediaCard(
    media: Media,
    stats: ScoreStats?,
    onNeedStats: (Media) -> Unit,
    onClick: (Media) -> Unit,
    modifier: Modifier = Modifier,
    /** A short label next to the year, e.g. how a recognition suggestion relates to the photo. */
    badge: String? = null,
) {
    LaunchedEffect(media.key) { onNeedStats(media) }

    AppCard(onClick = { onClick(media) }, modifier = modifier.fillMaxWidth()) {
        Row(Modifier.height(IntrinsicSize.Min).heightIn(min = 150.dp)) {
            Poster(
                url = media.posterUrl,
                mediaType = media.mediaType,
                shape = RectangleShape,
                modifier = Modifier
                    .width(100.dp)
                    .fillMaxHeight(),
            )
            Column(Modifier.weight(1f)) {
                Column(Modifier.weight(1f).padding(12.dp)) {
                    Text(
                        media.title,
                        style = MaterialTheme.typography.titleMedium,
                        fontWeight = FontWeight.SemiBold,
                        maxLines = 2,
                        overflow = TextOverflow.Ellipsis,
                    )
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Text(
                            formatDate(media.releaseDate) ?: "Unknown year",
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                        )
                        if (badge != null) {
                            Surface(
                                color = MaterialTheme.colorScheme.primaryContainer,
                                contentColor = MaterialTheme.colorScheme.onPrimaryContainer,
                                shape = MaterialTheme.shapes.small,
                                modifier = Modifier.padding(start = 8.dp),
                            ) {
                                Text(badge, style = MaterialTheme.typography.labelSmall, modifier = Modifier.padding(horizontal = 6.dp, vertical = 2.dp))
                            }
                        }
                    }
                    Spacer(Modifier.height(6.dp))
                    val description = if (media.mediaType == MediaType.Music) media.creator else media.overview
                    if (description.isNotBlank()) {
                        Text(
                            description,
                            style = MaterialTheme.typography.bodySmall,
                            maxLines = 3,
                            overflow = TextOverflow.Ellipsis,
                        )
                    }
                }
                HorizontalDivider()
                Row(Modifier.heightIn(min = 40.dp), verticalAlignment = Alignment.CenterVertically) {
                    ScoreStatsText(stats, Modifier.weight(1f).padding(horizontal = 12.dp, vertical = 8.dp))
                    MediaCollectionButtons(media)
                }
            }
        }
    }
}

/** The poster's aspect ratio: music covers are square, movie and series posters 2:3 (as on the web). */
fun posterAspect(mediaType: MediaType): Float = if (mediaType == MediaType.Music) 1f else 2f / 3f

/**
 * A title as a poster tile (the web's `MediaCard variant="poster"`), for grids and the home rows: the poster led
 * card with the average score as a chip on the artwork, the title (always two lines tall, so tiles of a row line
 * up), the year (the artists for music) and, for logged-in users, the collection buttons. [onNeedStats] is called
 * once when the tile first appears, so the score loads lazily. [badge] is a short label on the artwork (how a
 * recognition suggestion relates to the photo).
 */
@Composable
fun MediaPosterCard(
    media: Media,
    stats: ScoreStats?,
    onNeedStats: (Media) -> Unit,
    onClick: (Media) -> Unit,
    modifier: Modifier = Modifier,
    badge: String? = null,
) {
    LaunchedEffect(media.key) { onNeedStats(media) }

    AppCard(modifier.fillMaxWidth(), onClick = { onClick(media) }) {
        Box {
            Poster(
                media.posterUrl,
                media.mediaType,
                Modifier.fillMaxWidth().aspectRatio(posterAspect(media.mediaType)),
                shape = RectangleShape,
            )
            // The score appears once loaded; a placeholder on the artwork would only look like a glitch
            stats?.let { ScoreChip(it, Modifier.align(Alignment.TopEnd).padding(8.dp)) }
            badge?.let {
                Surface(
                    color = MaterialTheme.colorScheme.primaryContainer,
                    contentColor = MaterialTheme.colorScheme.onPrimaryContainer,
                    shape = MaterialTheme.shapes.small,
                    modifier = Modifier.align(Alignment.TopStart).padding(8.dp),
                ) {
                    Text(it, style = MaterialTheme.typography.labelSmall, modifier = Modifier.padding(horizontal = 8.dp, vertical = 3.dp))
                }
            }
        }
        Text(
            media.title,
            style = MaterialTheme.typography.titleSmall,
            fontWeight = FontWeight.Bold,
            maxLines = 2,
            minLines = 2,
            overflow = TextOverflow.Ellipsis,
            modifier = Modifier.padding(start = 12.dp, end = 12.dp, top = 10.dp),
        )
        Row(
            Modifier.fillMaxWidth().heightIn(min = 40.dp).padding(start = 12.dp, end = 2.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Text(
                if (media.mediaType == MediaType.Music) media.creator.ifBlank { "Unknown artist" }
                else media.releaseDate?.take(4)?.ifBlank { null } ?: "Unknown year",
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis,
                modifier = Modifier.weight(1f),
            )
            MediaCollectionButtons(media)
        }
    }
}

/**
 * The average score on a poster: filled in the tier color with the number ("8.5"), or "--" on the paper tone
 * before anyone reviewed it. The tier is in the accessible description too, not only in the color.
 */
@Composable
private fun ScoreChip(stats: ScoreStats, modifier: Modifier = Modifier) {
    val reviewed = stats.reviewCount > 0
    val tier = scoreTier(stats.averageScore)
    val description = if (reviewed) {
        "Average score ${formatScore(stats.averageScore)} of 10, ${tier.label}, from ${pluralize(stats.reviewCount, "review")}"
    } else {
        "No reviews yet"
    }
    Surface(
        color = if (reviewed) tier.color() else MaterialTheme.colorScheme.surfaceContainerLow,
        contentColor = if (reviewed) tier.onColor() else MaterialTheme.colorScheme.onSurfaceVariant,
        shape = MaterialTheme.shapes.small,
        shadowElevation = 2.dp,
        modifier = modifier.semantics { contentDescription = description },
    ) {
        Text(
            if (reviewed) formatScore(stats.averageScore) else "--",
            style = MaterialTheme.typography.labelLarge,
            fontWeight = FontWeight.Bold,
            modifier = Modifier.padding(horizontal = 10.dp, vertical = 4.dp),
        )
    }
}

/** A [MediaPosterCard] while its list loads: the artwork and two lines in the card's shape. */
@Composable
fun MediaPosterCardSkeleton(modifier: Modifier = Modifier, mediaType: MediaType = MediaType.Movie) {
    AppCard(modifier.fillMaxWidth()) {
        Box(Modifier.fillMaxWidth().aspectRatio(posterAspect(mediaType)).shimmer())
        Column(Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            SkeletonLine(null)
            SkeletonLine(60.dp)
        }
    }
}
