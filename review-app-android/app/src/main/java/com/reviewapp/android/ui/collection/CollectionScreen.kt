package com.reviewapp.android.ui.collection

import androidx.compose.animation.core.animateDpAsState
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.grid.GridCells
import androidx.compose.foundation.lazy.grid.GridItemSpan
import androidx.compose.foundation.lazy.grid.LazyVerticalGrid
import androidx.compose.foundation.lazy.grid.items
import androidx.compose.foundation.lazy.grid.rememberLazyGridState
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.Favorite
import androidx.compose.material.icons.outlined.CollectionsBookmark
import androidx.compose.material.icons.outlined.Delete
import androidx.compose.material.icons.outlined.DragIndicator
import androidx.compose.material.icons.outlined.Edit
import androidx.compose.material.icons.outlined.FolderOff
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FilledTonalIconButton
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.IconButtonDefaults
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Scaffold
import androidx.compose.material3.SnackbarHost
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.RectangleShape
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewmodel.compose.viewModel
import com.reviewapp.android.ui.components.DialogTitle
import com.reviewapp.android.domain.model.CollectionItem
import com.reviewapp.android.domain.model.Media
import com.reviewapp.android.domain.model.MediaCollection
import com.reviewapp.android.domain.model.MediaType
import com.reviewapp.android.ui.components.AppCard
import com.reviewapp.android.ui.components.DetailTopBar
import com.reviewapp.android.ui.components.EmptyState
import com.reviewapp.android.ui.components.ErrorState
import com.reviewapp.android.ui.components.MediaPosterCardSkeleton
import com.reviewapp.android.ui.components.Poster
import com.reviewapp.android.ui.components.RefreshableBox
import com.reviewapp.android.ui.components.SyncBadge
import com.reviewapp.android.ui.components.icon
import com.reviewapp.android.ui.components.loadingSemantics
import com.reviewapp.android.ui.components.posterAspect
import com.reviewapp.android.ui.theme.AppTheme
import com.reviewapp.android.ui.theme.rememberAppHaptics
import com.reviewapp.android.util.formatDate
import com.reviewapp.android.util.pluralize
import sh.calvin.reorderable.ReorderableCollectionItemScope
import sh.calvin.reorderable.ReorderableItem
import sh.calvin.reorderable.rememberReorderableLazyGridState

/** The scale of a tile while it is being dragged, so it reads as lifted off the grid. */
private const val LIFTED_SCALE = 1.05f

/**
 * A collection's titles as a poster grid under a summary card. The owner removes titles and long-presses a tile
 * to drag it into a new order (it lifts, the phone ticks as it passes other tiles and on the drop). Pull to
 * refresh reloads it in place, but not while a tile is being dragged.
 */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun CollectionScreen(
    onBack: () -> Unit,
    onOpenMedia: (Media) -> Unit,
    viewModel: CollectionViewModel = viewModel(factory = CollectionViewModel.Factory),
) {
    val state by viewModel.state.collectAsStateWithLifecycle()
    val snackbarHostState = remember { SnackbarHostState() }
    val currentOnBack by rememberUpdatedState(onBack)

    LaunchedEffect(viewModel) {
        viewModel.events.collect { event ->
            when (event) {
                is CollectionEvent.Message -> snackbarHostState.showSnackbar(event.text)
                CollectionEvent.Deleted -> currentOnBack()
            }
        }
    }

    val collection = state.collection
    Scaffold(
        topBar = {
            DetailTopBar(
                title = collection?.name ?: "Collection",
                onBack = onBack,
                actions = {
                    if (state.canEdit) {
                        IconButton(onClick = { viewModel.showEditDialog(true) }) {
                            Icon(Icons.Outlined.Edit, contentDescription = "Edit collection")
                        }
                        IconButton(onClick = { viewModel.askDelete(true) }) {
                            Icon(Icons.Outlined.Delete, contentDescription = "Delete collection")
                        }
                    }
                },
            )
        },
        snackbarHost = { SnackbarHost(snackbarHostState) },
    ) { padding ->
        val modifier = Modifier.fillMaxSize().padding(padding)
        when {
            collection == null && state.isLoading -> LoadingGrid(modifier)
            collection == null -> Box(modifier) {
                if (state.notFound) {
                    EmptyState("This collection doesn't exist or is private.", icon = Icons.Outlined.FolderOff)
                } else {
                    ErrorState(state.error ?: "Could not load this collection.", { viewModel.load() }, Modifier.fillMaxWidth())
                }
            }
            else -> CollectionGrid(collection, state.items, state.isRefreshing, viewModel, onOpenMedia, modifier)
        }
    }

    CollectionDialogs(state, viewModel)
}

/** Poster skeletons in the grid's layout while the collection loads for the first time. */
@Composable
private fun LoadingGrid(modifier: Modifier) {
    LazyVerticalGrid(
        columns = GridCells.Adaptive(150.dp),
        contentPadding = PaddingValues(16.dp),
        horizontalArrangement = Arrangement.spacedBy(12.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp),
        userScrollEnabled = false,
        modifier = modifier,
    ) {
        items(6) { MediaPosterCardSkeleton(Modifier.loadingSemantics()) }
    }
}

/** The summary card and the tiles; the tiles are drag-reorderable for the owner and reported to the ViewModel as the drag goes. */
@Composable
private fun CollectionGrid(
    collection: MediaCollection,
    items: List<CollectionItem>,
    isRefreshing: Boolean,
    viewModel: CollectionViewModel,
    onOpenMedia: (Media) -> Unit,
    modifier: Modifier,
) {
    val haptics = rememberAppHaptics()
    val gridState = rememberLazyGridState()
    val reorderState = rememberReorderableLazyGridState(gridState) { from, to ->
        viewModel.move(from.key, to.key)
        haptics.tick()
    }

    RefreshableBox(
        isRefreshing = isRefreshing,
        onRefresh = viewModel::refresh,
        enabled = !reorderState.isAnyItemDragging,
        modifier = modifier,
    ) {
        LazyVerticalGrid(
            columns = GridCells.Adaptive(150.dp),
            state = gridState,
            contentPadding = PaddingValues(16.dp),
            horizontalArrangement = Arrangement.spacedBy(12.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp),
            modifier = Modifier.fillMaxSize(),
        ) {
            item(key = "info", span = { GridItemSpan(maxLineSpan) }) {
                CollectionSummary(collection, showReorderHint = collection.isOwner && items.size > 1)
            }
            if (items.isEmpty()) {
                item(key = "empty", span = { GridItemSpan(maxLineSpan) }) {
                    EmptyState(
                        if (collection.isOwner) "This collection is empty. Use the add-to-collection button on any title to add it here."
                        else "This collection is empty.",
                        icon = Icons.Outlined.CollectionsBookmark,
                    )
                }
            }
            items(items, key = { it.dbMediaId }) { item ->
                ReorderableItem(reorderState, key = item.dbMediaId, enabled = collection.isOwner) { isDragging ->
                    CollectionMediaTile(
                        item = item,
                        isOwner = collection.isOwner,
                        isDragging = isDragging,
                        onOpen = { onOpenMedia(item.media) },
                        onRemove = { viewModel.askRemove(item) },
                        onDragStarted = {
                            haptics.longPress()
                            viewModel.startDrag(item.dbMediaId)
                        },
                        onDragStopped = {
                            haptics.drop()
                            viewModel.endDrag(item.dbMediaId)
                        },
                    )
                }
            }
        }
    }
}

/** The card above the grid: the collection's icon, size, visibility and creation date, and its sync marker. */
@Composable
private fun CollectionSummary(collection: MediaCollection, showReorderHint: Boolean) {
    AppCard(Modifier.fillMaxWidth()) {
        Row(Modifier.padding(16.dp), verticalAlignment = Alignment.CenterVertically) {
            val (icon, container, content) = if (collection.isDefault) {
                Triple(Icons.Filled.Favorite, AppTheme.extendedColors.errorContainer, AppTheme.extendedColors.favourite)
            } else {
                Triple(collection.visibility.icon, MaterialTheme.colorScheme.secondaryContainer, MaterialTheme.colorScheme.onSecondaryContainer)
            }
            Box(Modifier.size(48.dp).background(container, MaterialTheme.shapes.medium), contentAlignment = Alignment.Center) {
                Icon(icon, contentDescription = null, tint = content)
            }
            Spacer(Modifier.width(16.dp))
            Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(2.dp)) {
                Text(
                    pluralize(collection.mediaCount, "title", "titles"),
                    style = MaterialTheme.typography.titleMedium,
                    fontWeight = FontWeight.SemiBold,
                )
                Text(
                    listOfNotNull(collection.visibility.label, formatDate(collection.createdAt)?.let { "Created $it" }).joinToString(" · "),
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                )
                SyncBadge(collection.syncState, Modifier.padding(top = 2.dp))
            }
        }
        if (showReorderHint) {
            Row(
                Modifier.padding(start = 16.dp, end = 16.dp, bottom = 12.dp),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Icon(
                    Icons.Outlined.DragIndicator,
                    contentDescription = null,
                    tint = MaterialTheme.colorScheme.onSurfaceVariant,
                    modifier = Modifier.size(16.dp),
                )
                Spacer(Modifier.width(6.dp))
                Text(
                    "Long-press and drag a title to reorder.",
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                )
            }
        }
    }
}

/**
 * One title: the poster with the owner's remove button, the title and its facts. While dragged it lifts (larger,
 * a deeper shadow, the primary outline); a tap opens the title, a long press starts the drag.
 */
@Composable
private fun ReorderableCollectionItemScope.CollectionMediaTile(
    item: CollectionItem,
    isOwner: Boolean,
    isDragging: Boolean,
    onOpen: () -> Unit,
    onRemove: () -> Unit,
    onDragStarted: () -> Unit,
    onDragStopped: () -> Unit,
) {
    val media = item.media
    val interactionSource = remember { MutableInteractionSource() }
    val elevation by animateDpAsState(if (isDragging) 12.dp else 0.dp, label = "dragElevation")
    val scale by animateFloatAsState(if (isDragging) LIFTED_SCALE else 1f, label = "dragScale")
    AppCard(
        onClick = onOpen,
        interactionSource = interactionSource,
        elevation = elevation,
        border = BorderStroke(
            if (isDragging) 2.dp else 1.dp,
            if (isDragging) MaterialTheme.colorScheme.primary else AppTheme.extendedColors.border,
        ),
        modifier = Modifier
            .graphicsLayer {
                scaleX = scale
                scaleY = scale
            }
            .then(
                if (isOwner) {
                    Modifier.longPressDraggableHandle(
                        onDragStarted = { onDragStarted() },
                        onDragStopped = onDragStopped,
                        interactionSource = interactionSource,
                    )
                } else {
                    Modifier
                },
            ),
    ) {
        Box {
            Poster(
                media.posterUrl,
                media.mediaType,
                Modifier.fillMaxWidth().aspectRatio(posterAspect(media.mediaType)),
                shape = RectangleShape,
            )
            if (isOwner) {
                FilledTonalIconButton(
                    onClick = onRemove,
                    colors = IconButtonDefaults.filledTonalIconButtonColors(
                        containerColor = MaterialTheme.colorScheme.surfaceContainerHigh.copy(alpha = 0.9f),
                    ),
                    modifier = Modifier.align(Alignment.TopEnd).padding(6.dp).size(32.dp),
                ) {
                    Icon(Icons.Filled.Close, contentDescription = "Remove ${media.title} from collection", modifier = Modifier.size(18.dp))
                }
            }
        }
        Column(Modifier.padding(horizontal = 12.dp, vertical = 10.dp), verticalArrangement = Arrangement.spacedBy(2.dp)) {
            Text(
                media.title,
                style = MaterialTheme.typography.titleSmall,
                fontWeight = FontWeight.SemiBold,
                maxLines = 2,
                minLines = 2,
                overflow = TextOverflow.Ellipsis,
            )
            Text(
                if (media.mediaType == MediaType.Music) media.creator.ifBlank { "Unknown artist" }
                else media.releaseDate?.take(4)?.ifBlank { null } ?: "Unknown year",
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis,
            )
            SyncBadge(item.syncState, Modifier.padding(top = 2.dp))
        }
    }
}

/** The edit form, the delete confirmation and the remove-title confirmation. */
@Composable
private fun CollectionDialogs(state: CollectionUiState, viewModel: CollectionViewModel) {
    val collection = state.collection ?: return
    if (state.showEditDialog) {
        CollectionFormDialog(
            title = "Edit collection",
            confirmLabel = "Save",
            isSaving = state.isSaving,
            error = state.editError,
            onConfirm = viewModel::save,
            onDismiss = { viewModel.showEditDialog(false) },
            initialName = collection.name,
            initialVisibility = collection.visibility,
        )
    }
    if (state.askDelete) {
        AlertDialog(
            onDismissRequest = { if (!state.isDeleting) viewModel.askDelete(false) },
            title = { DialogTitle("Delete collection?") },
            text = { Text("\"${collection.name}\" will be deleted. The titles in it aren't affected. This can't be undone.") },
            confirmButton = {
                TextButton(onClick = viewModel::delete, enabled = !state.isDeleting) {
                    Text("Delete", color = MaterialTheme.colorScheme.error)
                }
            },
            dismissButton = { TextButton(onClick = { viewModel.askDelete(false) }, enabled = !state.isDeleting) { Text("Cancel") } },
        )
    }
    state.itemToRemove?.let { item ->
        AlertDialog(
            onDismissRequest = { viewModel.askRemove(null) },
            title = { DialogTitle("Remove from collection?") },
            text = { Text("Remove ${item.media.title} from \"${collection.name}\"?") },
            confirmButton = {
                TextButton(onClick = viewModel::removeItem) { Text("Remove", color = MaterialTheme.colorScheme.error) }
            },
            dismissButton = { TextButton(onClick = { viewModel.askRemove(null) }) { Text("Cancel") } },
        )
    }
}
