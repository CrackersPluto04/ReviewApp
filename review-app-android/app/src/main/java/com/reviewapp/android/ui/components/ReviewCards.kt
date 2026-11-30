package com.reviewapp.android.ui.components

import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.Comment
import androidx.compose.material.icons.filled.MoreVert
import androidx.compose.material.icons.outlined.Delete
import androidx.compose.material.icons.outlined.Edit
import androidx.compose.material.icons.outlined.ThumbDown
import androidx.compose.material.icons.outlined.ThumbUp
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.font.FontStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.reviewapp.android.domain.model.FeedReview
import com.reviewapp.android.domain.model.MediaReview
import com.reviewapp.android.domain.model.MediaType
import com.reviewapp.android.domain.model.ProfileReview
import com.reviewapp.android.domain.model.Visibility
import com.reviewapp.android.ui.theme.AppTheme
import com.reviewapp.android.ui.theme.color
import com.reviewapp.android.util.formatDate
import com.reviewapp.android.util.formatScore
import com.reviewapp.android.util.isDifferentDay
import com.reviewapp.android.util.pluralize
import com.reviewapp.android.util.scoreTier

/** Lines of review text a card in a list shows; the review page shows all of it. */
private const val LIST_TEXT_LINES = 6

/**
 * A score as a pill in its tier's tint (the web's `ScoreBadge`): "8/10 Great". The tint and the label carry the
 * tier, so it doesn't rely on color alone. [large] is the size of a review's own page and the review form.
 */
@Composable
fun ScoreBadge(score: Double, modifier: Modifier = Modifier, large: Boolean = false) {
    val tier = scoreTier(score)
    val color = tier.color()
    Surface(
        color = color.copy(alpha = if (AppTheme.extendedColors.isDark) 0.18f else 0.12f),
        contentColor = color,
        shape = MaterialTheme.shapes.small,
        modifier = modifier,
    ) {
        Row(
            Modifier.padding(horizontal = if (large) 14.dp else 10.dp, vertical = if (large) 6.dp else 3.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(6.dp),
        ) {
            Text(
                "${formatScore(score)}/10",
                style = if (large) MaterialTheme.typography.titleLarge else MaterialTheme.typography.titleSmall,
                fontWeight = FontWeight.Bold,
            )
            Text(tier.label, style = if (large) MaterialTheme.typography.labelLarge else MaterialTheme.typography.labelMedium)
        }
    }
}

/**
 * A review on a media's page (the web's `ReviewCard` in `media` mode): the author with the date line and the score,
 * then the text (clamped, the review page shows it all), pros and cons and the replies line. Tapping it opens the
 * review page, the author row the profile.
 */
@Composable
fun ReviewCard(
    review: MediaReview,
    onClick: () -> Unit,
    onOpenProfile: (String) -> Unit,
    modifier: Modifier = Modifier,
) {
    AppCard(onClick = onClick, modifier = modifier.fillMaxWidth()) {
        Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Row(
                    Modifier
                        .weight(1f)
                        .clip(MaterialTheme.shapes.small)
                        .clickable { onOpenProfile(review.username) },
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    UserAvatar(review.username, review.profilePictureUrl)
                    Spacer(Modifier.width(12.dp))
                    Column {
                        Text(
                            review.username,
                            style = MaterialTheme.typography.titleSmall,
                            fontWeight = FontWeight.SemiBold,
                            maxLines = 1,
                            overflow = TextOverflow.Ellipsis,
                        )
                        DateLine(review.createdAt, review.updatedAt)
                    }
                }
                Spacer(Modifier.width(8.dp))
                ScoreBadge(review.score)
            }
            ReviewBody(review.reviewText, review.pros, review.cons, ReplyHint.Count(review.replyCount), clamp = true)
        }
    }
}

/**
 * A review with the reviewed media instead of the author, plus owner-only visibility and actions.
 * Used in profiles ([onClick] opens the review page, the text is clamped) and on the review page itself
 * ([onClick] null, the whole text, a larger score). The poster and title open the media.
 */
@Composable
fun ProfileReviewCard(
    review: ProfileReview,
    onClick: (() -> Unit)?,
    onOpenMedia: () -> Unit,
    onEdit: () -> Unit,
    onDelete: () -> Unit,
    modifier: Modifier = Modifier,
) {
    val content: @Composable () -> Unit = {
        Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
            Row {
                Poster(
                    review.posterUrl,
                    review.mediaType,
                    Modifier
                        .size(width = 64.dp, height = if (review.mediaType.isSquare) 64.dp else 96.dp)
                        .clickable(onClick = onOpenMedia),
                )
                Spacer(Modifier.width(12.dp))
                // The score sits under the title rather than beside it, so a long title keeps the width
                Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                    Text(
                        review.mediaTitle,
                        style = MaterialTheme.typography.titleMedium,
                        fontWeight = FontWeight.SemiBold,
                        maxLines = 2,
                        overflow = TextOverflow.Ellipsis,
                        modifier = Modifier.clip(MaterialTheme.shapes.extraSmall).clickable(onClick = onOpenMedia),
                    )
                    DateLine(review.createdAt, review.updatedAt)
                    ScoreBadge(review.score, Modifier.padding(top = 4.dp), large = onClick == null)
                    if (review.isOwner) {
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(8.dp),
                        ) {
                            VisibilityLabel(review.visibility)
                            SyncBadge(review.syncState)
                        }
                    }
                }
                if (review.isOwner) ReviewActionsMenu(onEdit, onDelete)
            }
            // The review page shows the replies itself; private reviews can't get any
            val hint = when {
                onClick == null -> ReplyHint.None
                review.visibility == Visibility.Private && review.replyCount == 0 -> ReplyHint.None
                else -> ReplyHint.Count(review.replyCount)
            }
            ReviewBody(review.reviewText, review.pros, review.cons, hint, clamp = onClick != null)
        }
    }
    if (onClick != null) {
        AppCard(onClick = onClick, modifier = modifier.fillMaxWidth()) { content() }
    } else {
        AppCard(modifier.fillMaxWidth()) { content() }
    }
}

/** Whether the media's artwork is square (music covers) rather than a 2:3 poster. */
private val MediaType.isSquare: Boolean
    get() = posterAspect(this) == 1f

/** The line under a review card's text that leads to its replies. */
private sealed interface ReplyHint {
    data object None : ReplyHint
    data class Count(val count: Int) : ReplyHint
}

/** The owner's visibility of a review, as an icon and its label. */
@Composable
private fun VisibilityLabel(visibility: Visibility) {
    Row(verticalAlignment = Alignment.CenterVertically) {
        Icon(visibility.icon, contentDescription = null, modifier = Modifier.size(14.dp), tint = MaterialTheme.colorScheme.onSurfaceVariant)
        Spacer(Modifier.width(4.dp))
        Text(visibility.label, style = MaterialTheme.typography.labelMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
    }
}

@Composable
private fun ReviewActionsMenu(onEdit: () -> Unit, onDelete: () -> Unit) {
    var expanded by remember { mutableStateOf(false) }
    Box {
        IconButton(onClick = { expanded = true }) {
            Icon(Icons.Filled.MoreVert, contentDescription = "Review actions")
        }
        DropdownMenu(expanded = expanded, onDismissRequest = { expanded = false }) {
            DropdownMenuItem(
                text = { Text("Edit") },
                leadingIcon = { Icon(Icons.Outlined.Edit, null) },
                onClick = {
                    expanded = false
                    onEdit()
                },
            )
            DropdownMenuItem(
                text = { Text("Delete", color = MaterialTheme.colorScheme.error) },
                leadingIcon = { Icon(Icons.Outlined.Delete, null, tint = MaterialTheme.colorScheme.error) },
                onClick = {
                    expanded = false
                    onDelete()
                },
            )
        }
    }
}

/** The web's date line: the creation day and, only when the review was edited on a later day, "· edited <day>". */
@Composable
private fun DateLine(createdAt: String, updatedAt: String) {
    val created = formatDate(createdAt) ?: "-"
    val text = if (isDifferentDay(createdAt, updatedAt)) "$created · edited ${formatDate(updatedAt) ?: "-"}" else created
    Text(
        text,
        style = MaterialTheme.typography.bodySmall,
        color = MaterialTheme.colorScheme.onSurfaceVariant,
        maxLines = 1,
        overflow = TextOverflow.Ellipsis,
    )
}

/**
 * The text, the pros and cons blocks (each left out when empty, as on the web) and the replies line, shared by
 * the review cards. [clamp] limits the text to [LIST_TEXT_LINES] lines.
 */
@Composable
private fun ReviewBody(reviewText: String?, pros: String?, cons: String?, replyHint: ReplyHint, clamp: Boolean) {
    Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
        if (reviewText.isNullOrBlank()) {
            Text(
                "No written review.",
                style = MaterialTheme.typography.bodyMedium,
                fontStyle = FontStyle.Italic,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
            )
        } else {
            Text(
                reviewText,
                style = MaterialTheme.typography.bodyMedium,
                maxLines = if (clamp) LIST_TEXT_LINES else Int.MAX_VALUE,
                overflow = TextOverflow.Ellipsis,
            )
        }
        if (!pros.isNullOrBlank()) {
            ProsConsBlock(
                title = "Pros",
                text = pros,
                icon = Icons.Outlined.ThumbUp,
                accent = AppTheme.extendedColors.success,
                container = AppTheme.extendedColors.successContainer,
                clamp = clamp,
            )
        }
        if (!cons.isNullOrBlank()) {
            ProsConsBlock(
                title = "Cons",
                text = cons,
                icon = Icons.Outlined.ThumbDown,
                accent = MaterialTheme.colorScheme.error,
                container = AppTheme.extendedColors.errorContainer,
                clamp = clamp,
            )
        }
        if (replyHint is ReplyHint.Count) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Icon(
                    Icons.AutoMirrored.Outlined.Comment,
                    contentDescription = null,
                    modifier = Modifier.size(16.dp),
                    tint = MaterialTheme.colorScheme.primary,
                )
                Spacer(Modifier.width(6.dp))
                Text(
                    if (replyHint.count > 0) pluralize(replyHint.count, "reply", "replies") else "Reply",
                    style = MaterialTheme.typography.labelLarge,
                    color = MaterialTheme.colorScheme.primary,
                )
            }
        }
    }
}

/** A tinted block of pros (success tone) or cons (error tone) with an icon, so the tone isn't the only cue. */
@Composable
private fun ProsConsBlock(title: String, text: String, icon: ImageVector, accent: Color, container: Color, clamp: Boolean) {
    Surface(color = container, shape = MaterialTheme.shapes.medium, modifier = Modifier.fillMaxWidth()) {
        Column(Modifier.padding(horizontal = 12.dp, vertical = 10.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Icon(icon, contentDescription = null, tint = accent, modifier = Modifier.size(16.dp))
                Spacer(Modifier.width(6.dp))
                Text(title, style = MaterialTheme.typography.labelLarge, fontWeight = FontWeight.Bold, color = accent)
            }
            Text(
                text,
                style = MaterialTheme.typography.bodyMedium,
                color = MaterialTheme.colorScheme.onSurface,
                maxLines = if (clamp) 3 else Int.MAX_VALUE,
                overflow = TextOverflow.Ellipsis,
            )
        }
    }
}

/**
 * The text a feed card shows (the web's `snippet`): the review text, or else the pros, or else the cons; empty
 * when there is none of them.
 */
internal fun feedSnippet(reviewText: String?, pros: String?, cons: String?): String = when {
    !reviewText.isNullOrBlank() -> reviewText
    !pros.isNullOrBlank() -> "Pros: $pros"
    !cons.isNullOrBlank() -> "Cons: $cons"
    else -> ""
}

/**
 * Home feed card: what was reviewed with its score under the title, who reviewed it and when, and a snippet.
 * Tapping it opens the review page, the poster opens the media and the author their profile. Without
 * [showAuthor] (a profile's own Overview) the line under the score is only the date.
 */
@Composable
fun FeedReviewCard(
    review: FeedReview,
    onClick: () -> Unit,
    onOpenMedia: () -> Unit,
    onOpenProfile: (String) -> Unit,
    modifier: Modifier = Modifier,
    showAuthor: Boolean = true,
) {
    AppCard(onClick = onClick, modifier = modifier.fillMaxWidth()) {
        Row(Modifier.padding(12.dp)) {
            Poster(
                review.posterUrl,
                review.mediaType,
                Modifier
                    .size(width = 64.dp, height = if (review.mediaType.isSquare) 64.dp else 96.dp)
                    .clickable(onClick = onOpenMedia),
            )
            Spacer(Modifier.width(12.dp))
            Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                Text(
                    review.mediaTitle,
                    style = MaterialTheme.typography.titleSmall,
                    fontWeight = FontWeight.SemiBold,
                    maxLines = 2,
                    overflow = TextOverflow.Ellipsis,
                )
                ScoreBadge(review.score)
                if (showAuthor) {
                    Row(
                        Modifier
                            .clip(MaterialTheme.shapes.small)
                            .clickable { onOpenProfile(review.username) }
                            .padding(vertical = 2.dp),
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        UserAvatar(review.username, review.profilePictureUrl, size = 20.dp)
                        Spacer(Modifier.width(6.dp))
                        Text(
                            listOfNotNull(review.username, formatDate(review.createdAt)).joinToString(" · "),
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                            maxLines = 1,
                            overflow = TextOverflow.Ellipsis,
                        )
                    }
                } else {
                    formatDate(review.createdAt)?.let {
                        Text(it, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                    }
                }
                val snippet = feedSnippet(review.reviewText, review.pros, review.cons)
                if (snippet.isNotEmpty()) {
                    Text(snippet, style = MaterialTheme.typography.bodyMedium, maxLines = 3, overflow = TextOverflow.Ellipsis)
                }
            }
        }
    }
}
