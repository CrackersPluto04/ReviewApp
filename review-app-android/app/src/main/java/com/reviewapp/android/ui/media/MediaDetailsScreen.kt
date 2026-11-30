package com.reviewapp.android.ui.media

import android.os.Build
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.animateContentSize
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.asPaddingValues
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBars
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.outlined.Edit
import androidx.compose.material.icons.outlined.RateReview
import androidx.compose.material3.Button
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Scaffold
import androidx.compose.material3.SnackbarHost
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.Text
import androidx.compose.material3.TopAppBar
import androidx.compose.material3.TopAppBarDefaults
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.derivedStateOf
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.blur
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.layout.onSizeChanged
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewmodel.compose.viewModel
import coil.compose.AsyncImage
import com.reviewapp.android.domain.model.Media
import com.reviewapp.android.domain.model.MediaType
import com.reviewapp.android.domain.model.ScoreStats
import com.reviewapp.android.ui.collection.MediaCollectionButtons
import com.reviewapp.android.ui.components.AppCard
import com.reviewapp.android.ui.components.EmptyState
import com.reviewapp.android.ui.components.ErrorState
import com.reviewapp.android.ui.components.InfiniteListEffect
import com.reviewapp.android.ui.components.ListFooter
import com.reviewapp.android.ui.components.LoadingState
import com.reviewapp.android.ui.components.Poster
import com.reviewapp.android.ui.components.RefreshableBox
import com.reviewapp.android.ui.components.ReviewCard
import com.reviewapp.android.ui.components.ReviewCardSkeleton
import com.reviewapp.android.ui.components.ReviewsHeader
import com.reviewapp.android.ui.components.ScoreBadge
import com.reviewapp.android.ui.components.ReviewFilterSheet
import com.reviewapp.android.data.repository.ReviewFilter
import com.reviewapp.android.ui.components.loadingSemantics
import com.reviewapp.android.ui.components.posterAspect
import com.reviewapp.android.util.formatDate
import com.reviewapp.android.util.pluralize

/** Material's small top app bar height; the hero's backdrop reaches up behind it and the status bar. */
private val BAR_HEIGHT = 64.dp

/**
 * A media's page (the web's `MediaReviewPage` with its `MediaHero`): a hero with the poster over a blurred, tinted
 * copy of itself that reaches up behind the transparent top bar and the status bar, the title in the display
 * font, the facts, the community score, the collection buttons and "Rate & review" (or "Edit your review"); then
 * the expandable overview and the filterable reviews. Once the hero has scrolled away the bar turns solid, shows
 * the title and a review action. Logged-out users are sent to login through [onLoginRequired].
 */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun MediaDetailsScreen(
    onBack: () -> Unit,
    onWriteReview: (MediaType, String) -> Unit,
    onLoginRequired: () -> Unit,
    onOpenProfile: (String) -> Unit,
    onOpenReview: (Int) -> Unit,
    viewModel: MediaDetailsViewModel = viewModel(factory = MediaDetailsViewModel.Factory),
) {
    val state by viewModel.state.collectAsStateWithLifecycle()
    val stats by viewModel.stats.collectAsStateWithLifecycle()
    val reviews by viewModel.reviews.collectAsStateWithLifecycle()
    val snackbarHostState = remember { SnackbarHostState() }
    val listState = rememberLazyListState()
    var showFilterSheet by rememberSaveable { mutableStateOf(false) }
    var heroHeight by remember { mutableIntStateOf(0) }

    LaunchedEffect(viewModel) {
        viewModel.messages.collect { snackbarHostState.showSnackbar(it) }
    }
    InfiniteListEffect(listState, onLoadMore = viewModel::loadMoreReviews)

    val writeReview: () -> Unit = {
        if (state.ownReview == OwnReviewState.LoggedOut) onLoginRequired()
        else onWriteReview(viewModel.mediaType, viewModel.externalApiId)
    }
    val hasOwnReview = state.ownReview == OwnReviewState.Exists
    // The bar turns solid as soon as the page scrolls (the list is cut at its edge); the title shows once the
    // hero has mostly gone. The backdrop follows the hero while it is in view
    val collapsed by remember {
        derivedStateOf { listState.firstVisibleItemIndex > 0 || listState.firstVisibleItemScrollOffset > 0 }
    }
    val heroGone by remember {
        derivedStateOf { listState.firstVisibleItemIndex > 0 || listState.firstVisibleItemScrollOffset > heroHeight * 0.7f }
    }
    val heroScroll by remember {
        derivedStateOf { if (listState.firstVisibleItemIndex == 0) listState.firstVisibleItemScrollOffset else heroHeight }
    }
    val topInset = WindowInsets.statusBars.asPaddingValues().calculateTopPadding() + BAR_HEIGHT
    val media = state.media

    // No top bar slot: the bar is drawn over the backdrop, which reaches behind it and the status bar
    Scaffold(
        contentWindowInsets = WindowInsets(0),
        snackbarHost = { SnackbarHost(snackbarHostState) },
    ) { padding ->
        Box(Modifier.fillMaxSize().padding(padding)) {
            if (media != null) {
                HeroBackdrop(
                    url = media.posterUrl,
                    height = with(LocalDensity.current) { topInset + heroHeight.toDp() },
                    modifier = Modifier.graphicsLayer { translationY = -heroScroll.toFloat() },
                )
            }
            RefreshableBox(
                isRefreshing = state.isRefreshing || reviews.isRefreshing,
                onRefresh = viewModel::refresh,
                modifier = Modifier.fillMaxSize().padding(top = topInset),
            ) {
                LazyColumn(
                    state = listState,
                    contentPadding = PaddingValues(bottom = 24.dp),
                    verticalArrangement = Arrangement.spacedBy(12.dp),
                    modifier = Modifier.fillMaxSize(),
                ) {
                    when {
                        media != null -> {
                            item(key = "hero") {
                                HeroContent(
                                    media = media,
                                    stats = stats,
                                    hasOwnReview = hasOwnReview,
                                    onWriteReview = writeReview,
                                    modifier = Modifier.onSizeChanged { heroHeight = it.height },
                                )
                            }
                            if (media.overview.isNotBlank()) item(key = "overview") { ExpandableOverview(media.overview) }
                        }
                        state.isLoadingMedia -> item(key = "loading") { LoadingState() }
                        else -> item(key = "error") {
                            ErrorState(state.mediaError ?: "Could not load this media.", viewModel::loadMedia, Modifier.fillMaxWidth())
                        }
                    }

                    stickyHeader(key = "reviews-header") {
                        ReviewsHeader(
                            totalCount = reviews.totalCount,
                            filter = state.filter,
                            onOpenFilters = { showFilterSheet = true },
                            onClear = { viewModel.updateFilter(ReviewFilter()) },
                        )
                    }

                    when {
                        reviews.isInitialLoading -> items(2, key = { "skeleton-$it" }) {
                            ReviewCardSkeleton(Modifier.padding(horizontal = 16.dp).loadingSemantics())
                        }
                        reviews.items.isEmpty() && reviews.error != null ->
                            item(key = "reviews-error") { ErrorState(reviews.error!!, viewModel::retryReviews, Modifier.fillMaxWidth()) }
                        reviews.isEmpty -> item(key = "reviews-empty") {
                            EmptyState(
                                if (state.filter.isDefault) "No reviews yet. Be the first to write one!" else "No reviews match these filters.",
                                icon = Icons.Outlined.RateReview,
                            )
                        }
                        else -> {
                            items(reviews.items, key = { it.id }) { review ->
                                ReviewCard(
                                    review = review,
                                    onClick = { onOpenReview(review.id) },
                                    onOpenProfile = onOpenProfile,
                                    modifier = Modifier.padding(horizontal = 16.dp),
                                )
                            }
                            item(key = "footer") { ListFooter(reviews, viewModel::retryReviews) }
                        }
                    }
                }
            }
            HeroTopBar(
                title = media?.title.orEmpty(),
                collapsed = collapsed || media == null,
                showTitle = heroGone || media == null,
                hasOwnReview = hasOwnReview,
                showReviewAction = media != null,
                onBack = onBack,
                onWriteReview = writeReview,
            )
        }
    }

    if (showFilterSheet) {
        ReviewFilterSheet(
            filter = state.filter,
            onApply = {
                viewModel.updateFilter(it)
                showFilterSheet = false
            },
            onDismiss = { showFilterSheet = false },
        )
    }
}

/**
 * The bar over the hero: transparent with a round, tinted back button at rest, the page tone once the page
 * scrolls ([collapsed]), and the title with a review action once the hero has gone ([showTitle]).
 */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun HeroTopBar(
    title: String,
    collapsed: Boolean,
    /** The hero has (mostly) scrolled away: the title and the review action take its place. */
    showTitle: Boolean,
    hasOwnReview: Boolean,
    showReviewAction: Boolean,
    onBack: () -> Unit,
    onWriteReview: () -> Unit,
) {
    val container by animateColorAsState(
        if (collapsed) MaterialTheme.colorScheme.surface else Color.Transparent,
        label = "hero-bar",
    )
    TopAppBar(
        title = {
            AnimatedVisibility(showTitle, enter = fadeIn(), exit = fadeOut()) {
                Text(title, style = MaterialTheme.typography.titleLarge, maxLines = 1, overflow = TextOverflow.Ellipsis)
            }
        },
        navigationIcon = {
            IconButton(
                onClick = onBack,
                // On the artwork the arrow sits on a tinted circle, so it stays visible on any poster
                modifier = if (collapsed) Modifier else Modifier.padding(start = 4.dp).background(MaterialTheme.colorScheme.surface.copy(alpha = 0.75f), CircleShape),
            ) {
                Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = "Back")
            }
        },
        actions = {
            if (showReviewAction) {
                AnimatedVisibility(showTitle, enter = fadeIn(), exit = fadeOut()) {
                    IconButton(onClick = onWriteReview) {
                        Icon(
                            if (hasOwnReview) Icons.Outlined.Edit else Icons.Outlined.RateReview,
                            contentDescription = if (hasOwnReview) "Edit your review" else "Rate & review",
                        )
                    }
                }
            }
        },
        colors = TopAppBarDefaults.topAppBarColors(containerColor = container, scrolledContainerColor = container),
    )
}

/**
 * The hero's backdrop: the poster scaled to fill, blurred (Android 12+; older versions show it dimmer instead) and
 * washed into the page tone towards the bottom, so the text over it stays readable in both themes.
 */
@Composable
private fun HeroBackdrop(url: String?, height: Dp, modifier: Modifier = Modifier) {
    val page = MaterialTheme.colorScheme.background
    val canBlur = Build.VERSION.SDK_INT >= Build.VERSION_CODES.S
    Box(modifier.fillMaxWidth().height(height)) {
        if (!url.isNullOrBlank()) {
            AsyncImage(
                model = url,
                contentDescription = null,
                contentScale = ContentScale.Crop,
                alpha = if (canBlur) 0.6f else 0.3f,
                modifier = Modifier.fillMaxSize().then(if (canBlur) Modifier.blur(28.dp) else Modifier),
            )
        }
        Box(
            Modifier.fillMaxSize().background(
                Brush.verticalGradient(0f to page.copy(alpha = 0.35f), 0.6f to page.copy(alpha = 0.7f), 1f to page),
            ),
        )
    }
}

/**
 * The hero's content over the backdrop: the poster beside the title in the display font, the type and date, the
 * creator, the score pill with the review count and the collection buttons; under them the review button.
 */
@Composable
private fun HeroContent(
    media: Media,
    stats: ScoreStats?,
    hasOwnReview: Boolean,
    onWriteReview: () -> Unit,
    modifier: Modifier = Modifier,
) {
    Column(modifier.fillMaxWidth().padding(horizontal = 16.dp).padding(top = 8.dp), verticalArrangement = Arrangement.spacedBy(16.dp)) {
        Row {
            Poster(
                media.posterUrl,
                media.mediaType,
                Modifier
                    .width(124.dp)
                    .height(124.dp / posterAspect(media.mediaType))
                    .shadow(8.dp, MaterialTheme.shapes.medium),
                shape = MaterialTheme.shapes.medium,
            )
            Spacer(Modifier.width(16.dp))
            Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                Text(
                    media.title,
                    style = MaterialTheme.typography.headlineSmall,
                    maxLines = 4,
                    overflow = TextOverflow.Ellipsis,
                    modifier = Modifier.semantics { heading() },
                )
                Text(
                    listOfNotNull(media.mediaType.label, formatDate(media.releaseDate)).joinToString(" · "),
                    style = MaterialTheme.typography.bodyMedium,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                )
                if (media.creator.isNotBlank()) {
                    Text(media.creator, style = MaterialTheme.typography.bodyMedium, maxLines = 2, overflow = TextOverflow.Ellipsis)
                }
                CommunityScore(stats)
                // IconButtons have their own padding, so pull them back in line with the text
                MediaCollectionButtons(media, Modifier.offset(x = (-12).dp))
            }
        }
        Button(onClick = onWriteReview, modifier = Modifier.fillMaxWidth()) {
            Icon(if (hasOwnReview) Icons.Outlined.Edit else Icons.Outlined.RateReview, contentDescription = null, modifier = Modifier.size(18.dp))
            Text(if (hasOwnReview) "Edit your review" else "Rate & review", modifier = Modifier.padding(start = 8.dp))
        }
    }
}

/** The community score: the tier pill and the review count, or "No reviews yet"; nothing until it has loaded. */
@Composable
private fun CommunityScore(stats: ScoreStats?) {
    if (stats == null) return
    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
        if (stats.reviewCount > 0) ScoreBadge(stats.averageScore)
        Text(
            if (stats.reviewCount > 0) pluralize(stats.reviewCount, "review") else "No reviews yet",
            style = MaterialTheme.typography.bodyMedium,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
        )
    }
}

/** The overview cut to four lines, expandable by a tap when it is longer. */
@Composable
private fun ExpandableOverview(overview: String) {
    var expanded by rememberSaveable { mutableStateOf(false) }
    var overflows by remember { mutableStateOf(false) }
    // Only clickable when there is more to show
    val expandable = overflows || expanded
    AppCard(
        Modifier.fillMaxWidth().padding(horizontal = 16.dp),
        onClick = if (expandable) ({ expanded = !expanded }) else null,
    ) {
        Column(Modifier.padding(16.dp).animateContentSize()) {
            Text("Overview", style = MaterialTheme.typography.titleSmall, modifier = Modifier.semantics { heading() })
            Text(
                overview,
                style = MaterialTheme.typography.bodyMedium,
                maxLines = if (expanded) Int.MAX_VALUE else 4,
                overflow = TextOverflow.Ellipsis,
                onTextLayout = { if (!expanded) overflows = it.hasVisualOverflow },
                modifier = Modifier.padding(top = 4.dp),
            )
            if (expandable) {
                Text(
                    if (expanded) "Show less" else "Show more",
                    style = MaterialTheme.typography.labelLarge,
                    color = MaterialTheme.colorScheme.primary,
                    modifier = Modifier.padding(top = 6.dp),
                )
            }
        }
    }
}
