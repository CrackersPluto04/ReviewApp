package com.reviewapp.android.ui.profile

import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Box
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.MoreVert
import androidx.compose.material.icons.outlined.Group
import androidx.compose.material.icons.outlined.PersonRemove
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.ListItemDefaults
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.style.TextOverflow
import com.reviewapp.android.ui.components.DialogTitle
import com.reviewapp.android.ui.components.ListRowSkeleton
import com.reviewapp.android.ui.components.RefreshableBox
import com.reviewapp.android.ui.components.loadingSemantics
import com.reviewapp.android.ui.theme.rememberAppHaptics
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.FilledTonalButton
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.ListItem
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.PrimaryTabRow
import androidx.compose.material3.Scaffold
import androidx.compose.material3.SnackbarHost
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.Tab
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.lifecycle.ViewModel
import androidx.lifecycle.ViewModelProvider
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.createSavedStateHandle
import androidx.lifecycle.viewModelScope
import androidx.lifecycle.viewmodel.compose.viewModel
import androidx.lifecycle.viewmodel.initializer
import androidx.lifecycle.viewmodel.viewModelFactory
import androidx.navigation.toRoute
import com.reviewapp.android.data.AuthState
import com.reviewapp.android.data.SessionManager
import com.reviewapp.android.data.remote.ApiResult
import com.reviewapp.android.data.repository.UserRepository
import com.reviewapp.android.di.appContainer
import com.reviewapp.android.domain.model.UserSummary
import com.reviewapp.android.ui.components.DetailTopBar
import com.reviewapp.android.ui.components.EmptyState
import com.reviewapp.android.ui.components.ErrorState
import com.reviewapp.android.ui.components.UserAvatar
import com.reviewapp.android.ui.navigation.FollowListRoute
import kotlinx.coroutines.async
import kotlinx.coroutines.channels.Channel
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.distinctUntilChanged
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.flow.receiveAsFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch

/** Both lists of one user, which one is shown and the actions in progress. */
data class FollowListUiState(
    /** The Following tab is selected instead of Followers. */
    val showFollowing: Boolean = false,
    val followers: List<UserSummary> = emptyList(),
    val following: List<UserSummary> = emptyList(),
    val isLoading: Boolean = true,
    val error: String? = null,
    val currentUserId: Int? = null,
    /** The lists belong to the logged-in user, who may remove their followers. */
    val isOwner: Boolean = false,
    /** Users with a follow, unfollow or remove request running; their buttons are disabled. */
    val busyUserIds: Set<Int> = emptySet(),
    /** The follower whose removal awaits confirmation. */
    val followerToRemove: UserSummary? = null,
    /** Pull to refresh is reloading both lists while they stay on screen. */
    val isRefreshing: Boolean = false,
) {
    /** The list of the selected tab. */
    val users: List<UserSummary> get() = if (showFollowing) following else followers
}

/**
 * The web's `FollowerListDialog` as a screen: both lists, follow/unfollow, and removing own followers.
 * [requestSync] asks the offline sync to run (a no-op while the offline mode is off), used by the owner's refresh.
 */
class FollowListViewModel(
    route: FollowListRoute,
    private val userRepository: UserRepository,
    sessionManager: SessionManager,
    private val requestSync: () -> Unit,
) : ViewModel() {

    val username = route.username

    private val _state = MutableStateFlow(FollowListUiState(showFollowing = route.showFollowing))
    val state: StateFlow<FollowListUiState> = _state.asStateFlow()

    private val _messages = Channel<String>(Channel.BUFFERED)

    /** Failures of follow actions, shown once on the snackbar. */
    val messages = _messages.receiveAsFlow()

    private val _loginRequired = Channel<Unit>(Channel.CONFLATED)

    /** A logged-out user tapped Follow; the screen opens the login. */
    val loginRequired = _loginRequired.receiveAsFlow()

    init {
        // The "do I follow them" flags depend on who is logged in
        viewModelScope.launch {
            sessionManager.state
                .map { (it as? AuthState.LoggedIn)?.user }
                .distinctUntilChanged { old, new -> old?.id == new?.id }
                .collect { user ->
                    _state.update { it.copy(currentUserId = user?.id, isOwner = user?.username == username) }
                    load()
                }
        }
    }

    /** Loads both lists together, so the tab titles show both counts at once. */
    fun load() {
        _state.update { it.copy(isLoading = true, error = null) }
        viewModelScope.launch {
            val followers = async { userRepository.followers(username) }
            val following = async { userRepository.following(username) }
            val f1 = followers.await()
            val f2 = following.await()
            _state.update {
                if (f1 is ApiResult.Success && f2 is ApiResult.Success) {
                    it.copy(followers = f1.data, following = f2.data, isLoading = false)
                } else {
                    it.copy(isLoading = false, error = (f1 as? ApiResult.Error ?: f2 as ApiResult.Error).message)
                }
            }
        }
    }

    /**
     * Pull to refresh: both lists again while the old ones stay; a failure keeps them (and says so unless there
     * was no connection). The owner's refresh also asks the offline sync to run.
     */
    fun refresh() {
        if (_state.value.isRefreshing) return
        if (_state.value.isOwner) requestSync()
        _state.update { it.copy(isRefreshing = true) }
        viewModelScope.launch {
            val followers = async { userRepository.followers(username) }
            val following = async { userRepository.following(username) }
            val f1 = followers.await()
            val f2 = following.await()
            _state.update {
                if (f1 is ApiResult.Success && f2 is ApiResult.Success) {
                    it.copy(followers = f1.data, following = f2.data, error = null, isRefreshing = false)
                } else {
                    it.copy(isRefreshing = false)
                }
            }
            val error = f1 as? ApiResult.Error ?: f2 as? ApiResult.Error
            if (error != null && !error.isNetwork) _messages.send(error.message)
        }
    }

    /** Switches between the Followers and Following tabs. */
    fun selectTab(showFollowing: Boolean) = _state.update { it.copy(showFollowing = showFollowing) }

    /** Optimistic, put back on failure; the user stays in the list either way (like the web). */
    fun toggleFollow(user: UserSummary) {
        val current = _state.value
        if (current.currentUserId == null) {
            _loginRequired.trySend(Unit)
            return
        }
        if (user.id in current.busyUserIds) return
        val follow = !user.isFollowed
        setFollowed(user.id, follow, busy = true)
        viewModelScope.launch {
            val result = userRepository.setFollowing(user.id, follow, user.username, user.profilePictureUrl)
            setFollowed(user.id, if (result is ApiResult.Success) follow else !follow, busy = false)
            if (result is ApiResult.Error) _messages.send(result.message)
        }
    }

    private fun setFollowed(userId: Int, followed: Boolean, busy: Boolean) = _state.update { state ->
        fun List<UserSummary>.mark() = map { if (it.id == userId) it.copy(isFollowed = followed) else it }
        state.copy(
            followers = state.followers.mark(),
            following = state.following.mark(),
            busyUserIds = if (busy) state.busyUserIds + userId else state.busyUserIds - userId,
        )
    }

    /** Asks for confirmation to remove [user] as a follower; `null` cancels. */
    fun askRemoveFollower(user: UserSummary?) = _state.update { it.copy(followerToRemove = user) }

    /** Removes the confirmed follower from the list once the request succeeded. */
    fun removeFollower() {
        val user = _state.value.followerToRemove ?: return
        _state.update { it.copy(followerToRemove = null, busyUserIds = it.busyUserIds + user.id) }
        viewModelScope.launch {
            val result = userRepository.removeFollower(user.id)
            _state.update { state ->
                state.copy(
                    followers = if (result is ApiResult.Success) state.followers.filterNot { it.id == user.id } else state.followers,
                    busyUserIds = state.busyUserIds - user.id,
                )
            }
            if (result is ApiResult.Error) _messages.send(result.message)
        }
    }

    companion object {
        val Factory: ViewModelProvider.Factory = viewModelFactory {
            initializer {
                val c = appContainer()
                FollowListViewModel(
                    createSavedStateHandle().toRoute<FollowListRoute>(), c.userRepository, c.sessionManager, c.syncEngine::requestSync,
                )
            }
        }
    }
}

/** Followers / Following of a user with follow buttons and, on one's own followers, Remove. */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun FollowListScreen(
    onBack: () -> Unit,
    onOpenProfile: (String) -> Unit,
    onLoginRequired: () -> Unit,
    viewModel: FollowListViewModel = viewModel(factory = FollowListViewModel.Factory),
) {
    val state by viewModel.state.collectAsStateWithLifecycle()
    val snackbarHostState = remember { SnackbarHostState() }
    val currentOnLoginRequired by rememberUpdatedState(onLoginRequired)

    LaunchedEffect(viewModel) {
        launch { viewModel.messages.collect { snackbarHostState.showSnackbar(it) } }
        viewModel.loginRequired.collect { currentOnLoginRequired() }
    }

    Scaffold(
        topBar = { DetailTopBar(viewModel.username, onBack) },
        snackbarHost = { SnackbarHost(snackbarHostState) },
    ) { padding ->
        Column(Modifier.fillMaxSize().padding(padding)) {
            PrimaryTabRow(selectedTabIndex = if (state.showFollowing) 1 else 0, containerColor = MaterialTheme.colorScheme.background) {
                Tab(
                    selected = !state.showFollowing,
                    onClick = { viewModel.selectTab(false) },
                    text = { Text(if (state.isLoading) "Followers" else "Followers (${state.followers.size})", maxLines = 1) },
                    unselectedContentColor = MaterialTheme.colorScheme.onSurfaceVariant,
                )
                Tab(
                    selected = state.showFollowing,
                    onClick = { viewModel.selectTab(true) },
                    text = { Text(if (state.isLoading) "Following" else "Following (${state.following.size})", maxLines = 1) },
                    unselectedContentColor = MaterialTheme.colorScheme.onSurfaceVariant,
                )
            }
            RefreshableBox(
                isRefreshing = state.isRefreshing,
                onRefresh = viewModel::refresh,
                enabled = !state.isLoading,
                modifier = Modifier.fillMaxSize(),
            ) {
                LazyColumn(Modifier.fillMaxSize()) {
                    when {
                        state.isLoading -> items(6, key = { "skeleton-$it" }) { ListRowSkeleton(Modifier.loadingSemantics()) }
                        state.error != null -> item(key = "error") {
                            ErrorState(state.error!!, viewModel::load, Modifier.fillMaxWidth())
                        }
                        state.users.isEmpty() -> item(key = "empty") {
                            EmptyState(
                                if (state.showFollowing) "Not following anyone yet." else "No followers yet.",
                                icon = Icons.Outlined.Group,
                            )
                        }
                        else -> items(state.users, key = { it.id }) { user ->
                            UserRow(
                                user = user,
                                isSelf = user.id == state.currentUserId,
                                canRemove = state.isOwner && !state.showFollowing,
                                isBusy = user.id in state.busyUserIds,
                                onOpen = { onOpenProfile(user.username) },
                                onToggleFollow = { viewModel.toggleFollow(user) },
                                onRemove = { viewModel.askRemoveFollower(user) },
                            )
                        }
                    }
                }
            }
        }
    }

    state.followerToRemove?.let { user ->
        AlertDialog(
            onDismissRequest = { viewModel.askRemoveFollower(null) },
            title = { DialogTitle("Remove follower?") },
            text = { Text("${user.username} won't follow you anymore. They can follow you again later.") },
            confirmButton = {
                TextButton(onClick = viewModel::removeFollower) { Text("Remove", color = MaterialTheme.colorScheme.error) }
            },
            dismissButton = { TextButton(onClick = { viewModel.askRemoveFollower(null) }) { Text("Cancel") } },
        )
    }
}

/**
 * A user with their follow state: one Follow / Unfollow pill and, on the owner's followers, a menu with
 * "Remove follower" (two buttons side by side wouldn't fit a phone at large font sizes). The logged-in user's own
 * row has no actions.
 */
@Composable
private fun UserRow(
    user: UserSummary,
    isSelf: Boolean,
    canRemove: Boolean,
    isBusy: Boolean,
    onOpen: () -> Unit,
    onToggleFollow: () -> Unit,
    onRemove: () -> Unit,
) {
    val haptics = rememberAppHaptics()
    ListItem(
        headlineContent = {
            Text(user.username, fontWeight = FontWeight.SemiBold, maxLines = 1, overflow = TextOverflow.Ellipsis)
        },
        leadingContent = { UserAvatar(user.username, user.profilePictureUrl) },
        trailingContent = if (isSelf) null else {
            {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    val toggle = {
                        haptics.toggle(!user.isFollowed)
                        onToggleFollow()
                    }
                    if (user.isFollowed) {
                        OutlinedButton(onClick = toggle, enabled = !isBusy) { Text("Unfollow") }
                    } else {
                        FilledTonalButton(onClick = toggle, enabled = !isBusy) { Text("Follow") }
                    }
                    if (canRemove) RemoveFollowerMenu(user.username, enabled = !isBusy, onRemove = onRemove)
                }
            }
        },
        colors = ListItemDefaults.colors(containerColor = Color.Transparent),
        modifier = Modifier.clickable(onClick = onOpen),
    )
}

/** The owner's overflow menu on a follower's row, with the one destructive action. */
@Composable
private fun RemoveFollowerMenu(username: String, enabled: Boolean, onRemove: () -> Unit) {
    var expanded by remember { mutableStateOf(false) }
    Box {
        IconButton(onClick = { expanded = true }, enabled = enabled) {
            Icon(Icons.Filled.MoreVert, contentDescription = "More actions for $username")
        }
        DropdownMenu(expanded = expanded, onDismissRequest = { expanded = false }) {
            DropdownMenuItem(
                text = { Text("Remove follower", color = MaterialTheme.colorScheme.error) },
                leadingIcon = { Icon(Icons.Outlined.PersonRemove, null, tint = MaterialTheme.colorScheme.error) },
                onClick = {
                    expanded = false
                    onRemove()
                },
            )
        }
    }
}
