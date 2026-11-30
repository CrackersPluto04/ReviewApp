package com.reviewapp.android.ui.home

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyListScope
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.PersonSearch
import androidx.compose.material.icons.filled.PhotoCamera
import androidx.compose.material.icons.outlined.CameraAlt
import androidx.compose.material.icons.outlined.Explore
import androidx.compose.material.icons.outlined.RateReview
import androidx.compose.material3.Button
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.TopAppBarDefaults
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.input.nestedscroll.nestedScroll
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewmodel.compose.viewModel
import com.reviewapp.android.domain.model.FeedReview
import com.reviewapp.android.domain.model.Media
import com.reviewapp.android.domain.model.MediaType
import com.reviewapp.android.domain.model.ScoreStats
import com.reviewapp.android.ui.components.AppLogo
import com.reviewapp.android.ui.components.EmptyState
import com.reviewapp.android.ui.components.ErrorState
import com.reviewapp.android.ui.components.FeedReviewCard
import com.reviewapp.android.ui.components.MediaPosterCard
import com.reviewapp.android.ui.components.MediaPosterCardSkeleton
import com.reviewapp.android.ui.components.RefreshableBox
import com.reviewapp.android.ui.components.ReviewCardSkeleton
import com.reviewapp.android.ui.components.SearchField
import com.reviewapp.android.ui.components.SectionTitle
import com.reviewapp.android.ui.components.TopLevelTopBar
import com.reviewapp.android.ui.components.loadingSemantics
import com.reviewapp.android.ui.notifications.NotificationBell
import com.reviewapp.android.ui.settings.EmailVerificationBanner
import com.reviewapp.android.ui.settings.VerificationBannerViewModel
import com.reviewapp.android.ui.theme.AppTheme

/** The width of a tile in the home rows: the third one peeks in on a phone, so the row reads as scrollable. */
private val ROW_TILE_WIDTH = 150.dp

/**
 * The Home tab (the web's `HomePage`): a hero with the search box and a call to action, rows of popular movies,
 * series and music (each with "See all" to its tab) and the recent reviews, with the email verification banner on
 * top while it applies. Each block loads, fails and retries on its own, with skeletons while it loads. The top
 * bar has the camera recognition, user search and notification entries.
 */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun HomeScreen(
    onSearch: (String) -> Unit,
    onOpenMedia: (Media) -> Unit,
    onOpenReview: (FeedReview) -> Unit,
    onOpenReviewMedia: (FeedReview) -> Unit,
    onOpenProfile: (String) -> Unit,
    onOpenUserSearch: () -> Unit,
    /** Opens the discover tab of a media type ("See all", the call to action). */
    onOpenDiscover: (MediaType) -> Unit,
    onLogin: () -> Unit,
    /** Null while logged out, then there is no bell (and no camera entry). */
    unseenNotifications: Int?,
    onOpenNotifications: () -> Unit,
    onOpenRecognition: () -> Unit,
    viewModel: HomeViewModel = viewModel(factory = HomeViewModel.Factory),
    bannerViewModel: VerificationBannerViewModel = viewModel(factory = VerificationBannerViewModel.Factory),
) {
    val state by viewModel.state.collectAsStateWithLifecycle()
    val scoreStats by viewModel.scoreStats.collectAsStateWithLifecycle()
    val banner by bannerViewModel.state.collectAsStateWithLifecycle()
    var query by rememberSaveable { mutableStateOf("") }
    val isLoggedIn = unseenNotifications != null

    val scrollBehavior = TopAppBarDefaults.pinnedScrollBehavior()
    Scaffold(
        modifier = Modifier.nestedScroll(scrollBehavior.nestedScrollConnection),
        topBar = {
            TopLevelTopBar(
                title = "THE Review App",
                titleContent = { AppLogo() },
                scrollBehavior = scrollBehavior,
                actions = {
                    // Camera recognition (Premium; the screen shows the upsell to Free users), for logged-in users
                    if (isLoggedIn) {
                        IconButton(onClick = onOpenRecognition) {
                            Icon(Icons.Filled.PhotoCamera, contentDescription = "Camera recognition")
                        }
                    }
                    IconButton(onClick = onOpenUserSearch) {
                        Icon(Icons.Filled.PersonSearch, contentDescription = "Find users")
                    }
                    if (unseenNotifications != null) NotificationBell(unseenNotifications, onOpenNotifications)
                },
            )
        },
    ) { padding ->
        RefreshableBox(
            isRefreshing = state.isRefreshing,
            onRefresh = viewModel::refresh,
            modifier = Modifier.fillMaxSize().padding(padding),
        ) {
            LazyColumn(
                contentPadding = PaddingValues(bottom = 24.dp),
                verticalArrangement = Arrangement.spacedBy(16.dp),
                modifier = Modifier.fillMaxSize(),
            ) {
                if (banner.visible) {
                    item(key = "verify-email") {
                        EmailVerificationBanner(bannerViewModel, Modifier.padding(horizontal = 16.dp).padding(top = 8.dp))
                    }
                }
                item(key = "hero") {
                    Hero(
                        query = query,
                        onQueryChange = { query = it },
                        onSearch = { onSearch(query.trim()) },
                        isLoggedIn = isLoggedIn,
                        onDiscover = { onOpenDiscover(MediaType.Movie) },
                        onRecognize = onOpenRecognition,
                        onLogin = onLogin,
                    )
                }
                mediaRow("Popular movies", MediaType.Movie, HomeSection.Movies, state.popularMovies, scoreStats, viewModel, onOpenMedia, onOpenDiscover)
                mediaRow("Popular series", MediaType.Series, HomeSection.Series, state.popularSeries, scoreStats, viewModel, onOpenMedia, onOpenDiscover)
                mediaRow("Popular music", MediaType.Music, HomeSection.Music, state.popularMusic, scoreStats, viewModel, onOpenMedia, onOpenDiscover)

                item(key = "reviews-title") { SectionTitle("Recent reviews", Modifier.padding(horizontal = 16.dp)) }
                val reviews = state.recentReviews
                when {
                    reviews.isInitialLoading -> items(3, key = { "review-skeleton-$it" }) {
                        ReviewCardSkeleton(Modifier.padding(horizontal = 16.dp).loadingSemantics())
                    }
                    reviews.error != null -> item(key = "reviews-error") {
                        ErrorState(reviews.error, { viewModel.retry(HomeSection.Reviews) }, Modifier.fillMaxWidth())
                    }
                    reviews.items.isEmpty() -> item(key = "reviews-empty") {
                        EmptyState("No reviews yet. Be the first to write one!", icon = Icons.Outlined.RateReview)
                    }
                    else -> items(reviews.items, key = { "review-${it.id}" }) { review ->
                        FeedReviewCard(
                            review = review,
                            onClick = { onOpenReview(review) },
                            onOpenMedia = { onOpenReviewMedia(review) },
                            onOpenProfile = onOpenProfile,
                            modifier = Modifier.padding(horizontal = 16.dp),
                        )
                    }
                }
            }
        }
    }
}

/**
 * The hero block (the web's home hero): the welcome in the display font, the tagline, the media search and the
 * call to action: discovering and camera recognition for logged-in users, logging in for visitors.
 */
@Composable
private fun Hero(
    query: String,
    onQueryChange: (String) -> Unit,
    onSearch: () -> Unit,
    isLoggedIn: Boolean,
    onDiscover: () -> Unit,
    onRecognize: () -> Unit,
    onLogin: () -> Unit,
) {
    Column(
        Modifier
            .padding(horizontal = 16.dp)
            .padding(top = 4.dp)
            .fillMaxWidth()
            .background(AppTheme.extendedColors.surfaceSunken, MaterialTheme.shapes.large)
            .border(BorderStroke(1.dp, AppTheme.extendedColors.border), MaterialTheme.shapes.large)
            .padding(horizontal = 20.dp, vertical = 24.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        Text(
            "Welcome to THE Review App!",
            style = MaterialTheme.typography.headlineMedium,
            textAlign = TextAlign.Center,
            modifier = Modifier.semantics { heading() },
        )
        Text(
            "Tons of reviews, different opinions. Time to make your own.",
            style = MaterialTheme.typography.bodyLarge,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
            textAlign = TextAlign.Center,
        )
        SearchField(
            value = query,
            onValueChange = onQueryChange,
            onSearch = onSearch,
            label = "Search movies, series, music",
            modifier = Modifier.padding(top = 4.dp),
        )
        if (isLoggedIn) {
            Button(onClick = onDiscover, modifier = Modifier.fillMaxWidth()) {
                Icon(Icons.Outlined.Explore, contentDescription = null, modifier = Modifier.size(18.dp))
                Text("Find something to review", modifier = Modifier.padding(start = 8.dp))
            }
            OutlinedButton(onClick = onRecognize, modifier = Modifier.fillMaxWidth()) {
                Icon(Icons.Outlined.CameraAlt, contentDescription = null, modifier = Modifier.size(18.dp))
                Text("Recognize from a photo", modifier = Modifier.padding(start = 8.dp))
            }
        } else {
            Button(onClick = onLogin, modifier = Modifier.fillMaxWidth()) { Text("Log in or sign up to start reviewing") }
        }
    }
}

/** A titled row of poster cards with "See all", showing its own skeletons, error with retry and empty state. */
private fun LazyListScope.mediaRow(
    title: String,
    type: MediaType,
    homeSection: HomeSection,
    section: Section<Media>,
    scoreStats: Map<String, ScoreStats>,
    viewModel: HomeViewModel,
    onOpenMedia: (Media) -> Unit,
    onOpenDiscover: (MediaType) -> Unit,
) {
    item(key = "row-$title") {
        Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
            SectionTitle(title, Modifier.padding(start = 16.dp, end = 4.dp)) {
                TextButton(onClick = { onOpenDiscover(type) }) { Text("See all") }
            }
            when {
                section.isInitialLoading -> Row(
                    Modifier.padding(horizontal = 16.dp).loadingSemantics(),
                    horizontalArrangement = Arrangement.spacedBy(12.dp),
                ) {
                    repeat(3) { MediaPosterCardSkeleton(Modifier.width(ROW_TILE_WIDTH), type) }
                }
                section.error != null -> ErrorState(
                    section.error,
                    onRetry = { viewModel.retry(homeSection) },
                    modifier = Modifier.fillMaxWidth(),
                )
                section.items.isEmpty() -> EmptyState("Nothing to show here right now.")
                else -> LazyRow(
                    contentPadding = PaddingValues(horizontal = 16.dp),
                    horizontalArrangement = Arrangement.spacedBy(12.dp),
                ) {
                    items(section.items, key = { it.key }) { media ->
                        MediaPosterCard(
                            media = media,
                            stats = scoreStats[media.key],
                            onNeedStats = viewModel::requestStats,
                            onClick = onOpenMedia,
                            modifier = Modifier.width(ROW_TILE_WIDTH),
                        )
                    }
                }
            }
        }
    }
}
