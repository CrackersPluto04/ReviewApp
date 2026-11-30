package com.reviewapp.android.ui.profile

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyListScope
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.KeyboardArrowRight
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.BrightnessAuto
import androidx.compose.material.icons.filled.Check
import androidx.compose.material.icons.filled.DarkMode
import androidx.compose.material.icons.filled.Edit
import androidx.compose.material.icons.filled.Favorite
import androidx.compose.material.icons.filled.LightMode
import androidx.compose.material.icons.outlined.AccountCircle
import androidx.compose.material.icons.outlined.CollectionsBookmark
import androidx.compose.material.icons.outlined.Edit
import androidx.compose.material.icons.outlined.EmojiEvents
import androidx.compose.material.icons.outlined.PersonAdd
import androidx.compose.material.icons.outlined.PersonOff
import androidx.compose.material.icons.outlined.RateReview
import androidx.compose.material.icons.outlined.Settings
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FilledTonalIconButton
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.PrimaryScrollableTabRow
import androidx.compose.material3.Scaffold
import androidx.compose.material3.SnackbarHost
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.Surface
import androidx.compose.material3.Tab
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.TopAppBarDefaults
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.derivedStateOf
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.input.nestedscroll.nestedScroll
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewmodel.compose.viewModel
import com.reviewapp.android.ui.components.DialogTitle
import com.reviewapp.android.data.local.ThemeMode
import com.reviewapp.android.data.repository.ReviewFilter
import com.reviewapp.android.domain.model.MediaCollection
import com.reviewapp.android.domain.model.MediaType
import com.reviewapp.android.domain.model.ProfileReview
import com.reviewapp.android.domain.model.UserProfile
import com.reviewapp.android.ui.PagedList
import com.reviewapp.android.ui.achievements.AchievementFilterSheet
import com.reviewapp.android.ui.achievements.AchievementRow
import com.reviewapp.android.ui.achievements.AchievementsBar
import com.reviewapp.android.ui.collection.CollectionFormDialog
import com.reviewapp.android.ui.components.AppCard
import com.reviewapp.android.ui.components.BackButton
import com.reviewapp.android.ui.components.DropdownFilterChip
import com.reviewapp.android.ui.components.EmptyState
import com.reviewapp.android.ui.components.ErrorState
import com.reviewapp.android.ui.components.InfiniteListEffect
import com.reviewapp.android.ui.components.LimitedTextField
import com.reviewapp.android.ui.components.ListCardSkeleton
import com.reviewapp.android.ui.components.ListFooter
import com.reviewapp.android.ui.components.LoadingState
import com.reviewapp.android.ui.components.PremiumBadge
import com.reviewapp.android.ui.components.ProfileReviewCard
import com.reviewapp.android.ui.components.RefreshableBox
import com.reviewapp.android.ui.components.ReviewCardSkeleton
import com.reviewapp.android.ui.components.ReviewFilterSheet
import com.reviewapp.android.ui.components.ReviewsBar
import com.reviewapp.android.ui.components.SyncBadge
import com.reviewapp.android.ui.components.TopLevelTopBar
import com.reviewapp.android.ui.components.UserAvatar
import com.reviewapp.android.ui.components.icon
import com.reviewapp.android.ui.components.loadingSemantics
import com.reviewapp.android.ui.settings.EmailVerificationBanner
import com.reviewapp.android.ui.settings.VerificationBannerViewModel
import com.reviewapp.android.ui.theme.AppTheme
import com.reviewapp.android.ui.theme.rememberAppHaptics
import com.reviewapp.android.util.AchievementFilter
import com.reviewapp.android.util.DiscoverOptions
import com.reviewapp.android.util.Validation
import com.reviewapp.android.util.formatDate
import com.reviewapp.android.util.pluralize
import kotlinx.coroutines.launch

/**
 * A user's profile (the web's `ProfileLayout` with the Overview, Reviews, Collections and Achievements tabs): a
 * centred header (the avatar with a gold ring for Premium, the name in the display font, the follower counts as
 * pills, Follow), the bio, then the tabs with their filters as one sticky header. It opens on the Overview unless
 * the route names a tab. Pull to refresh reloads everything in place. The top bar shows the name once the header
 * has scrolled away. Also the Profile tab, where it shows the logged-in user or a login prompt. [onOpenDiscover]
 * is the owner's way out of an empty Overview.
 */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun ProfileScreen(
    onBack: (() -> Unit)?,
    onLogin: () -> Unit,
    onOpenMedia: (MediaType, String) -> Unit,
    onEditReview: (MediaType, String) -> Unit,
    onOpenReview: (Int) -> Unit,
    onOpenFollowList: (username: String, following: Boolean) -> Unit,
    onOpenCollection: (Int) -> Unit,
    onOpenSettings: () -> Unit,
    onOpenDiscover: () -> Unit,
    viewModel: ProfileViewModel = viewModel(factory = ProfileViewModel.Factory),
    bannerViewModel: VerificationBannerViewModel = viewModel(factory = VerificationBannerViewModel.Factory),
) {
    val state by viewModel.state.collectAsStateWithLifecycle()
    val banner by bannerViewModel.state.collectAsStateWithLifecycle()
    val reviews by viewModel.reviews.collectAsStateWithLifecycle()
    val scoreStats by viewModel.scoreStats.collectAsStateWithLifecycle()
    val themeMode by viewModel.themeMode.collectAsStateWithLifecycle()
    val scope = rememberCoroutineScope()
    val snackbarHostState = remember { SnackbarHostState() }
    val listState = rememberLazyListState()
    var showReviewFilters by rememberSaveable { mutableStateOf(false) }
    var showAchievementFilters by rememberSaveable { mutableStateOf(false) }
    val currentOnLogin by rememberUpdatedState(onLogin)

    LaunchedEffect(viewModel) {
        viewModel.events.collect { event ->
            when (event) {
                is ProfileEvent.Message -> snackbarHostState.showSnackbar(event.text)
                ProfileEvent.LoginRequired -> currentOnLogin()
            }
        }
    }
    LaunchedEffect(reviews.refreshError) { reviews.refreshError?.let { snackbarHostState.showSnackbar(it) } }
    InfiniteListEffect(listState) {
        if (state.tab == ProfileTab.Reviews) viewModel.loadMoreReviews()
    }

    val profile = state.profile
    // The header carries the name; the bar takes it over once the header has scrolled away
    val headerIndex by rememberUpdatedState(if (state.isOwner && banner.visible) 1 else 0)
    val headerGone by remember { derivedStateOf { listState.firstVisibleItemIndex > headerIndex } }
    // A link of the Overview opens another tab; when the tabs are pinned, its list starts right below them
    val tabsIndex = headerIndex + 2
    val revealTab = {
        if (listState.firstVisibleItemIndex >= tabsIndex) scope.launch { listState.scrollToItem(tabsIndex) }
    }
    val overviewActions = OverviewActions(
        onSelectTab = { tab ->
            viewModel.selectTab(tab)
            revealTab()
        },
        onOpenReviews = { filter ->
            viewModel.openReviews(filter)
            revealTab()
        },
        onOpenMedia = onOpenMedia,
        onOpenReview = onOpenReview,
        onOpenCollection = onOpenCollection,
        onOpenDiscover = onOpenDiscover,
        onNeedStats = viewModel::requestStats,
        onRetry = viewModel::retryOverview,
        onRetryAchievements = viewModel::retryAchievements,
    )
    val scrollBehavior = TopAppBarDefaults.pinnedScrollBehavior()
    Scaffold(
        modifier = Modifier.nestedScroll(scrollBehavior.nestedScrollConnection),
        topBar = {
            TopLevelTopBar(
                title = when {
                    profile != null && !state.showLoginPrompt && headerGone -> profile.username
                    onBack == null -> "Profile"
                    else -> ""
                },
                scrollBehavior = scrollBehavior,
                navigationIcon = { if (onBack != null) BackButton(onBack) },
                actions = {
                    ThemeMenu(themeMode, viewModel::setThemeMode)
                    if (state.isOwner) {
                        IconButton(onClick = onOpenSettings) { Icon(Icons.Outlined.Settings, contentDescription = "Account settings") }
                    }
                },
            )
        },
        snackbarHost = { SnackbarHost(snackbarHostState) },
    ) { padding ->
        val modifier = Modifier.fillMaxSize().padding(padding)
        when {
            state.showLoginPrompt -> LoginPrompt(onLogin, modifier)
            profile == null && state.isLoading -> Box(modifier) { LoadingState() }
            profile == null -> Box(modifier) {
                if (state.notFound) {
                    EmptyState("User not found.", icon = Icons.Outlined.PersonOff)
                } else {
                    ErrorState(state.error ?: "Could not load this profile.", viewModel::reloadAll, Modifier.fillMaxWidth())
                }
            }
            else -> RefreshableBox(
                isRefreshing = state.isRefreshing || reviews.isRefreshing,
                onRefresh = viewModel::refresh,
                modifier = modifier,
            ) {
                LazyColumn(
                    state = listState,
                    contentPadding = PaddingValues(bottom = 24.dp),
                    verticalArrangement = Arrangement.spacedBy(12.dp),
                    modifier = Modifier.fillMaxSize(),
                ) {
                    if (state.isOwner && banner.visible) {
                        item(key = "verify-email") {
                            EmailVerificationBanner(bannerViewModel, Modifier.padding(horizontal = 16.dp).padding(top = 8.dp))
                        }
                    }
                    item(key = "header") {
                        ProfileHeader(
                            profile = profile,
                            isOwner = state.isOwner,
                            isFollowBusy = state.isFollowBusy,
                            onToggleFollow = viewModel::toggleFollow,
                            onOpenFollowList = { following -> onOpenFollowList(profile.username, following) },
                            onEditAvatar = viewModel::openAvatarDialog,
                        )
                    }
                    item(key = "bio") {
                        BioCard(
                            profile = profile,
                            isOwner = state.isOwner,
                            draft = state.edits.bioDraft,
                            isSaving = state.edits.isSavingBio,
                            onEdit = viewModel::startEditBio,
                            onDraftChange = viewModel::updateBioDraft,
                            onCancel = viewModel::cancelEditBio,
                            onSave = viewModel::saveBio,
                        )
                    }
                    // One sticky item: separate sticky headers would push each other away instead of stacking
                    stickyHeader(key = "tabs") {
                        TabsHeader(
                            state = state,
                            totalReviews = reviews.totalCount,
                            onSelectTab = viewModel::selectTab,
                            onFilterChange = viewModel::updateReviewFilter,
                            onOpenReviewFilters = { showReviewFilters = true },
                            onSortCollections = viewModel::updateCollectionSort,
                            onOpenAchievementFilters = { showAchievementFilters = true },
                            onAchievementFilterChange = viewModel::updateAchievementFilter,
                        )
                    }
                    when (state.tab) {
                        ProfileTab.Overview -> overviewItems(state, scoreStats, overviewActions)
                        ProfileTab.Reviews -> reviewItems(
                            reviews = reviews,
                            filterIsDefault = state.reviewFilter.isDefault,
                            onOpenMedia = onOpenMedia,
                            onEditReview = onEditReview,
                            onOpenReview = onOpenReview,
                            viewModel = viewModel,
                        )
                        ProfileTab.Collections -> collectionItems(
                            collections = state.collections,
                            isOwner = state.isOwner,
                            onRetry = viewModel::retryCollections,
                            onCreate = { viewModel.showCreateCollection(true) },
                            onOpenCollection = onOpenCollection,
                        )
                        ProfileTab.Achievements -> achievementItems(
                            state.achievements,
                            onRetry = viewModel::retryAchievements,
                            onResetFilter = { viewModel.updateAchievementFilter(AchievementFilter()) },
                        )
                    }
                }
            }
        }
    }

    if (showReviewFilters) {
        ReviewFilterSheet(
            filter = state.reviewFilter,
            onApply = {
                viewModel.updateReviewFilter(it)
                showReviewFilters = false
            },
            onDismiss = { showReviewFilters = false },
        )
    }
    if (showAchievementFilters) {
        AchievementFilterSheet(
            filter = state.achievements.filter,
            onApply = {
                viewModel.updateAchievementFilter(it)
                showAchievementFilters = false
            },
            onDismiss = { showAchievementFilters = false },
        )
    }
    ProfileDialogs(state, viewModel)
}

/** The Reviews tab's rows: skeletons, error, empty and the review cards with the list footer. */
private fun LazyListScope.reviewItems(
    reviews: PagedList<ProfileReview>,
    filterIsDefault: Boolean,
    onOpenMedia: (MediaType, String) -> Unit,
    onEditReview: (MediaType, String) -> Unit,
    onOpenReview: (Int) -> Unit,
    viewModel: ProfileViewModel,
) {
    when {
        reviews.isInitialLoading -> items(3, key = { "review-skeleton-$it" }) {
            ReviewCardSkeleton(Modifier.padding(horizontal = 16.dp).loadingSemantics())
        }
        reviews.items.isEmpty() && reviews.error != null -> item { ErrorState(reviews.error, viewModel::retryReviews) }
        reviews.isEmpty -> item {
            EmptyState(if (filterIsDefault) "No reviews yet." else "No reviews match these filters.", icon = Icons.Outlined.RateReview)
        }
        else -> {
            items(reviews.items, key = { "review-${it.id}" }) { review ->
                ProfileReviewCard(
                    review = review,
                    onClick = { onOpenReview(review.id) },
                    onOpenMedia = { onOpenMedia(review.mediaType, review.externalApiId) },
                    onEdit = { onEditReview(review.mediaType, review.externalApiId) },
                    onDelete = { viewModel.askDeleteReview(review) },
                    modifier = Modifier.padding(horizontal = 16.dp),
                )
            }
            item { ListFooter(reviews, viewModel::retryReviews) }
        }
    }
}

/** The Collections tab's rows; the owner's list starts with "New collection". */
private fun LazyListScope.collectionItems(
    collections: CollectionsState,
    isOwner: Boolean,
    onRetry: () -> Unit,
    onCreate: () -> Unit,
    onOpenCollection: (Int) -> Unit,
) {
    when {
        collections.items.isEmpty() && collections.isLoading -> items(3, key = { "collection-skeleton-$it" }) {
            ListCardSkeleton(Modifier.padding(horizontal = 16.dp).loadingSemantics())
        }
        collections.items.isEmpty() && collections.error != null -> item { ErrorState(collections.error, onRetry) }
        else -> {
            if (isOwner) item(key = "new-collection") { NewCollectionCard(onCreate) }
            if (collections.items.isEmpty()) {
                item(key = "collections-empty") { EmptyState("No collections yet.", icon = Icons.Outlined.CollectionsBookmark) }
            }
            items(collections.items, key = { "collection-${it.id}" }) { collection ->
                CollectionCard(collection, onClick = { onOpenCollection(collection.id) })
            }
        }
    }
}

/** The Achievements tab's rows; skeletons show until the first load finished, "no match" offers a filter reset. */
private fun LazyListScope.achievementItems(
    achievements: AchievementsState,
    onRetry: () -> Unit,
    onResetFilter: () -> Unit,
) {
    val shown = achievements.shown
    when {
        achievements.items.isEmpty() && (achievements.isLoading || !achievements.loaded && achievements.error == null) ->
            items(3, key = { "achievement-skeleton-$it" }) {
                ListCardSkeleton(Modifier.padding(horizontal = 16.dp).loadingSemantics())
            }
        achievements.items.isEmpty() && achievements.error != null -> item { ErrorState(achievements.error, onRetry) }
        achievements.items.isEmpty() -> item { EmptyState("No achievements yet.", icon = Icons.Outlined.EmojiEvents) }
        shown.isEmpty() -> item {
            EmptyState(
                "No achievements match these filters.",
                icon = Icons.Outlined.EmojiEvents,
                action = { OutlinedButton(onClick = onResetFilter) { Text("Clear filters") } },
            )
        }
        else -> items(shown, key = { "achievement-${it.groupCode}" }) { achievement ->
            AchievementRow(achievement, Modifier.padding(horizontal = 16.dp).animateItem())
        }
    }
}

/** What the Profile tab shows to a logged-out user. */
@Composable
private fun LoginPrompt(onLogin: () -> Unit, modifier: Modifier) {
    Box(modifier, contentAlignment = Alignment.Center) {
        EmptyState(
            "Log in to see your profile, reviews, collections and achievements.",
            icon = Icons.Outlined.AccountCircle,
            action = { Button(onClick = onLogin) { Text("Log in or sign up") } },
        )
    }
}

/**
 * The centred header: the avatar (a gold ring for Premium, the owner's edit button), the name in the display
 * font with the Premium badge and the join date, the follower / following pills and, on someone else's profile,
 * Follow / Unfollow.
 */
@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun ProfileHeader(
    profile: UserProfile,
    isOwner: Boolean,
    isFollowBusy: Boolean,
    onToggleFollow: () -> Unit,
    onOpenFollowList: (following: Boolean) -> Unit,
    onEditAvatar: () -> Unit,
) {
    Column(
        Modifier.fillMaxWidth().padding(horizontal = 16.dp).padding(top = 8.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        ProfileAvatar(profile, isOwner, onEditAvatar)
        Column(horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(6.dp)) {
            Text(
                profile.username,
                style = MaterialTheme.typography.headlineMedium,
                textAlign = TextAlign.Center,
                maxLines = 2,
                overflow = TextOverflow.Ellipsis,
                modifier = Modifier.semantics { heading() },
            )
            FlowRow(
                horizontalArrangement = Arrangement.spacedBy(8.dp, Alignment.CenterHorizontally),
                verticalArrangement = Arrangement.spacedBy(4.dp),
                itemVerticalAlignment = Alignment.CenterVertically,
            ) {
                if (profile.isPremium) PremiumBadge()
                formatDate(profile.joinedAt)?.let {
                    Text("Joined $it", style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
                }
            }
        }
        // The pills wrap onto two lines at large font sizes instead of breaking "Following" mid-word
        FlowRow(
            horizontalArrangement = Arrangement.spacedBy(8.dp, Alignment.CenterHorizontally),
            verticalArrangement = Arrangement.spacedBy(8.dp),
        ) {
            StatPill(profile.followersCount, "Followers") { onOpenFollowList(false) }
            StatPill(profile.followingCount, "Following") { onOpenFollowList(true) }
        }
        if (!isOwner) FollowButton(profile.isFollowed, isFollowBusy, onToggleFollow)
    }
}

/** The 96 dp avatar; Premium members get the gold ring of the web's header, the owner a small edit button. */
@Composable
private fun ProfileAvatar(profile: UserProfile, isOwner: Boolean, onEditAvatar: () -> Unit) {
    Box {
        val ring = if (profile.isPremium) AppTheme.extendedColors.premium else AppTheme.extendedColors.border
        UserAvatar(
            profile.username,
            profile.profilePictureUrl,
            size = 96.dp,
            modifier = Modifier.border(BorderStroke(if (profile.isPremium) 3.dp else 1.dp, ring), CircleShape).padding(4.dp),
        )
        if (isOwner) {
            FilledTonalIconButton(
                onClick = onEditAvatar,
                modifier = Modifier.size(36.dp).align(Alignment.BottomEnd),
            ) {
                Icon(Icons.Filled.Edit, contentDescription = "Change profile picture", modifier = Modifier.size(18.dp))
            }
        }
    }
}

/** A tappable count pill ("12 Followers") that opens the follower or following list. */
@Composable
private fun StatPill(count: Int, label: String, onClick: () -> Unit) {
    Surface(
        onClick = onClick,
        shape = MaterialTheme.shapes.small,
        color = MaterialTheme.colorScheme.surfaceContainerHigh,
        modifier = Modifier.semantics(mergeDescendants = true) { contentDescription = "$count $label" },
    ) {
        Row(Modifier.padding(horizontal = 16.dp, vertical = 10.dp), verticalAlignment = Alignment.CenterVertically) {
            Text(count.toString(), style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)
            Spacer(Modifier.width(6.dp))
            Text(label, style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant, maxLines = 1, softWrap = false)
        }
    }
}

/** Full-width Follow (filled) / Unfollow (outlined), as on the web, with a toggle haptic. */
@Composable
private fun FollowButton(isFollowed: Boolean, isBusy: Boolean, onToggle: () -> Unit) {
    val haptics = rememberAppHaptics()
    val onClick = {
        haptics.toggle(!isFollowed)
        onToggle()
    }
    val modifier = Modifier.fillMaxWidth().height(48.dp)
    if (isFollowed) {
        OutlinedButton(onClick = onClick, enabled = !isBusy, modifier = modifier) { Text("Unfollow") }
    } else {
        Button(onClick = onClick, enabled = !isBusy, modifier = modifier) {
            Icon(Icons.Outlined.PersonAdd, contentDescription = null, modifier = Modifier.size(18.dp))
            Spacer(Modifier.width(8.dp))
            Text("Follow")
        }
    }
}

/** The bio, with an inline editor for the owner while [draft] is not `null`. */
@Composable
private fun BioCard(
    profile: UserProfile,
    isOwner: Boolean,
    draft: String?,
    isSaving: Boolean,
    onEdit: () -> Unit,
    onDraftChange: (String) -> Unit,
    onCancel: () -> Unit,
    onSave: () -> Unit,
) {
    AppCard(Modifier.fillMaxWidth().padding(horizontal = 16.dp)) {
        if (draft != null) {
            Column(Modifier.padding(12.dp)) {
                LimitedTextField(
                    value = draft,
                    onValueChange = onDraftChange,
                    label = "Bio",
                    maxLength = Validation.MAX_BIO_LENGTH,
                    minLines = 3,
                    placeholder = "Write something about yourself...",
                )
                Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.End) {
                    TextButton(onClick = onCancel, enabled = !isSaving) { Text("Cancel") }
                    Spacer(Modifier.width(8.dp))
                    Button(onClick = onSave, enabled = !isSaving && draft.length <= Validation.MAX_BIO_LENGTH) {
                        if (isSaving) CircularProgressIndicator(Modifier.size(18.dp), strokeWidth = 2.dp) else Text("Save")
                    }
                }
            }
        } else {
            Row(Modifier.padding(start = 16.dp, top = 8.dp, bottom = 8.dp, end = 4.dp), verticalAlignment = Alignment.CenterVertically) {
                val empty = profile.bio.isBlank()
                Text(
                    if (empty) "Welcome to ${profile.username}'s profile!" else profile.bio,
                    style = MaterialTheme.typography.bodyMedium,
                    fontStyle = if (empty) FontStyle.Italic else FontStyle.Normal,
                    color = if (empty) MaterialTheme.colorScheme.onSurfaceVariant else MaterialTheme.colorScheme.onSurface,
                    modifier = Modifier.weight(1f).padding(vertical = 8.dp),
                )
                if (isOwner) {
                    IconButton(onClick = onEdit) { Icon(Icons.Outlined.Edit, contentDescription = "Edit bio") }
                }
            }
        }
    }
}

/**
 * The tab row and the active tab's bar, as one item so it can be a single sticky header. The tabs scroll
 * sideways when the labels don't fit (large font sizes) instead of wrapping.
 */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun TabsHeader(
    state: ProfileUiState,
    totalReviews: Int,
    onSelectTab: (ProfileTab) -> Unit,
    onFilterChange: (ReviewFilter) -> Unit,
    onOpenReviewFilters: () -> Unit,
    onSortCollections: (String) -> Unit,
    onOpenAchievementFilters: () -> Unit,
    onAchievementFilterChange: (AchievementFilter) -> Unit,
) {
    Surface(color = MaterialTheme.colorScheme.background, modifier = Modifier.fillMaxWidth()) {
        Column(Modifier.padding(bottom = 8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            PrimaryScrollableTabRow(
                selectedTabIndex = state.tab.ordinal,
                containerColor = MaterialTheme.colorScheme.background,
                edgePadding = 8.dp,
            ) {
                ProfileTab.entries.forEach { tab ->
                    Tab(
                        selected = state.tab == tab,
                        onClick = { onSelectTab(tab) },
                        text = { Text(tab.label, maxLines = 1) },
                        unselectedContentColor = MaterialTheme.colorScheme.onSurfaceVariant,
                    )
                }
            }
            when (state.tab) {
                // The Overview's blocks have their own headings, nothing to filter or sort
                ProfileTab.Overview -> Unit
                ProfileTab.Reviews -> ReviewsBar(
                    totalCount = totalReviews,
                    filter = state.reviewFilter,
                    onOpenFilters = onOpenReviewFilters,
                    onClear = { onFilterChange(ReviewFilter()) },
                )
                ProfileTab.Collections -> Row(
                    Modifier.fillMaxWidth().padding(horizontal = 16.dp),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Text(
                        "Collections (${state.collections.items.size})",
                        style = MaterialTheme.typography.titleLarge,
                        maxLines = 2,
                        modifier = Modifier.weight(1f).semantics { heading() },
                    )
                    DropdownFilterChip(
                        label = "Sort",
                        options = DiscoverOptions.collectionSortOptions,
                        selected = state.collections.sortBy,
                        onSelect = { onSortCollections(it ?: DiscoverOptions.DEFAULT_COLLECTION_SORT) },
                        highlighted = state.collections.sortBy != DiscoverOptions.DEFAULT_COLLECTION_SORT,
                    )
                }
                ProfileTab.Achievements -> AchievementsBar(
                    items = state.achievements.items,
                    filter = state.achievements.filter,
                    onOpenFilters = onOpenAchievementFilters,
                    onClear = { onAchievementFilterChange(AchievementFilter()) },
                )
            }
        }
    }
}

/** The owner's first row of the Collections tab: a card on the page tone that opens the new collection form. */
@Composable
private fun NewCollectionCard(onClick: () -> Unit) {
    AppCard(
        onClick = onClick,
        containerColor = MaterialTheme.colorScheme.surface,
        modifier = Modifier.fillMaxWidth().padding(horizontal = 16.dp),
    ) {
        Row(Modifier.padding(16.dp), verticalAlignment = Alignment.CenterVertically) {
            IconTile(Icons.Filled.Add, MaterialTheme.colorScheme.primaryContainer, MaterialTheme.colorScheme.onPrimaryContainer)
            Spacer(Modifier.width(16.dp))
            Text("New collection", style = MaterialTheme.typography.titleMedium, color = MaterialTheme.colorScheme.primary)
        }
    }
}

/** A collection in the Collections tab: an icon tile, the name, size and visibility, and its sync marker. */
@Composable
private fun CollectionCard(collection: MediaCollection, onClick: () -> Unit) {
    AppCard(onClick = onClick, modifier = Modifier.fillMaxWidth().padding(horizontal = 16.dp)) {
        Row(Modifier.padding(16.dp), verticalAlignment = Alignment.CenterVertically) {
            if (collection.isDefault) {
                IconTile(Icons.Filled.Favorite, AppTheme.extendedColors.errorContainer, AppTheme.extendedColors.favourite)
            } else {
                IconTile(Icons.Outlined.CollectionsBookmark, MaterialTheme.colorScheme.secondaryContainer, MaterialTheme.colorScheme.onSecondaryContainer)
            }
            Spacer(Modifier.width(16.dp))
            Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(2.dp)) {
                Text(
                    collection.name,
                    style = MaterialTheme.typography.titleMedium,
                    fontWeight = FontWeight.SemiBold,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis,
                )
                Row(verticalAlignment = Alignment.CenterVertically) {
                    if (collection.isOwner) {
                        Icon(
                            collection.visibility.icon,
                            contentDescription = null,
                            tint = MaterialTheme.colorScheme.onSurfaceVariant,
                            modifier = Modifier.size(14.dp),
                        )
                        Spacer(Modifier.width(4.dp))
                    }
                    Text(
                        listOfNotNull(
                            pluralize(collection.mediaCount, "title", "titles"),
                            collection.visibility.label.takeIf { collection.isOwner },
                        ).joinToString(" · "),
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis,
                    )
                }
                SyncBadge(collection.syncState, Modifier.padding(top = 2.dp))
            }
            Icon(Icons.AutoMirrored.Filled.KeyboardArrowRight, contentDescription = null, tint = MaterialTheme.colorScheme.onSurfaceVariant)
        }
    }
}

/** A 48 dp rounded square with an icon, the leading visual of the collection rows. */
@Composable
private fun IconTile(icon: ImageVector, container: Color, content: Color) {
    Box(
        Modifier.size(48.dp).background(container, MaterialTheme.shapes.medium),
        contentAlignment = Alignment.Center,
    ) {
        Icon(icon, contentDescription = null, tint = content)
    }
}

/** The top bar's theme (system / light / dark) menu. */
@Composable
private fun ThemeMenu(mode: ThemeMode, onSelect: (ThemeMode) -> Unit) {
    var expanded by remember { mutableStateOf(false) }
    Box {
        IconButton(onClick = { expanded = true }) { Icon(mode.icon, contentDescription = "Theme") }
        DropdownMenu(expanded = expanded, onDismissRequest = { expanded = false }) {
            ThemeMode.entries.forEach { option ->
                DropdownMenuItem(
                    text = { Text(option.label) },
                    leadingIcon = { Icon(option.icon, null) },
                    trailingIcon = { if (option == mode) Icon(Icons.Filled.Check, null) },
                    onClick = {
                        expanded = false
                        onSelect(option)
                    },
                )
            }
        }
    }
}

private val ThemeMode.icon: ImageVector
    get() = when (this) {
        ThemeMode.System -> Icons.Filled.BrightnessAuto
        ThemeMode.Light -> Icons.Filled.LightMode
        ThemeMode.Dark -> Icons.Filled.DarkMode
    }

/** The owner's dialogs: profile picture URL, delete review confirmation and the new collection form. */
@Composable
private fun ProfileDialogs(state: ProfileUiState, viewModel: ProfileViewModel) {
    val edits = state.edits
    edits.avatarDraft?.let { draft ->
        AlertDialog(
            onDismissRequest = { if (!edits.isSavingAvatar) viewModel.closeAvatarDialog() },
            title = { DialogTitle("Profile picture") },
            text = {
                Column(horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(12.dp)) {
                    UserAvatar(
                        state.profile?.username.orEmpty(),
                        draft.trim().takeIf { Validation.isValidImageUrl(it) },
                        size = 96.dp,
                    )
                    OutlinedTextField(
                        value = draft,
                        onValueChange = viewModel::updateAvatarDraft,
                        label = { Text("Image URL") },
                        supportingText = { Text(edits.avatarError ?: "Paste a direct link to an image.") },
                        isError = edits.avatarError != null,
                        singleLine = true,
                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Uri),
                        modifier = Modifier.fillMaxWidth(),
                    )
                }
            },
            confirmButton = {
                TextButton(onClick = viewModel::saveAvatar, enabled = !edits.isSavingAvatar && draft.isNotBlank()) {
                    if (edits.isSavingAvatar) CircularProgressIndicator(Modifier.size(18.dp), strokeWidth = 2.dp) else Text("Save")
                }
            },
            dismissButton = {
                TextButton(onClick = viewModel::closeAvatarDialog, enabled = !edits.isSavingAvatar) { Text("Cancel") }
            },
        )
    }

    edits.reviewToDelete?.let { review ->
        AlertDialog(
            onDismissRequest = { if (!edits.isDeletingReview) viewModel.askDeleteReview(null) },
            title = { DialogTitle("Delete review?") },
            text = { Text("Your review of ${review.mediaTitle} will be deleted with its replies. This can't be undone.") },
            confirmButton = {
                TextButton(onClick = viewModel::deleteReview, enabled = !edits.isDeletingReview) {
                    Text("Delete", color = MaterialTheme.colorScheme.error)
                }
            },
            dismissButton = {
                TextButton(onClick = { viewModel.askDeleteReview(null) }, enabled = !edits.isDeletingReview) { Text("Cancel") }
            },
        )
    }

    if (edits.showCreateCollection) {
        CollectionFormDialog(
            title = "New collection",
            confirmLabel = "Create",
            isSaving = edits.isCreatingCollection,
            error = edits.createCollectionError,
            onConfirm = viewModel::createCollection,
            onDismiss = { viewModel.showCreateCollection(false) },
        )
    }
}
