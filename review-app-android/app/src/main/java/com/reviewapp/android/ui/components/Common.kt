package com.reviewapp.android.ui.components

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyListState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.outlined.CloudOff
import androidx.compose.material.icons.outlined.Info
import androidx.compose.material.icons.outlined.ErrorOutline
import androidx.compose.material.icons.outlined.Movie
import androidx.compose.material.icons.outlined.MusicNote
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import com.reviewapp.android.ui.PagedList
import com.reviewapp.android.util.formatAgo
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.snapshotFlow
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Shape
import androidx.compose.ui.graphics.drawscope.scale
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.graphics.vector.PathParser
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import coil.compose.AsyncImage
import com.reviewapp.android.domain.model.MediaType
import com.reviewapp.android.domain.model.ScoreStats
import com.reviewapp.android.ui.theme.AppTheme
import com.reviewapp.android.ui.theme.color
import com.reviewapp.android.util.formatScore
import com.reviewapp.android.util.pluralize
import com.reviewapp.android.util.scoreTier
import kotlinx.coroutines.flow.distinctUntilChanged
import kotlinx.coroutines.flow.filter

/** The wordmark: the [AppMark] and the app's name in the display font; [large] is the login screen's size. */
@Composable
fun AppLogo(modifier: Modifier = Modifier, large: Boolean = false) {
    Row(
        modifier = modifier.semantics(mergeDescendants = true) {},
        verticalAlignment = Alignment.CenterVertically,
    ) {
        AppMark(Modifier.size(if (large) 40.dp else 28.dp))
        Spacer(Modifier.width(if (large) 12.dp else 8.dp))
        // A logo keeps its size like an image would; the user's font scale would only cut it off next to the actions
        LimitFontScale(max = 1f) {
            Text(
                "THE Review App",
                // The top bar's size is below the headline style, so it stays on one line next to three actions
                style = if (large) MaterialTheme.typography.headlineMedium else MaterialTheme.typography.headlineSmall.copy(fontSize = 18.sp),
                fontWeight = FontWeight.Bold,
                maxLines = 1,
                softWrap = false,
                overflow = TextOverflow.Ellipsis,
            )
        }
    }
}

/**
 * Lets [content]'s text grow with the user's font size only up to [max] times. For the few places with a fixed
 * room, where larger text would be cut off rather than wrap (the bottom bar's labels, a badge, the wordmark), as
 * the system bars do; everywhere else text follows the setting fully.
 */
@Composable
fun LimitFontScale(max: Float, content: @Composable () -> Unit) {
    val density = LocalDensity.current
    if (density.fontScale <= max) {
        content()
    } else {
        CompositionLocalProvider(LocalDensity provides Density(density.density, max), content = content)
    }
}

/*
 * The mark of the web's favicon (`review-app/public/favicon.svg`, a 32 x 32 viewBox): a speech bubble with a star.
 * The star is the favicon's star with its `translate(9.4 7.4) scale(0.55)` already applied, so the launcher's
 * monochrome layer can cut it out of the bubble as one path (`res/drawable/ic_launcher_monochrome.xml`).
 */
private const val MARK_BUBBLE = "M7 3h18a5 5 0 0 1 5 5v12a5 5 0 0 1-5 5H14l-6 5v-5H7a5 5 0 0 1-5-5V8a5 5 0 0 1 5-5z"
private const val MARK_STAR =
    "M16 8.775l1.595 3.355 3.63 0.44-2.695 2.53 0.715 3.63L16 16.915l-3.245 1.815 0.715-3.63L10.775 12.57l3.63-0.44z"

/** The app's mark: the bubble in the primary color with the star in the color on it. Decorative. */
@Composable
fun AppMark(modifier: Modifier = Modifier) {
    val bubble = MaterialTheme.colorScheme.primary
    val star = MaterialTheme.colorScheme.onPrimary
    val paths = remember {
        PathParser().parsePathString(MARK_BUBBLE).toPath() to PathParser().parsePathString(MARK_STAR).toPath()
    }
    Canvas(modifier) {
        scale(size.minDimension / 32f, pivot = Offset.Zero) {
            drawPath(paths.first, bubble)
            drawPath(paths.second, star)
        }
    }
}

/** The top bar's back arrow. */
@Composable
fun BackButton(onClick: () -> Unit) {
    IconButton(onClick = onClick) {
        Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = "Back")
    }
}

/**
 * Poster with a themed placeholder (the sand tone and a type icon) while loading and when there is none. The
 * image is drawn over the placeholder instead of using Coil's subcompose slots, so it also works inside
 * intrinsic measurements (SubcomposeLayout doesn't support them). [shape] is the small radius by default; a
 * poster that fills a card's edge passes the card's shape or `RectangleShape`.
 */
@Composable
fun Poster(
    url: String?,
    mediaType: MediaType,
    modifier: Modifier = Modifier,
    shape: Shape = MaterialTheme.shapes.extraSmall,
) {
    Box(
        modifier
            .clip(shape)
            .background(AppTheme.extendedColors.surfaceSand),
        contentAlignment = Alignment.Center,
    ) {
        Icon(
            if (mediaType == MediaType.Music) Icons.Outlined.MusicNote else Icons.Outlined.Movie,
            contentDescription = null,
            tint = MaterialTheme.colorScheme.outline,
        )
        if (!url.isNullOrBlank()) {
            AsyncImage(
                model = url,
                contentDescription = null,
                contentScale = ContentScale.Crop,
                modifier = Modifier.matchParentSize(),
            )
        }
    }
}

/** Round profile picture; the user's initial shows while it loads and when they have none. */
@Composable
fun UserAvatar(username: String, pictureUrl: String?, size: Dp = 40.dp, modifier: Modifier = Modifier) {
    Box(
        modifier
            .size(size)
            .clip(CircleShape)
            .background(MaterialTheme.colorScheme.secondaryContainer),
        contentAlignment = Alignment.Center,
    ) {
        Text(
            username.firstOrNull()?.uppercase() ?: "?",
            color = MaterialTheme.colorScheme.onSecondaryContainer,
            fontWeight = FontWeight.Bold,
            fontSize = (size.value * 0.4f).sp,
        )
        if (!pictureUrl.isNullOrBlank()) {
            AsyncImage(
                model = pictureUrl,
                contentDescription = null,
                contentScale = ContentScale.Crop,
                modifier = Modifier.matchParentSize(),
            )
        }
    }
}

/** "8.5 / 10 • 12 reviews", or "-- / 10 • 0 reviews" before anyone reviewed it. */
@Composable
fun ScoreStatsText(stats: ScoreStats?, modifier: Modifier = Modifier) {
    val average = stats?.takeIf { it.reviewCount > 0 }?.averageScore
    Row(modifier, verticalAlignment = Alignment.CenterVertically) {
        Text(
            text = if (average != null) "${formatScore(average)} / 10" else "-- / 10",
            style = MaterialTheme.typography.titleSmall,
            fontWeight = FontWeight.Bold,
            color = if (average != null) scoreTier(average).color() else MaterialTheme.colorScheme.onSurface,
        )
        Text(
            text = " • " + if (stats == null) "…" else pluralize(stats.reviewCount, "review"),
            style = MaterialTheme.typography.bodySmall,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
        )
    }
}

/** Calls [onLoadMore] when the list is scrolled close to its end. */
@Composable
fun InfiniteListEffect(listState: LazyListState, buffer: Int = 4, onLoadMore: () -> Unit) {
    val currentOnLoadMore = rememberUpdatedState(onLoadMore)
    LaunchedEffect(listState) {
        // The pair changes when items are added or the footer appears/disappears, so a page that
        // brought nothing new (all duplicates) still triggers the next one while the user stays at the bottom
        snapshotFlow {
            val info = listState.layoutInfo
            (info.visibleItemsInfo.lastOrNull()?.index ?: -1) to info.totalItemsCount
        }
            .distinctUntilChanged()
            .filter { (lastVisible, total) -> total > 0 && lastVisible >= total - 1 - buffer }
            .collect { currentOnLoadMore.value() }
    }
}

/**
 * Footer of an infinite list: a spinner while loading, an error with retry when a page failed. Offline lists say
 * so: [offlineEnd] = the next page needs a connection, [updatedAt] = the items are the device's copy from then.
 */
@Composable
fun ListFooter(
    isLoading: Boolean,
    error: String?,
    onRetry: () -> Unit,
    offlineEnd: Boolean = false,
    updatedAt: Long? = null,
) {
    when {
        isLoading -> Box(Modifier.fillMaxWidth().padding(16.dp), contentAlignment = Alignment.Center) {
            CircularProgressIndicator(Modifier.size(28.dp))
        }
        error != null -> ErrorState(error, onRetry, Modifier.fillMaxWidth().padding(16.dp))
        offlineEnd || updatedAt != null -> OfflineListNote(offlineEnd, updatedAt, onRetry)
    }
}

/** A short note that something works differently, or not at all, without a connection (an [InfoNotice]). */
@Composable
fun OfflineNotice(text: String, modifier: Modifier = Modifier) = InfoNotice(text, modifier, Icons.Outlined.CloudOff)

/** A short neutral note in the info tint with an [icon] in front (the web's info Alert). */
@Composable
fun InfoNotice(text: String, modifier: Modifier = Modifier, icon: ImageVector = Icons.Outlined.Info) {
    val x = AppTheme.extendedColors
    Row(
        verticalAlignment = Alignment.Top,
        modifier = modifier
            .fillMaxWidth()
            .clip(MaterialTheme.shapes.medium)
            .background(x.infoContainer)
            .padding(horizontal = 14.dp, vertical = 12.dp),
    ) {
        Icon(
            icon,
            contentDescription = null,
            tint = x.onInfoContainer,
            modifier = Modifier.padding(end = 12.dp).size(20.dp),
        )
        Text(text, style = MaterialTheme.typography.bodyMedium, color = x.onInfoContainer)
    }
}

/** Shorthand for a [PagedList]'s footer. */
@Composable
fun ListFooter(list: PagedList<*>, onRetry: () -> Unit) =
    ListFooter(list.isLoading, list.error, onRetry, list.offlineEnd, list.updatedAt)

/** The offline end and "Updated ..." lines of [ListFooter]; "Try again" only continues an offline end. */
@Composable
private fun OfflineListNote(offlineEnd: Boolean, updatedAt: Long?, onRetry: () -> Unit) {
    Column(
        Modifier.fillMaxWidth().padding(16.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.spacedBy(4.dp),
    ) {
        if (offlineEnd) {
            Text(
                "You're offline. That's everything saved on this phone.",
                style = MaterialTheme.typography.bodyMedium,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
                textAlign = TextAlign.Center,
            )
        }
        updatedAt?.let {
            Text(
                "Updated ${formatAgo(it, System.currentTimeMillis())}",
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
            )
        }
        if (offlineEnd) TextButton(onClick = onRetry) { Text("Try again") }
    }
}

/**
 * A dialog's title in the UI font. Material dialogs title in `headlineSmall`, which is Fraunces in this theme;
 * the display font is kept for the wordmark, top-level titles, the hero, the username and login, so every
 * `AlertDialog` passes its title through here.
 */
@Composable
fun DialogTitle(text: String) {
    Text(text, style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.SemiBold)
}

/** A centred spinner for a screen or section that has nothing to show yet. */
@Composable
fun LoadingState(modifier: Modifier = Modifier) {
    Box(modifier.fillMaxWidth().padding(32.dp), contentAlignment = Alignment.Center) {
        CircularProgressIndicator()
    }
}

/**
 * A failed load (the web's `LoadError`): an icon in the error tint, the message and "Try again"; without
 * [onRetry] there is no button.
 */
@Composable
fun ErrorState(message: String, onRetry: (() -> Unit)?, modifier: Modifier = Modifier) {
    Column(
        modifier.padding(16.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.spacedBy(10.dp),
    ) {
        StateIcon(Icons.Outlined.ErrorOutline, AppTheme.extendedColors.errorContainer, MaterialTheme.colorScheme.error)
        Text(
            message,
            color = MaterialTheme.colorScheme.onSurface,
            textAlign = TextAlign.Center,
            style = MaterialTheme.typography.bodyMedium,
        )
        if (onRetry != null) OutlinedButton(onClick = onRetry) { Text("Try again") }
    }
}

/**
 * A list that loaded and has nothing in it (the web's `EmptyState`): an optional [icon] in a soft circle, the
 * message and an optional [action] (e.g. "Clear filters").
 */
@Composable
fun EmptyState(
    message: String,
    modifier: Modifier = Modifier,
    icon: ImageVector? = null,
    action: (@Composable () -> Unit)? = null,
) {
    Column(
        modifier.fillMaxWidth().padding(horizontal = 32.dp, vertical = 28.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        icon?.let { StateIcon(it, MaterialTheme.colorScheme.surfaceContainerHighest, MaterialTheme.colorScheme.onSurfaceVariant) }
        Text(
            message,
            textAlign = TextAlign.Center,
            style = MaterialTheme.typography.bodyLarge,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
        )
        action?.invoke()
    }
}

/** The round icon above an empty or error message. */
@Composable
private fun StateIcon(icon: ImageVector, background: Color, tint: Color) {
    Box(Modifier.size(56.dp).clip(CircleShape).background(background), contentAlignment = Alignment.Center) {
        Icon(icon, contentDescription = null, tint = tint, modifier = Modifier.size(28.dp))
    }
}

/** A section heading inside a screen, with an optional [action] (e.g. "See all") at its end. */
@Composable
fun SectionTitle(text: String, modifier: Modifier = Modifier, action: (@Composable () -> Unit)? = null) {
    Row(modifier, verticalAlignment = Alignment.CenterVertically) {
        Text(
            text,
            style = MaterialTheme.typography.titleLarge,
            modifier = Modifier.weight(1f).semantics { heading() },
        )
        action?.invoke()
    }
}

/** An empty gap of [height] in a column. */
@Composable
fun VerticalSpace(height: Dp) = Spacer(Modifier.height(height))
