package com.reviewapp.android.ui.notifications

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowForward
import androidx.compose.material.icons.filled.EmojiEvents
import androidx.compose.material.icons.filled.MoreVert
import androidx.compose.material.icons.outlined.ChatBubbleOutline
import androidx.compose.material.icons.outlined.CreditCardOff
import androidx.compose.material.icons.outlined.Delete
import androidx.compose.material.icons.outlined.DeleteSweep
import androidx.compose.material.icons.outlined.DoneAll
import androidx.compose.material.icons.outlined.Info
import androidx.compose.material.icons.outlined.MarkEmailRead
import androidx.compose.material.icons.outlined.MarkEmailUnread
import androidx.compose.material.icons.outlined.Notifications
import androidx.compose.material.icons.outlined.NotificationsNone
import androidx.compose.material.icons.outlined.PersonAdd
import androidx.compose.material.icons.outlined.WorkspacePremium
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FilledTonalButton
import androidx.compose.material3.FilterChip
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Scaffold
import androidx.compose.material3.SnackbarHost
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.compositeOver
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewmodel.compose.viewModel
import com.reviewapp.android.domain.model.AppNotification
import com.reviewapp.android.domain.model.NotificationSort
import com.reviewapp.android.domain.model.NotificationStatus
import com.reviewapp.android.domain.model.NotificationType
import com.reviewapp.android.ui.components.AppCard
import com.reviewapp.android.ui.components.DetailTopBar
import com.reviewapp.android.ui.components.DialogTitle
import com.reviewapp.android.ui.components.DropdownFilterChip
import com.reviewapp.android.ui.components.EmptyState
import com.reviewapp.android.ui.components.ErrorState
import com.reviewapp.android.ui.components.FilterChipRow
import com.reviewapp.android.ui.components.InfiniteListEffect
import com.reviewapp.android.ui.components.ListCardSkeleton
import com.reviewapp.android.ui.components.ListFooter
import com.reviewapp.android.ui.components.RefreshableBox
import com.reviewapp.android.ui.components.SyncBadge
import com.reviewapp.android.ui.components.UserAvatar
import com.reviewapp.android.ui.components.loadingSemantics
import com.reviewapp.android.ui.theme.AppTheme
import com.reviewapp.android.util.Option
import com.reviewapp.android.util.formatDateTime

private val sortOptions = NotificationSort.entries.map { Option(it.name, it.label) }

/**
 * The current user's notifications (the web's `NotificationsDialog` as a full screen): the Seen / Unseen chips
 * and the sort, then the cards; pull to refresh loads the first page again in place.
 */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun NotificationsScreen(
    onBack: () -> Unit,
    onLogin: () -> Unit,
    onOpenTarget: (NotificationTarget) -> Unit,
    viewModel: NotificationsViewModel = viewModel(factory = NotificationsViewModel.Factory),
) {
    val state by viewModel.state.collectAsStateWithLifecycle()
    val unseenCount by viewModel.unseenCount.collectAsStateWithLifecycle()
    val snackbarHostState = remember { SnackbarHostState() }
    val listState = rememberLazyListState()
    val currentOnOpenTarget by rememberUpdatedState(onOpenTarget)

    LaunchedEffect(viewModel) {
        viewModel.events.collect { event ->
            when (event) {
                is NotificationsEvent.Message -> snackbarHostState.showSnackbar(event.text)
                is NotificationsEvent.Open -> currentOnOpenTarget(event.target)
            }
        }
    }
    InfiniteListEffect(listState) { viewModel.loadMore() }

    Scaffold(
        topBar = {
            DetailTopBar(
                title = if (state.isLoggedIn) "Notifications (${state.list.totalCount})" else "Notifications",
                subtitle = if (!state.isLoggedIn) null else if (unseenCount == 0) "You are all caught up" else "$unseenCount unseen",
                onBack = onBack,
                actions = {
                    if (state.isLoggedIn) {
                        IconButton(onClick = viewModel::markAllSeen, enabled = unseenCount > 0 && !state.isBusy) {
                            Icon(Icons.Outlined.DoneAll, contentDescription = "Mark all as seen")
                        }
                        OverflowMenu(enabled = !state.isBusy, onDeleteSeen = { viewModel.askDeleteSeen(true) })
                    }
                },
            )
        },
        snackbarHost = { SnackbarHost(snackbarHostState) },
    ) { padding ->
        val modifier = Modifier.fillMaxSize().padding(padding)
        if (!state.isLoggedIn) {
            Box(modifier, contentAlignment = Alignment.Center) {
                EmptyState(
                    "Log in to see your notifications.",
                    icon = Icons.Outlined.Notifications,
                    action = { Button(onClick = onLogin) { Text("Log in or sign up") } },
                )
            }
            return@Scaffold
        }
        val list = state.list
        RefreshableBox(
            isRefreshing = state.isRefreshing,
            onRefresh = viewModel::refresh,
            enabled = list.loaded,
            modifier = modifier,
        ) {
            LazyColumn(
                state = listState,
                contentPadding = PaddingValues(bottom = 24.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp),
                modifier = Modifier.fillMaxSize(),
            ) {
                item(key = "filters") {
                    FilterChipRow(Modifier.padding(horizontal = 16.dp).padding(top = 4.dp)) {
                        FilterChip(selected = state.seenOn, onClick = viewModel::toggleSeenFilter, label = { Text("Seen") })
                        FilterChip(selected = state.unseenOn, onClick = viewModel::toggleUnseenFilter, label = { Text("Unseen") })
                        DropdownFilterChip(
                            label = "Sort by",
                            options = sortOptions,
                            selected = state.sort.name,
                            onSelect = { name -> viewModel.selectSort(NotificationSort.entries.firstOrNull { it.name == name } ?: NotificationSort.Newest) },
                            highlighted = state.sort != NotificationSort.Newest,
                        )
                    }
                }
                when {
                    !list.loaded && list.isLoading -> items(4, key = { "skeleton-$it" }) {
                        ListCardSkeleton(Modifier.padding(horizontal = 16.dp).loadingSemantics())
                    }
                    list.items.isEmpty() && list.error != null -> item { ErrorState(list.error, viewModel::retry) }
                    list.isEmpty -> item {
                        EmptyState(
                            when (state.status) {
                                NotificationStatus.All -> "You have no notifications yet."
                                NotificationStatus.Seen -> "No seen notifications."
                                NotificationStatus.Unseen -> "No unseen notifications."
                            },
                            icon = Icons.Outlined.NotificationsNone,
                        )
                    }
                    else -> {
                        items(list.items, key = { it.id }) { notification ->
                            NotificationCard(
                                notification = notification,
                                hasTarget = viewModel.hasTarget(notification),
                                onToggleSeen = { viewModel.toggleSeen(notification) },
                                onDelete = { viewModel.delete(notification) },
                                onOpen = { viewModel.open(notification) },
                                modifier = Modifier.padding(horizontal = 16.dp).animateItem(),
                            )
                        }
                        item(key = "footer") { ListFooter(list.isLoading, list.error, viewModel::retry, updatedAt = list.updatedAt) }
                    }
                }
            }
        }
    }

    if (state.askDeleteSeen) {
        AlertDialog(
            onDismissRequest = { viewModel.askDeleteSeen(false) },
            title = { DialogTitle("Delete seen notifications?") },
            text = { Text("Delete every seen notification? This can't be undone.") },
            confirmButton = {
                TextButton(onClick = viewModel::deleteSeen) {
                    Text("Delete", color = MaterialTheme.colorScheme.error)
                }
            },
            dismissButton = { TextButton(onClick = { viewModel.askDeleteSeen(false) }) { Text("Cancel") } },
        )
    }
}

/** The top bar's menu with "Delete all seen". */
@Composable
private fun OverflowMenu(enabled: Boolean, onDeleteSeen: () -> Unit) {
    var expanded by remember { mutableStateOf(false) }
    Box {
        IconButton(onClick = { expanded = true }) { Icon(Icons.Filled.MoreVert, contentDescription = "More options") }
        DropdownMenu(expanded = expanded, onDismissRequest = { expanded = false }) {
            DropdownMenuItem(
                text = { Text("Delete all seen") },
                leadingIcon = { Icon(Icons.Outlined.DeleteSweep, contentDescription = null) },
                enabled = enabled,
                onClick = {
                    expanded = false
                    onDeleteSeen()
                },
            )
        }
    }
}

/**
 * One notification, laid out like the web's phone card: the icon or actor, the title (bold with a dot while
 * unseen, the card tinted and outlined in the accent) and its type and time, the message, then the actions under it (seen toggle, delete
 * and "Take me there" when it has a target, which a tap on the card also does).
 */
@Composable
private fun NotificationCard(
    notification: AppNotification,
    hasTarget: Boolean,
    onToggleSeen: () -> Unit,
    onDelete: () -> Unit,
    onOpen: () -> Unit,
    modifier: Modifier = Modifier,
) {
    val unseen = !notification.isSeen
    val colors = MaterialTheme.colorScheme
    AppCard(
        onClick = if (hasTarget) onOpen else null,
        // A light primary tint and an accent outline, like the web's unseen card; the text keeps the normal colors
        containerColor = if (unseen) colors.primary.copy(alpha = 0.08f).compositeOver(colors.surfaceContainerLow) else colors.surfaceContainerLow,
        border = BorderStroke(1.dp, if (unseen) colors.primary.copy(alpha = 0.45f) else AppTheme.extendedColors.border),
        modifier = modifier.fillMaxWidth(),
    ) {
        val textColor = colors.onSurface
        Column(Modifier.padding(start = 16.dp, end = 8.dp, top = 14.dp, bottom = 6.dp)) {
            Row(Modifier.padding(end = 8.dp), verticalAlignment = Alignment.Top) {
                NotificationIcon(notification)
                Spacer(Modifier.width(12.dp))
                Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(2.dp)) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        if (unseen) {
                            Box(
                                Modifier
                                    .padding(end = 8.dp)
                                    .size(8.dp)
                                    .background(colors.primary, CircleShape)
                                    .semantics { contentDescription = "Unseen" },
                            )
                        }
                        Text(
                            notification.title,
                            style = MaterialTheme.typography.titleSmall,
                            fontWeight = if (unseen) FontWeight.Bold else FontWeight.Medium,
                            color = textColor,
                            maxLines = 2,
                            overflow = TextOverflow.Ellipsis,
                        )
                    }
                    Text(
                        listOfNotNull(notification.type.label, formatDateTime(notification.createdAt)).joinToString(" · "),
                        style = MaterialTheme.typography.bodySmall,
                        color = colors.onSurfaceVariant,
                    )
                    SyncBadge(notification.syncState, Modifier.padding(top = 2.dp))
                }
            }
            Text(
                notification.message,
                style = MaterialTheme.typography.bodyMedium,
                color = textColor,
                modifier = Modifier.padding(top = 10.dp, end = 8.dp),
            )
            Row(Modifier.fillMaxWidth().padding(top = 4.dp), verticalAlignment = Alignment.CenterVertically) {
                IconButton(onClick = onToggleSeen) {
                    Icon(
                        if (unseen) Icons.Outlined.MarkEmailRead else Icons.Outlined.MarkEmailUnread,
                        contentDescription = if (unseen) "Mark as seen" else "Mark as unseen",
                        tint = textColor,
                    )
                }
                IconButton(onClick = onDelete) { Icon(Icons.Outlined.Delete, contentDescription = "Delete", tint = textColor) }
                Spacer(Modifier.weight(1f))
                if (hasTarget) {
                    FilledTonalButton(onClick = onOpen) {
                        Text("Take me there")
                        Spacer(Modifier.width(6.dp))
                        Icon(Icons.AutoMirrored.Filled.ArrowForward, contentDescription = null, modifier = Modifier.size(18.dp))
                    }
                }
            }
        }
    }
}

/** The actor's avatar, or an icon of the notification's type. */
@Composable
private fun NotificationIcon(notification: AppNotification) {
    val actor = notification.actorUsername
    if (actor != null) {
        UserAvatar(actor, notification.actorProfilePictureUrl)
        return
    }
    val icon = when (notification.type) {
        NotificationType.AchievementUnlocked -> Icons.Filled.EmojiEvents
        NotificationType.ReviewReply, NotificationType.ReplyReply -> Icons.Outlined.ChatBubbleOutline
        NotificationType.NewFollower -> Icons.Outlined.PersonAdd
        NotificationType.SubscriptionStarted, NotificationType.SubscriptionCancelled, NotificationType.SubscriptionEnded ->
            Icons.Outlined.WorkspacePremium
        NotificationType.PaymentFailed -> Icons.Outlined.CreditCardOff
        NotificationType.System -> Icons.Outlined.Info
    }
    Box(
        Modifier.size(40.dp).clip(CircleShape).background(MaterialTheme.colorScheme.secondaryContainer),
        contentAlignment = Alignment.Center,
    ) {
        Icon(icon, contentDescription = null, tint = MaterialTheme.colorScheme.onSecondaryContainer, modifier = Modifier.size(22.dp))
    }
}
