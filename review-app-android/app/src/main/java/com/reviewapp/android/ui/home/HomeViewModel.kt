package com.reviewapp.android.ui.home

import androidx.lifecycle.ViewModel
import androidx.lifecycle.ViewModelProvider
import androidx.lifecycle.viewModelScope
import androidx.lifecycle.viewmodel.initializer
import androidx.lifecycle.viewmodel.viewModelFactory
import com.reviewapp.android.data.SessionManager
import com.reviewapp.android.data.remote.ApiResult
import com.reviewapp.android.data.repository.MediaRepository
import com.reviewapp.android.data.repository.MusicDiscoverFilters
import com.reviewapp.android.data.repository.ReplyRepository
import com.reviewapp.android.data.repository.ReviewRepository
import com.reviewapp.android.data.repository.TmdbDiscoverFilters
import com.reviewapp.android.di.appContainer
import com.reviewapp.android.domain.model.FeedReview
import com.reviewapp.android.domain.model.Media
import com.reviewapp.android.domain.model.MediaType
import com.reviewapp.android.domain.model.Page
import com.reviewapp.android.domain.model.ScoreStats
import kotlinx.coroutines.coroutineScope
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch

/** One independently loaded block of the home page; a reload keeps its [items] visible until it answers. */
data class Section<T>(
    val items: List<T> = emptyList(),
    val isLoading: Boolean = true,
    val error: String? = null,
) {
    /** Nothing to show yet: the skeletons stand in for it. */
    val isInitialLoading: Boolean get() = isLoading && items.isEmpty()
}

/** The blocks of the home page, each with its own retry. */
enum class HomeSection { Movies, Series, Music, Reviews }

/** The four blocks of the home page; each loads and fails on its own, so one outage does not blank the page. */
data class HomeUiState(
    val popularMovies: Section<Media> = Section(),
    val popularSeries: Section<Media> = Section(),
    val popularMusic: Section<Media> = Section(),
    val recentReviews: Section<FeedReview> = Section(),
    /** Pull-to-refresh is running. */
    val isRefreshing: Boolean = false,
)

/** The home page: popular movies, series and music (as on the web) and the newest public reviews. */
class HomeViewModel(
    private val mediaRepository: MediaRepository,
    private val reviewRepository: ReviewRepository,
    private val sessionManager: SessionManager,
    private val replyRepository: ReplyRepository,
) : ViewModel() {

    private val _state = MutableStateFlow(HomeUiState())
    val state: StateFlow<HomeUiState> = _state.asStateFlow()

    /** The average scores loaded so far, by media key (shared cache of [ReviewRepository]). */
    val scoreStats: StateFlow<Map<String, ScoreStats>> = reviewRepository.scoreStats

    init {
        viewModelScope.launch { loadAll() }
        // A newly written review shows up in the feed
        viewModelScope.launch { reviewRepository.changes.collect { load(HomeSection.Reviews) } }
        // Replies written on the review page update the cards' counts without a reload
        viewModelScope.launch {
            replyRepository.replyCountChanges.collect { change ->
                _state.update { state ->
                    val section = state.recentReviews
                    state.copy(
                        recentReviews = section.copy(
                            items = section.items.map {
                                if (it.id == change.reviewId) it.copy(replyCount = (it.replyCount + change.delta).coerceAtLeast(0)) else it
                            },
                        ),
                    )
                }
            }
        }
    }

    /** Pull to refresh: reloads every block, keeping what they show until each answers. */
    fun refresh() {
        _state.update { it.copy(isRefreshing = true) }
        viewModelScope.launch {
            loadAll()
            _state.update { it.copy(isRefreshing = false) }
        }
        // The app may have started offline, a refresh is a good moment to check the session again
        viewModelScope.launch { sessionManager.restoreIfNeeded() }
    }

    /** Loads one failed block again. */
    fun retry(section: HomeSection) {
        viewModelScope.launch { load(section) }
    }

    /** Asks for [media]'s average score; the repository batches the requests and caps how many run at once. */
    fun requestStats(media: Media) = reviewRepository.requestStats(media.mediaType, media.externalApiId)

    /** Every block in parallel, each shown as soon as its own answer arrives. */
    private suspend fun loadAll() = coroutineScope {
        HomeSection.entries.forEach { launch { load(it) } }
    }

    private suspend fun load(section: HomeSection) {
        when (section) {
            HomeSection.Movies -> loadInto(section, { popular(mediaRepository.discover(MediaType.Movie, TmdbDiscoverFilters(), page = 1)) }) { s, v -> s.copy(popularMovies = v) }
            HomeSection.Series -> loadInto(section, { popular(mediaRepository.discover(MediaType.Series, TmdbDiscoverFilters(), page = 1)) }) { s, v -> s.copy(popularSeries = v) }
            HomeSection.Music -> loadInto(section, { popular(mediaRepository.discoverMusic(MusicDiscoverFilters(), page = 1)) }) { s, v -> s.copy(popularMusic = v) }
            HomeSection.Reviews -> loadInto(section, { reviewRepository.recent(RECENT_REVIEW_COUNT) }) { s, v -> s.copy(recentReviews = v) }
        }
    }

    /** Marks [section] as loading (its items stay), runs [fetch] and stores the answer with [set]. */
    private suspend fun <T> loadInto(
        section: HomeSection,
        fetch: suspend () -> ApiResult<List<T>>,
        set: (HomeUiState, Section<T>) -> HomeUiState,
    ) {
        _state.update { set(it, sectionOf<T>(it, section).copy(isLoading = true, error = null)) }
        val result = fetch()
        _state.update { current ->
            val previous = sectionOf<T>(current, section)
            set(
                current,
                when (result) {
                    is ApiResult.Success -> Section(result.data, isLoading = false)
                    // A failed reload keeps what was shown; only an empty block shows the error
                    is ApiResult.Error -> previous.copy(isLoading = false, error = if (previous.items.isEmpty()) result.message else null)
                },
            )
        }
    }

    @Suppress("UNCHECKED_CAST")
    private fun <T> sectionOf(state: HomeUiState, section: HomeSection): Section<T> = when (section) {
        HomeSection.Movies -> state.popularMovies
        HomeSection.Series -> state.popularSeries
        HomeSection.Music -> state.popularMusic
        HomeSection.Reviews -> state.recentReviews
    } as Section<T>

    /** The first [CAROUSEL_SIZE] of a default discover list (TMDb's popularity order, Spotify's pop chart) stand in for "popular". */
    private fun popular(result: ApiResult<Page<Media>>): ApiResult<List<Media>> = when (result) {
        is ApiResult.Success -> ApiResult.Success(result.data.items.take(CAROUSEL_SIZE))
        is ApiResult.Error -> result
    }

    companion object {
        private const val CAROUSEL_SIZE = 15
        private const val RECENT_REVIEW_COUNT = 10

        val Factory: ViewModelProvider.Factory = viewModelFactory {
            initializer {
                val c = appContainer()
                HomeViewModel(c.mediaRepository, c.reviewRepository, c.sessionManager, c.replyRepository)
            }
        }
    }
}
