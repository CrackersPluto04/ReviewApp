package com.reviewapp.android.ui.components

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.lazy.grid.GridCells
import androidx.compose.foundation.lazy.grid.GridItemSpan
import androidx.compose.foundation.lazy.grid.LazyGridScope
import androidx.compose.foundation.lazy.grid.LazyGridState
import androidx.compose.foundation.lazy.grid.LazyVerticalGrid
import androidx.compose.foundation.lazy.grid.items
import androidx.compose.foundation.lazy.grid.rememberLazyGridState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.snapshotFlow
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.unit.dp
import com.reviewapp.android.domain.model.Media
import com.reviewapp.android.domain.model.ScoreStats
import com.reviewapp.android.ui.PagedList
import kotlinx.coroutines.flow.distinctUntilChanged
import kotlinx.coroutines.flow.filter

/** The narrowest poster tile: two columns on a phone in portrait, more in landscape and on tablets. */
private val TILE_MIN_WIDTH = 150.dp

/** How many skeleton tiles stand in for the first page. */
private const val SKELETON_TILES = 6

/**
 * The infinite grid of [MediaPosterCard]s shared by discover and search (the web's `MediaGrid`): skeleton tiles
 * while the first page loads, the shared error and empty states, and the list footer (more loading, a failed
 * page, the offline end). [header] adds full-width items above the tiles (e.g. an offline notice).
 */
@Composable
fun MediaGrid(
    list: PagedList<Media>,
    scoreStats: Map<String, ScoreStats>,
    onNeedStats: (Media) -> Unit,
    onOpenMedia: (Media) -> Unit,
    onLoadMore: () -> Unit,
    onRetry: () -> Unit,
    emptyMessage: String,
    modifier: Modifier = Modifier,
    emptyIcon: ImageVector? = null,
    emptyAction: (@Composable () -> Unit)? = null,
    header: (LazyGridScope.() -> Unit)? = null,
) {
    val gridState = rememberLazyGridState()
    InfiniteGridEffect(gridState, onLoadMore = onLoadMore)

    LazyVerticalGrid(
        columns = GridCells.Adaptive(TILE_MIN_WIDTH),
        state = gridState,
        contentPadding = PaddingValues(16.dp),
        horizontalArrangement = Arrangement.spacedBy(12.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp),
        modifier = modifier.fillMaxSize(),
    ) {
        header?.invoke(this)
        when {
            list.isInitialLoading -> items(SKELETON_TILES) { MediaPosterCardSkeleton(Modifier.loadingSemantics()) }
            list.items.isEmpty() && list.error != null -> fullWidth { ErrorState(list.error, onRetry) }
            list.isEmpty -> fullWidth { EmptyState(emptyMessage, icon = emptyIcon, action = emptyAction) }
            else -> {
                items(list.items, key = { it.key }) { media ->
                    MediaPosterCard(media, scoreStats[media.key], onNeedStats, onOpenMedia)
                }
                fullWidth { ListFooter(list, onRetry) }
            }
        }
    }
}

/** An item spanning every column of the grid (headers, states, the footer). */
fun LazyGridScope.fullWidth(key: Any? = null, content: @Composable () -> Unit) =
    item(key = key, span = { GridItemSpan(maxLineSpan) }) { content() }

/** [InfiniteListEffect] for grids: calls [onLoadMore] when the grid is scrolled close to its end. */
@Composable
fun InfiniteGridEffect(gridState: LazyGridState, buffer: Int = 6, onLoadMore: () -> Unit) {
    val currentOnLoadMore = rememberUpdatedState(onLoadMore)
    LaunchedEffect(gridState) {
        // As in InfiniteListEffect: the pair changes with the item count, so a page of duplicates still moves on
        snapshotFlow {
            val info = gridState.layoutInfo
            (info.visibleItemsInfo.lastOrNull()?.index ?: -1) to info.totalItemsCount
        }
            .distinctUntilChanged()
            .filter { (lastVisible, total) -> total > 0 && lastVisible >= total - 1 - buffer }
            .collect { currentOnLoadMore.value() }
    }
}
