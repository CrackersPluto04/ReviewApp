package com.reviewapp.android.ui.search

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.SearchOff
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.PrimaryTabRow
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Tab
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalFocusManager
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewmodel.compose.viewModel
import com.reviewapp.android.domain.model.Media
import com.reviewapp.android.domain.model.ScoreStats
import com.reviewapp.android.ui.components.BackButton
import com.reviewapp.android.ui.components.EmptyState
import com.reviewapp.android.ui.components.ErrorState
import com.reviewapp.android.ui.components.MediaGrid
import com.reviewapp.android.ui.components.MediaPosterCard
import com.reviewapp.android.ui.components.MediaPosterCardSkeleton
import com.reviewapp.android.ui.components.OfflineNotice
import com.reviewapp.android.ui.components.SearchField
import com.reviewapp.android.ui.components.SectionTitle
import com.reviewapp.android.ui.components.fullWidth
import com.reviewapp.android.ui.components.loadingSemantics

/** The width of a tile in the "Any" tab's rows, like the home rows. */
private val ROW_TILE_WIDTH = 150.dp

/**
 * Search results: the search box in the top bar, the media type tabs, and either the grouped "Any" results (a row
 * of poster cards per type with "See all") or one type's infinite poster grid. Without a connection the results
 * come from the offline library and a notice says so.
 */
@Composable
fun SearchScreen(
    onBack: () -> Unit,
    onOpenMedia: (Media) -> Unit,
    viewModel: SearchViewModel = viewModel(factory = SearchViewModel.Factory),
) {
    val state by viewModel.state.collectAsStateWithLifecycle()
    val scoreStats by viewModel.scoreStats.collectAsStateWithLifecycle()
    val focusManager = LocalFocusManager.current

    Scaffold(
        topBar = {
            // Unlike TopAppBar, a custom top bar has to handle the status bar itself
            Column(Modifier.statusBarsPadding().padding(top = 8.dp)) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    modifier = Modifier.fillMaxWidth().padding(end = 16.dp),
                ) {
                    BackButton(onBack)
                    SearchField(
                        value = state.draftQuery,
                        onValueChange = viewModel::onDraftQueryChange,
                        onSearch = {
                            focusManager.clearFocus()
                            viewModel.submit()
                        },
                        modifier = Modifier.weight(1f),
                    )
                }
                PrimaryTabRow(selectedTabIndex = state.tab.ordinal, containerColor = MaterialTheme.colorScheme.surface) {
                    SearchTab.entries.forEach { tab ->
                        Tab(
                            selected = state.tab == tab,
                            onClick = { viewModel.selectTab(tab) },
                            text = { Text(tab.label) },
                            unselectedContentColor = MaterialTheme.colorScheme.onSurfaceVariant,
                        )
                    }
                }
            }
        },
    ) { padding ->
        val contentModifier = Modifier.fillMaxSize().padding(padding)
        val tab = state.tab
        if (tab == SearchTab.Any) {
            SearchAllContent(
                all = state.all,
                scoreStats = scoreStats,
                onNeedStats = viewModel::requestStats,
                onOpenMedia = onOpenMedia,
                onSeeAll = viewModel::selectTab,
                onRetry = viewModel::retryAll,
                modifier = contentModifier,
            )
        } else {
            val list by viewModel.listState(tab).collectAsStateWithLifecycle()
            val offline = list.updatedAt != null
            MediaGrid(
                list = list,
                scoreStats = scoreStats,
                onNeedStats = viewModel::requestStats,
                onOpenMedia = onOpenMedia,
                onLoadMore = { viewModel.loadMore(tab) },
                onRetry = { viewModel.retry(tab) },
                emptyMessage = if (offline) OFFLINE_EMPTY else "No ${tab.label.lowercase()} found for \"${state.query}\".",
                emptyIcon = Icons.Outlined.SearchOff,
                modifier = contentModifier,
                header = if (offline) ({ fullWidth { OfflineNotice(OFFLINE_RESULTS) } }) else null,
            )
        }
    }
}

private const val OFFLINE_RESULTS =
    "You're offline. These are matches from your offline library: your reviews, collections and titles you've opened."
private const val OFFLINE_EMPTY = "Nothing in your offline library matches. Searching new titles needs a connection."

/** Up to 5 results of each type, grouped as rows of poster cards, each with a "See all" to the type's tab. */
@Composable
private fun SearchAllContent(
    all: SearchAllState,
    scoreStats: Map<String, ScoreStats>,
    onNeedStats: (Media) -> Unit,
    onOpenMedia: (Media) -> Unit,
    onSeeAll: (SearchTab) -> Unit,
    onRetry: () -> Unit,
    modifier: Modifier,
) {
    LazyColumn(
        contentPadding = PaddingValues(vertical = 16.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp),
        modifier = modifier,
    ) {
        if (all.offline) item { OfflineNotice(OFFLINE_RESULTS, Modifier.padding(horizontal = 16.dp)) }
        when {
            all.isLoading -> item {
                Row(Modifier.padding(horizontal = 16.dp).loadingSemantics(), horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                    repeat(3) { MediaPosterCardSkeleton(Modifier.width(ROW_TILE_WIDTH)) }
                }
            }
            all.error != null -> item { ErrorState(all.error, onRetry, Modifier.fillMaxWidth()) }
            all.items.isEmpty() -> item {
                EmptyState(if (all.offline) OFFLINE_EMPTY else "No results found.", icon = Icons.Outlined.SearchOff)
            }
            else -> SearchTab.entries.filter { it.mediaType != null }.forEach { tab ->
                val group = all.items.filter { it.mediaType == tab.mediaType }
                if (group.isEmpty()) return@forEach
                item(key = "group-${tab.name}") {
                    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                        SectionTitle(tab.label, Modifier.padding(start = 16.dp, end = 4.dp)) {
                            TextButton(onClick = { onSeeAll(tab) }) { Text("See all ${tab.label.lowercase()}") }
                        }
                        LazyRow(
                            contentPadding = PaddingValues(horizontal = 16.dp),
                            horizontalArrangement = Arrangement.spacedBy(12.dp),
                        ) {
                            items(group, key = { it.key }) { media ->
                                MediaPosterCard(media, scoreStats[media.key], onNeedStats, onOpenMedia, Modifier.width(ROW_TILE_WIDTH))
                            }
                        }
                    }
                }
            }
        }
    }
}
