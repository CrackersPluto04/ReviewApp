package com.reviewapp.android.ui.profile

import androidx.lifecycle.ViewModel
import androidx.lifecycle.ViewModelProvider
import androidx.lifecycle.createSavedStateHandle
import androidx.lifecycle.viewModelScope
import androidx.lifecycle.viewmodel.initializer
import androidx.lifecycle.viewmodel.viewModelFactory
import com.reviewapp.android.data.AuthState
import com.reviewapp.android.data.SessionManager
import com.reviewapp.android.data.local.SettingsStore
import com.reviewapp.android.data.local.ThemeMode
import com.reviewapp.android.data.remote.ApiResult
import com.reviewapp.android.data.repository.AchievementRepository
import com.reviewapp.android.data.repository.CollectionRepository
import com.reviewapp.android.data.repository.ReplyRepository
import com.reviewapp.android.data.repository.ReviewFilter
import com.reviewapp.android.data.repository.ReviewRepository
import com.reviewapp.android.data.repository.UserRepository
import com.reviewapp.android.di.appContainer
import com.reviewapp.android.data.remote.map
import com.reviewapp.android.domain.model.Achievement
import com.reviewapp.android.domain.model.Media
import com.reviewapp.android.domain.model.MediaCollection
import com.reviewapp.android.domain.model.ProfileReview
import com.reviewapp.android.domain.model.ScoreStats
import com.reviewapp.android.domain.model.UserProfile
import com.reviewapp.android.domain.model.UserStats
import com.reviewapp.android.domain.model.Visibility
import com.reviewapp.android.ui.PagedList
import com.reviewapp.android.ui.PagedLoader
import com.reviewapp.android.ui.navigation.ProfileRoute
import com.reviewapp.android.util.AchievementFilter
import com.reviewapp.android.util.DiscoverOptions
import com.reviewapp.android.util.ProfileOverview
import com.reviewapp.android.util.Validation
import kotlinx.coroutines.Job
import kotlinx.coroutines.async
import kotlinx.coroutines.channels.Channel
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.distinctUntilChanged
import kotlinx.coroutines.flow.drop
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.flow.receiveAsFlow
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch

/** The tabs of a profile; the name is what a route or notification passes to open on one. Overview is the default. */
enum class ProfileTab(val label: String) {
    Overview("Overview"), Reviews("Reviews"), Collections("Collections"), Achievements("Achievements");

    companion object {
        /** The tab with this enum name, or `null` for an unknown or missing name. */
        fun fromName(name: String?): ProfileTab? = entries.firstOrNull { it.name == name }
    }
}

/**
 * One block of the Overview tab, which loads, fails and retries on its own (like the web's `useLoad`). A refresh
 * keeps [data] while it runs; [error] is only set when there is nothing to show.
 */
data class OverviewBlock<T>(val data: T? = null, val isLoading: Boolean = false, val error: String? = null) {
    /** Loading with nothing to show yet: the block shows its skeleton. */
    val isInitialLoading: Boolean get() = data == null && isLoading
}

/** The first titles of the user's Favourites; [collectionId] is null when the viewer can't see it. */
data class FavouritesPreview(val collectionId: Int?, val items: List<Media>)

/** The Overview tab's blocks (the top achievements come from [AchievementsState]). */
data class OverviewState(
    val stats: OverviewBlock<UserStats> = OverviewBlock(),
    /** The user's highest-scored reviews, at most [ProfileOverview.ROW_SIZE]. */
    val topRated: OverviewBlock<List<ProfileReview>> = OverviewBlock(),
    /** The user's newest reviews, at most [ProfileOverview.RECENT_COUNT]. */
    val recent: OverviewBlock<List<ProfileReview>> = OverviewBlock(),
    val favourites: OverviewBlock<FavouritesPreview> = OverviewBlock(),
    /** The first load started, so the tab is not loaded again on every visit (the profile's changes reload it). */
    val loaded: Boolean = false,
) {
    /** This state with [section]'s block emptied and loading (its skeleton shows). */
    fun loading(section: OverviewSection): OverviewState = when (section) {
        OverviewSection.Stats -> copy(stats = OverviewBlock(isLoading = true))
        OverviewSection.TopRated -> copy(topRated = OverviewBlock(isLoading = true))
        OverviewSection.Recent -> copy(recent = OverviewBlock(isLoading = true))
        OverviewSection.Favourites -> copy(favourites = OverviewBlock(isLoading = true))
    }
}

/** A block of the Overview tab that has its own request (and retry). */
enum class OverviewSection { Stats, TopRated, Recent, Favourites }

/** Loaded the first time the tab is opened; filtered and sorted locally like on the web. */
data class AchievementsState(
    val items: List<Achievement> = emptyList(),
    val filter: AchievementFilter = AchievementFilter(),
    val isLoading: Boolean = false,
    val error: String? = null,
    /** The first load finished, so the tab is not loaded again on every visit. */
    val loaded: Boolean = false,
) {
    /** The achievements after the filter and sort. */
    val shown: List<Achievement> get() = filter.apply(items)
}

/** The Collections tab's list and its sort. */
data class CollectionsState(
    val items: List<MediaCollection> = emptyList(),
    val sortBy: String = DiscoverOptions.DEFAULT_COLLECTION_SORT,
    val isLoading: Boolean = false,
    val error: String? = null,
)

/** One of the owner's dialogs/edits that is open on the profile. */
data class ProfileEdits(
    /** The bio being edited inline; `null` when not editing. */
    val bioDraft: String? = null,
    val isSavingBio: Boolean = false,
    /** The picture URL in the dialog; `null` when the dialog is closed. */
    val avatarDraft: String? = null,
    val isSavingAvatar: Boolean = false,
    val avatarError: String? = null,
    val reviewToDelete: ProfileReview? = null,
    val isDeletingReview: Boolean = false,
    val showCreateCollection: Boolean = false,
    val isCreatingCollection: Boolean = false,
    val createCollectionError: String? = null,
)

/** Everything the profile screen shows: the profile, the tab and its filters, and the owner's edits. */
data class ProfileUiState(
    /** The Profile tab of a logged-out user: shows the login prompt instead of a profile. */
    val showLoginPrompt: Boolean = false,
    val isLoggedIn: Boolean = false,
    val currentUserId: Int? = null,
    val profile: UserProfile? = null,
    val isLoading: Boolean = true,
    val error: String? = null,
    val notFound: Boolean = false,
    val tab: ProfileTab = ProfileTab.Overview,
    val overview: OverviewState = OverviewState(),
    val reviewFilter: ReviewFilter = ReviewFilter(),
    val collections: CollectionsState = CollectionsState(),
    val achievements: AchievementsState = AchievementsState(),
    /** A follow / unfollow request is running; further taps are ignored. */
    val isFollowBusy: Boolean = false,
    /** Pull to refresh is reloading the profile, collections and achievements (the reviews have their own flag). */
    val isRefreshing: Boolean = false,
    val edits: ProfileEdits = ProfileEdits(),
) {
    /** The logged-in user is looking at their own profile (owner-only actions show). */
    val isOwner: Boolean get() = profile != null && profile.id == currentUserId
}

/** One-off results of the profile screen. */
sealed interface ProfileEvent {
    /** A message for the snackbar. */
    data class Message(val text: String) : ProfileEvent

    /** A logged-out user tried something that needs a login; the screen opens the login. */
    data object LoginRequired : ProfileEvent
}

/**
 * A user's profile with the Overview, Reviews, Collections and Achievements tabs. [fixedUsername] is the route's
 * user; when it's null (the Profile tab) it follows the logged-in user and shows a login prompt when
 * logged out. [initialTab] opens the profile on that tab (e.g. from an achievement notification).
 * [requestSync] asks the offline sync to run (a no-op while the offline mode is off); the owner's pull to refresh
 * uses it so changes made elsewhere arrive in the offline copy too.
 */
class ProfileViewModel(
    private val fixedUsername: String?,
    initialTab: ProfileTab?,
    private val sessionManager: SessionManager,
    private val userRepository: UserRepository,
    private val reviewRepository: ReviewRepository,
    private val collectionRepository: CollectionRepository,
    private val replyRepository: ReplyRepository,
    private val achievementRepository: AchievementRepository,
    private val settingsStore: SettingsStore,
    private val requestSync: () -> Unit,
) : ViewModel() {

    private val _state = MutableStateFlow(ProfileUiState(tab = initialTab ?: ProfileTab.Overview))
    val state: StateFlow<ProfileUiState> = _state.asStateFlow()

    /** The community scores of the Favourites row's titles, filled by [requestStats]. */
    val scoreStats: StateFlow<Map<String, ScoreStats>> = reviewRepository.scoreStats

    /** The theme setting, shown in the top bar's menu. */
    val themeMode: StateFlow<ThemeMode> = settingsStore.themeMode
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), ThemeMode.System)

    private val _events = Channel<ProfileEvent>(Channel.BUFFERED)
    val events = _events.receiveAsFlow()

    /** The profile being shown; for the Profile tab it is the logged-in user's current name. */
    private var username: String? = fixedUsername

    private val reviewsLoader = PagedLoader<ProfileReview>(viewModelScope, itemKey = { it.id }) { page ->
        val user = username ?: return@PagedLoader ApiResult.Error("No user.")
        userRepository.reviews(user, _state.value.reviewFilter, page)
    }
    val reviews: StateFlow<PagedList<ProfileReview>> = reviewsLoader.state

    private var profileJob: Job? = null
    private var collectionsJob: Job? = null
    private var achievementsJob: Job? = null
    private val overviewJobs = mutableMapOf<OverviewSection, Job>()

    init {
        // What the profile shows depends on who is looking (follow state, private/followers-only
        // content), so everything reloads when the logged-in user changes
        viewModelScope.launch {
            sessionManager.state.distinctUntilChanged { old, new -> old.userId == new.userId && old::class == new::class }
                .collect { auth -> onAuthChanged(auth) }
        }
        if (fixedUsername == null) {
            viewModelScope.launch {
                // Renamed in the account settings: the Profile tab follows the new name
                sessionManager.state.collect { auth ->
                    val user = (auth as? AuthState.LoggedIn)?.user ?: return@collect
                    val current = username
                    if (current != null && user.id == _state.value.currentUserId && user.username != current) {
                        username = user.username
                        reloadAll()
                    }
                }
            }
        }
        viewModelScope.launch {
            // Counts changed (here or in a follower list), refresh them without a loading state
            userRepository.followChanges.collect { loadProfile(quiet = true) }
        }
        viewModelScope.launch {
            // Subscribed or Premium ended: the owner's badge follows it
            sessionManager.state
                .map { auth -> (auth as? AuthState.LoggedIn)?.user?.let { it.id to it.isPremium } }
                .distinctUntilChanged()
                .drop(1)
                .collect { if (_state.value.isOwner) loadProfile(quiet = true) }
        }
        viewModelScope.launch {
            // Created/edited from the review form reloads; deletions are removed locally
            reviewRepository.changes.collect { change ->
                when {
                    // Deleted on the review page (deleting here already removed it)
                    change.deleted -> change.reviewId?.let { reviewsLoader.remove(it) }
                    _state.value.isOwner -> reviewsLoader.reload()
                }
                if (_state.value.isOwner) reloadOverview(OverviewSection.Stats, OverviewSection.TopRated, OverviewSection.Recent)
            }
        }
        viewModelScope.launch {
            collectionRepository.changes.collect {
                if (_state.value.isOwner) {
                    loadCollections()
                    reloadOverview(OverviewSection.Stats, OverviewSection.Favourites)
                }
            }
        }
        viewModelScope.launch {
            // Replies written on the review page update the counts without a reload
            replyRepository.replyCountChanges.collect { change ->
                reviewsLoader.update(change.reviewId) { it.copy(replyCount = (it.replyCount + change.delta).coerceAtLeast(0)) }
            }
        }
        viewModelScope.launch {
            // The owner just earned a tier (the unlock banner shows it), refresh the progress
            achievementRepository.unlocks.collect {
                if (_state.value.isOwner && _state.value.achievements.loaded) loadAchievements()
                if (_state.value.isOwner) reloadOverview(OverviewSection.Stats)
            }
        }
    }

    private val AuthState.userId: Int? get() = (this as? AuthState.LoggedIn)?.user?.id

    private fun onAuthChanged(auth: AuthState) {
        val user = (auth as? AuthState.LoggedIn)?.user
        _state.update { it.copy(isLoggedIn = user != null, currentUserId = user?.id, edits = ProfileEdits()) }
        if (fixedUsername != null) {
            if (auth != AuthState.Loading) reloadAll()
            return
        }
        when (auth) {
            AuthState.Loading -> _state.update { it.copy(isLoading = true, showLoginPrompt = false) }
            AuthState.LoggedOut -> {
                username = null
                profileJob?.cancel()
                collectionsJob?.cancel()
                achievementsJob?.cancel()
                cancelOverview()
                reviewsLoader.reset()
                _state.value = ProfileUiState(showLoginPrompt = true, isLoading = false)
            }
            is AuthState.LoggedIn -> {
                username = auth.user.username
                _state.update { it.copy(showLoginPrompt = false) }
                reloadAll()
            }
        }
    }

    /**
     * Reloads the profile, the reviews and the collections; the Overview and the achievements (which the Overview
     * shows too) reload when their tab is open.
     */
    fun reloadAll() {
        loadProfile(quiet = false)
        reviewsLoader.reload()
        loadCollections()
        // The Overview and the achievements load on demand, only when a tab showing them is open (or opens later)
        achievementsJob?.cancel()
        updateAchievements { AchievementsState(filter = it.filter) }
        cancelOverview()
        _state.update { it.copy(overview = OverviewState()) }
        when (_state.value.tab) {
            ProfileTab.Overview -> {
                loadOverview()
                loadAchievements()
            }
            ProfileTab.Achievements -> loadAchievements()
            else -> Unit
        }
    }

    /**
     * Pull to refresh: the profile, the first page of reviews, the collections and (once loaded) the Overview and
     * the achievements again, each keeping what is shown until it answers; a failure keeps the old content. The
     * owner's refresh also asks the offline sync to run.
     */
    fun refresh() {
        val user = username ?: return
        if (_state.value.isRefreshing) return
        _state.update { it.copy(isRefreshing = true) }
        if (_state.value.isOwner) requestSync()
        reviewsLoader.refresh()
        reloadOverview(*OverviewSection.entries.toTypedArray())
        val loadAchievements = _state.value.achievements.loaded
        viewModelScope.launch {
            val profile = async { userRepository.profile(user) }
            val collections = async { collectionRepository.userCollections(user, _state.value.collections.sortBy) }
            val achievements = if (loadAchievements) async { achievementRepository.achievements(user) } else null
            val profileResult = profile.await()
            val collectionsResult = collections.await()
            val achievementsResult = achievements?.await()
            _state.update { state ->
                state.copy(
                    isRefreshing = false,
                    profile = (profileResult as? ApiResult.Success)?.data ?: state.profile,
                    collections = (collectionsResult as? ApiResult.Success)
                        ?.let { state.collections.copy(items = it.data, error = null) } ?: state.collections,
                    achievements = (achievementsResult as? ApiResult.Success)
                        ?.let { state.achievements.copy(items = it.data, error = null) } ?: state.achievements,
                )
            }
            if (profileResult is ApiResult.Error && !profileResult.isNetwork) _events.send(ProfileEvent.Message(profileResult.message))
        }
    }

    private fun loadProfile(quiet: Boolean) {
        val user = username ?: return
        profileJob?.cancel()
        if (!quiet) _state.update { it.copy(isLoading = true, error = null, notFound = false) }
        profileJob = viewModelScope.launch {
            when (val result = userRepository.profile(user)) {
                is ApiResult.Success -> _state.update { it.copy(profile = result.data, isLoading = false, error = null) }
                is ApiResult.Error -> if (!quiet) {
                    _state.update {
                        it.copy(isLoading = false, error = result.message, notFound = result.code == 404, profile = null)
                    }
                }
            }
        }
    }

    private fun loadCollections() {
        val user = username ?: return
        collectionsJob?.cancel()
        _state.update { it.copy(collections = it.collections.copy(isLoading = true, error = null)) }
        collectionsJob = viewModelScope.launch {
            val result = collectionRepository.userCollections(user, _state.value.collections.sortBy)
            _state.update {
                it.copy(
                    collections = when (result) {
                        is ApiResult.Success -> it.collections.copy(items = result.data, isLoading = false)
                        is ApiResult.Error -> it.collections.copy(isLoading = false, error = result.message)
                    },
                )
            }
        }
    }

    /** Opens a tab; the Overview and the achievements (which the Overview shows too) load the first time. */
    fun selectTab(tab: ProfileTab) {
        _state.update { it.copy(tab = tab) }
        val achievements = _state.value.achievements
        val needsAchievements = tab == ProfileTab.Achievements || tab == ProfileTab.Overview
        if (needsAchievements && !achievements.loaded && !achievements.isLoading) loadAchievements()
        if (tab == ProfileTab.Overview && !_state.value.overview.loaded) loadOverview()
    }

    /**
     * Opens the Reviews tab from the Overview's "See all" with [filter] (the web's links reset the review list's
     * filters too, e.g. "Top rated" opens it sorted by the highest score).
     */
    fun openReviews(filter: ReviewFilter) {
        updateReviewFilter(filter)
        selectTab(ProfileTab.Reviews)
    }

    /** Loads every block of the Overview tab, each with its skeleton. */
    private fun loadOverview() {
        _state.update { it.copy(overview = it.overview.copy(loaded = true)) }
        OverviewSection.entries.forEach { loadOverviewSection(it, quiet = false) }
    }

    /** Reloads [sections] in place (a change elsewhere, pull to refresh); nothing happens before the first load. */
    private fun reloadOverview(vararg sections: OverviewSection) {
        if (!_state.value.overview.loaded) return
        sections.forEach { loadOverviewSection(it, quiet = true) }
    }

    /** Tries a failed block of the Overview tab again. */
    fun retryOverview(section: OverviewSection) = loadOverviewSection(section, quiet = false)

    private fun cancelOverview() {
        overviewJobs.values.forEach { it.cancel() }
        overviewJobs.clear()
    }

    /** Loads one block; [quiet] keeps what it shows while loading and after a failure. */
    private fun loadOverviewSection(section: OverviewSection, quiet: Boolean) {
        val user = username ?: return
        overviewJobs[section]?.cancel()
        if (!quiet) _state.update { it.copy(overview = it.overview.loading(section)) }
        overviewJobs[section] = viewModelScope.launch {
            when (section) {
                OverviewSection.Stats -> {
                    val result = userRepository.stats(user)
                    _state.update { it.copy(overview = it.overview.copy(stats = it.overview.stats.settled(result))) }
                }
                OverviewSection.TopRated -> {
                    val result = userRepository.reviews(user, ReviewFilter(sortBy = TOP_RATED_SORT), 1)
                        .map { it.items.take(ProfileOverview.ROW_SIZE) }
                    _state.update { it.copy(overview = it.overview.copy(topRated = it.overview.topRated.settled(result))) }
                }
                OverviewSection.Recent -> {
                    val result = userRepository.reviews(user, ReviewFilter(), 1).map { it.items.take(ProfileOverview.RECENT_COUNT) }
                    _state.update { it.copy(overview = it.overview.copy(recent = it.overview.recent.settled(result))) }
                }
                OverviewSection.Favourites -> {
                    val result = favourites(user)
                    _state.update { it.copy(overview = it.overview.copy(favourites = it.overview.favourites.settled(result))) }
                }
            }
        }
    }

    /** The Favourites' first titles: an empty preview when the viewer can't see it or it has nothing in it. */
    private suspend fun favourites(user: String): ApiResult<FavouritesPreview> {
        val collections = collectionRepository.userCollections(user, DiscoverOptions.DEFAULT_COLLECTION_SORT)
        if (collections is ApiResult.Error) return collections
        val favourites = (collections as ApiResult.Success).data.firstOrNull { it.isDefault }
        if (favourites == null || favourites.mediaCount == 0) return ApiResult.Success(FavouritesPreview(null, emptyList()))
        return collectionRepository.details(favourites.id)
            .map { details -> FavouritesPreview(favourites.id, details.items.take(ProfileOverview.ROW_SIZE).map { it.media }) }
    }

    /** The block after [result]: its data, or on failure the old data (an error only when there is none). */
    private fun <T> OverviewBlock<T>.settled(result: ApiResult<T>): OverviewBlock<T> = when (result) {
        is ApiResult.Success -> OverviewBlock(result.data)
        is ApiResult.Error -> copy(isLoading = false, error = if (data == null) result.message else null)
    }

    /** Loads the community score of a Favourites title once its card shows. */
    fun requestStats(media: Media) = reviewRepository.requestStats(media.mediaType, media.externalApiId)

    /** Applies a new filter to the reviews tab and restarts its list. */
    fun updateReviewFilter(filter: ReviewFilter) {
        if (filter == _state.value.reviewFilter) return
        _state.update { it.copy(reviewFilter = filter) }
        reviewsLoader.reload()
    }

    fun loadMoreReviews() = reviewsLoader.loadMore()
    fun retryReviews() = reviewsLoader.retry()

    /** Changes the collections' sort and reloads them. */
    fun updateCollectionSort(sortBy: String) {
        if (sortBy == _state.value.collections.sortBy) return
        _state.update { it.copy(collections = it.collections.copy(sortBy = sortBy)) }
        loadCollections()
    }

    fun retryCollections() = loadCollections()

    private fun loadAchievements() {
        val user = username ?: return
        achievementsJob?.cancel()
        updateAchievements { it.copy(isLoading = true, error = null) }
        achievementsJob = viewModelScope.launch {
            when (val result = achievementRepository.achievements(user)) {
                is ApiResult.Success -> updateAchievements { it.copy(items = result.data, isLoading = false, loaded = true) }
                is ApiResult.Error -> updateAchievements { it.copy(isLoading = false, error = result.message) }
            }
        }
    }

    fun retryAchievements() = loadAchievements()

    /** The achievements filter is applied locally, no request is made. */
    fun updateAchievementFilter(filter: AchievementFilter) = updateAchievements { it.copy(filter = filter) }

    private fun updateAchievements(transform: (AchievementsState) -> AchievementsState) =
        _state.update { it.copy(achievements = transform(it.achievements)) }

    /**
     * Follows or unfollows the shown user. Optimistic like the web: the button and the count change at once and are
     * put back on failure. A logged-out user gets [ProfileEvent.LoginRequired] instead.
     */
    fun toggleFollow() {
        val current = _state.value
        val profile = current.profile ?: return
        if (!current.isLoggedIn) {
            _events.trySend(ProfileEvent.LoginRequired)
            return
        }
        if (current.isFollowBusy) return
        val follow = !profile.isFollowed
        setFollowed(follow)
        _state.update { it.copy(isFollowBusy = true) }
        viewModelScope.launch {
            val result = userRepository.setFollowing(profile.id, follow, profile.username, profile.profilePictureUrl)
            _state.update { it.copy(isFollowBusy = false) }
            when (result) {
                is ApiResult.Success -> {
                    // Followers-only reviews and collections appear or disappear
                    reviewsLoader.reload()
                    loadCollections()
                    reloadOverview(*OverviewSection.entries.toTypedArray())
                }
                is ApiResult.Error -> {
                    setFollowed(!follow)
                    _events.send(ProfileEvent.Message(result.message))
                }
            }
        }
    }

    private fun setFollowed(followed: Boolean) = _state.update { state ->
        val profile = state.profile ?: return@update state
        if (profile.isFollowed == followed) return@update state
        state.copy(
            profile = profile.copy(
                isFollowed = followed,
                followersCount = (profile.followersCount + if (followed) 1 else -1).coerceAtLeast(0),
            ),
        )
    }

    /** The bio edit: [startEditBio] opens it with the current text, [saveBio] sends the trimmed draft. */
    fun startEditBio() = updateEdits { it.copy(bioDraft = _state.value.profile?.bio.orEmpty()) }
    fun updateBioDraft(text: String) = updateEdits { it.copy(bioDraft = text) }
    fun cancelEditBio() = updateEdits { it.copy(bioDraft = null) }

    /** Saves the bio draft unless it is over the length limit. */
    fun saveBio() {
        val draft = _state.value.edits.bioDraft ?: return
        if (draft.length > Validation.MAX_BIO_LENGTH) return
        val bio = draft.trim()
        updateEdits { it.copy(isSavingBio = true) }
        viewModelScope.launch {
            when (val result = userRepository.updateBio(bio)) {
                is ApiResult.Success -> _state.update { state ->
                    state.copy(
                        profile = state.profile?.copy(bio = bio),
                        edits = state.edits.copy(bioDraft = null, isSavingBio = false),
                    )
                }
                is ApiResult.Error -> {
                    updateEdits { it.copy(isSavingBio = false) }
                    _events.send(ProfileEvent.Message(result.message))
                }
            }
        }
    }

    /** The picture dialog: [openAvatarDialog] prefills the current URL, [saveAvatar] validates and sends it. */
    fun openAvatarDialog() = updateEdits { it.copy(avatarDraft = _state.value.profile?.profilePictureUrl.orEmpty(), avatarError = null) }
    fun updateAvatarDraft(url: String) = updateEdits { it.copy(avatarDraft = url, avatarError = null) }
    fun closeAvatarDialog() = updateEdits { it.copy(avatarDraft = null, avatarError = null) }

    /** Saves the picture URL; a link that is not a direct http(s) image URL is refused before any request. */
    fun saveAvatar() {
        val url = _state.value.edits.avatarDraft?.trim() ?: return
        if (!Validation.isValidImageUrl(url)) {
            updateEdits { it.copy(avatarError = "Enter a direct http(s) link to an image.") }
            return
        }
        updateEdits { it.copy(isSavingAvatar = true, avatarError = null) }
        viewModelScope.launch {
            when (val result = userRepository.updateAvatar(url)) {
                is ApiResult.Success -> _state.update { state ->
                    state.copy(
                        profile = state.profile?.copy(profilePictureUrl = url),
                        edits = state.edits.copy(avatarDraft = null, isSavingAvatar = false),
                    )
                }
                is ApiResult.Error -> updateEdits { it.copy(isSavingAvatar = false, avatarError = result.message) }
            }
        }
    }

    /** Asks for confirmation to delete [review]; `null` cancels. */
    fun askDeleteReview(review: ProfileReview?) = updateEdits { it.copy(reviewToDelete = review) }

    /** Deletes the confirmed review and removes it from the list locally. */
    fun deleteReview() {
        val review = _state.value.edits.reviewToDelete ?: return
        updateEdits { it.copy(isDeletingReview = true) }
        viewModelScope.launch {
            val result = reviewRepository.delete(review)
            updateEdits { it.copy(isDeletingReview = false, reviewToDelete = null) }
            when (result) {
                is ApiResult.Success -> {
                    reviewsLoader.remove(review.id)
                    _events.send(ProfileEvent.Message("Review deleted."))
                }
                is ApiResult.Error -> _events.send(ProfileEvent.Message(result.message))
            }
        }
    }

    fun showCreateCollection(show: Boolean) =
        updateEdits { it.copy(showCreateCollection = show, createCollectionError = null) }

    /** Creates a collection from the dialog; the list reloads through [CollectionRepository.changes]. */
    fun createCollection(name: String, visibility: Visibility) {
        updateEdits { it.copy(isCreatingCollection = true, createCollectionError = null) }
        viewModelScope.launch {
            when (val result = collectionRepository.create(name, visibility)) {
                is ApiResult.Success -> updateEdits { it.copy(isCreatingCollection = false, showCreateCollection = false) }
                is ApiResult.Error -> updateEdits {
                    it.copy(isCreatingCollection = false, createCollectionError = result.message)
                }
            }
        }
    }

    /** Stores the theme setting. */
    fun setThemeMode(mode: ThemeMode) {
        viewModelScope.launch { settingsStore.setThemeMode(mode) }
    }

    private fun updateEdits(transform: (ProfileEdits) -> ProfileEdits) =
        _state.update { it.copy(edits = transform(it.edits)) }

    companion object {
        /** The review sort of the Overview's "Top rated" row and its "See all". */
        const val TOP_RATED_SORT = "score_desc"

        /** For [ProfileRoute] the username (and maybe a tab) comes from the route, the Profile tab has none. */
        val Factory: ViewModelProvider.Factory = viewModelFactory {
            initializer {
                val c = appContainer()
                val savedState = createSavedStateHandle()
                ProfileViewModel(
                    savedState.get<String>(ProfileRoute::username.name),
                    ProfileTab.fromName(savedState.get<String>(ProfileRoute::tab.name)),
                    c.sessionManager, c.userRepository, c.reviewRepository, c.collectionRepository,
                    c.replyRepository, c.achievementRepository, c.settingsStore, c.syncEngine::requestSync,
                )
            }
        }
    }
}
