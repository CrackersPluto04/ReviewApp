package com.reviewapp.android.ui.discover

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.FilterAltOff
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Scaffold
import androidx.compose.material3.SnackbarHost
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.Text
import androidx.compose.material3.TopAppBarDefaults
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.input.nestedscroll.nestedScroll
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewmodel.compose.viewModel
import com.reviewapp.android.data.repository.MusicDiscoverFilters
import com.reviewapp.android.data.repository.TmdbDiscoverFilters
import com.reviewapp.android.domain.model.Media
import com.reviewapp.android.domain.model.MediaType
import com.reviewapp.android.ui.PagedList
import com.reviewapp.android.ui.components.ChoiceChips
import com.reviewapp.android.ui.components.FilterBar
import com.reviewapp.android.ui.components.FilterGroup
import com.reviewapp.android.ui.components.FilterSheet
import com.reviewapp.android.ui.components.MediaGrid
import com.reviewapp.android.ui.components.NumberField
import com.reviewapp.android.ui.components.RefreshableBox
import com.reviewapp.android.ui.components.TopLevelTopBar
import com.reviewapp.android.util.DiscoverOptions

private const val MIN_YEAR = 1900
private const val MAX_YEAR = 2100

private fun yearError(year: Int?): String? =
    if (year != null && year !in MIN_YEAR..MAX_YEAR) "Enter a year between $MIN_YEAR and $MAX_YEAR." else null

/**
 * Movies or series tab: TMDb discover as a poster grid. The filters (sort, genre, year, runtime) are in a bottom
 * sheet behind the "Filters" button, which shows how many are set; they apply with Apply.
 */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun DiscoverScreen(
    mediaType: MediaType,
    onOpenMedia: (Media) -> Unit,
    viewModel: TmdbDiscoverViewModel = viewModel(
        key = "discover-${mediaType.name}",
        factory = TmdbDiscoverViewModel.factory(mediaType),
    ),
) {
    val filters by viewModel.filters.collectAsStateWithLifecycle()
    var showSheet by rememberSaveable { mutableStateOf(false) }
    val sortOptions = DiscoverOptions.tmdbSortOptions(mediaType)

    DiscoverScaffold(
        title = if (mediaType == MediaType.Series) "Series" else "Movies",
        viewModel = viewModel,
        activeCount = filters.activeCount,
        sortSummary = sortOptions.firstOrNull { it.value == filters.sortBy }?.label,
        onOpenFilters = { showSheet = true },
        onOpenMedia = onOpenMedia,
    )

    if (showSheet) {
        TmdbFilterSheet(
            mediaType = mediaType,
            filters = filters,
            onApply = { viewModel.updateFilters(it); showSheet = false },
            onDismiss = { showSheet = false },
        )
    }
}

/** Music tab: Spotify search by genre, year range and market, with the same filter sheet as the other tabs. */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun DiscoverMusicScreen(
    onOpenMedia: (Media) -> Unit,
    viewModel: MusicDiscoverViewModel = viewModel(factory = MusicDiscoverViewModel.Factory),
) {
    val filters by viewModel.filters.collectAsStateWithLifecycle()
    var showSheet by rememberSaveable { mutableStateOf(false) }

    DiscoverScaffold(
        title = "Music",
        viewModel = viewModel,
        activeCount = filters.activeCount,
        sortSummary = DiscoverOptions.musicGenres.firstOrNull { it.value == filters.genre }?.label,
        onOpenFilters = { showSheet = true },
        onOpenMedia = onOpenMedia,
    )

    if (showSheet) {
        MusicFilterSheet(
            filters = filters,
            onApply = { viewModel.updateFilters(it); showSheet = false },
            onDismiss = { showSheet = false },
        )
    }
}

/**
 * What both discover tabs share: the top bar, the filter bar, pull to refresh and the poster grid; a failed
 * refresh says so in a snackbar while the grid keeps what it had.
 */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun <F> DiscoverScaffold(
    title: String,
    viewModel: BaseDiscoverViewModel<F>,
    activeCount: Int,
    sortSummary: String?,
    onOpenFilters: () -> Unit,
    onOpenMedia: (Media) -> Unit,
) {
    val list: PagedList<Media> by viewModel.list.collectAsStateWithLifecycle()
    val scoreStats by viewModel.scoreStats.collectAsStateWithLifecycle()
    val snackbarHostState = remember { SnackbarHostState() }
    val scrollBehavior = TopAppBarDefaults.pinnedScrollBehavior()
    LaunchedEffect(list.refreshError) { list.refreshError?.let { snackbarHostState.showSnackbar(it) } }

    Scaffold(
        modifier = Modifier.nestedScroll(scrollBehavior.nestedScrollConnection),
        topBar = { TopLevelTopBar(title, scrollBehavior = scrollBehavior) },
        snackbarHost = { SnackbarHost(snackbarHostState) },
    ) { padding ->
        Column(Modifier.fillMaxSize().padding(padding)) {
            FilterBar(
                activeCount = activeCount,
                onOpen = onOpenFilters,
                onClear = viewModel::clearFilters,
                summary = sortSummary,
                modifier = Modifier.padding(horizontal = 16.dp),
            )
            RefreshableBox(isRefreshing = list.isRefreshing, onRefresh = viewModel::refresh) {
                MediaGrid(
                    list = list,
                    scoreStats = scoreStats,
                    onNeedStats = viewModel::requestStats,
                    onOpenMedia = onOpenMedia,
                    onLoadMore = viewModel::loadMore,
                    onRetry = viewModel::retry,
                    emptyMessage = "Nothing matches these filters.",
                    emptyIcon = Icons.Outlined.FilterAltOff,
                    emptyAction = if (activeCount > 0) ({ OutlinedButton(onClick = viewModel::clearFilters) { Text("Clear filters") } }) else null,
                )
            }
        }
    }
}

/** The movie / series filters: a draft that applies on Apply; the year and runtime fields are checked as typed. */
@Composable
private fun TmdbFilterSheet(
    mediaType: MediaType,
    filters: TmdbDiscoverFilters,
    onApply: (TmdbDiscoverFilters) -> Unit,
    onDismiss: () -> Unit,
) {
    var sortBy by rememberSaveable { mutableStateOf(filters.sortBy) }
    var genreId by rememberSaveable { mutableStateOf(filters.genreId) }
    var year by rememberSaveable { mutableStateOf(filters.year?.toString().orEmpty()) }
    var minRuntime by rememberSaveable { mutableStateOf(filters.minRuntime?.toString().orEmpty()) }
    var maxRuntime by rememberSaveable { mutableStateOf(filters.maxRuntime?.toString().orEmpty()) }

    val yearProblem = yearError(year.toIntOrNull())
    val min = minRuntime.toIntOrNull()
    val max = maxRuntime.toIntOrNull()
    val runtimeProblem = if (min != null && max != null && min > max) "Min runtime can't be more than max runtime." else null

    FilterSheet(
        onDismiss = onDismiss,
        onApply = { onApply(TmdbDiscoverFilters(sortBy, genreId, year.toIntOrNull(), min, max)) },
        onClear = { onApply(TmdbDiscoverFilters()) },
        applyEnabled = yearProblem == null && runtimeProblem == null,
    ) {
        FilterGroup("Sort by") {
            ChoiceChips(DiscoverOptions.tmdbSortOptions(mediaType), sortBy, { sortBy = it ?: DiscoverOptions.DEFAULT_TMDB_SORT })
        }
        FilterGroup("Genre") {
            ChoiceChips(DiscoverOptions.tmdbGenres(mediaType), genreId, { genreId = it }, allLabel = "Any genre")
        }
        FilterGroup("Release year") {
            NumberField(year, { year = it }, "Year", error = yearProblem)
        }
        FilterGroup("Runtime (minutes)") {
            Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                NumberField(minRuntime, { minRuntime = it }, "Min", Modifier.weight(1f), error = runtimeProblem)
                NumberField(maxRuntime, { maxRuntime = it }, "Max", Modifier.weight(1f))
            }
        }
    }
}

/** The music filters: genre, the release year range and the market, applied on Apply. */
@Composable
private fun MusicFilterSheet(
    filters: MusicDiscoverFilters,
    onApply: (MusicDiscoverFilters) -> Unit,
    onDismiss: () -> Unit,
) {
    var genre by rememberSaveable { mutableStateOf(filters.genre) }
    var yearFrom by rememberSaveable { mutableStateOf(filters.yearFrom?.toString().orEmpty()) }
    var yearTo by rememberSaveable { mutableStateOf(filters.yearTo?.toString().orEmpty()) }
    var market by rememberSaveable { mutableStateOf(filters.market) }

    val from = yearFrom.toIntOrNull()
    val to = yearTo.toIntOrNull()
    val yearProblem = yearError(from) ?: yearError(to)
        ?: if (from != null && to != null && from > to) "\"From\" can't be after \"To\"." else null

    FilterSheet(
        onDismiss = onDismiss,
        onApply = { onApply(MusicDiscoverFilters(genre, from, to, market)) },
        onClear = { onApply(MusicDiscoverFilters()) },
        applyEnabled = yearProblem == null,
    ) {
        FilterGroup("Genre") {
            ChoiceChips(DiscoverOptions.musicGenres, genre, { genre = it ?: DiscoverOptions.DEFAULT_MUSIC_GENRE })
        }
        FilterGroup("Release year") {
            Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                NumberField(yearFrom, { yearFrom = it }, "From", Modifier.weight(1f), error = yearProblem)
                NumberField(yearTo, { yearTo = it }, "To", Modifier.weight(1f))
            }
        }
        FilterGroup("Market") {
            ChoiceChips(DiscoverOptions.markets, market, { market = it ?: DiscoverOptions.DEFAULT_MARKET })
        }
    }
}
