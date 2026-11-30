package com.reviewapp.android.ui.offline

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.expandVertically
import androidx.compose.animation.shrinkVertically
import androidx.compose.foundation.clickable
import androidx.compose.material.icons.automirrored.filled.KeyboardArrowRight
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.navigationBars
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.windowInsetsPadding
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.CloudOff
import androidx.compose.material.icons.outlined.CloudSync
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.compositionLocalOf
import kotlinx.coroutines.flow.map
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.lifecycle.ViewModel
import androidx.lifecycle.ViewModelProvider
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewModelScope
import androidx.lifecycle.viewmodel.compose.viewModel
import androidx.lifecycle.viewmodel.initializer
import androidx.lifecycle.viewmodel.viewModelFactory
import com.reviewapp.android.ui.theme.AppTheme
import com.reviewapp.android.data.sync.Connectivity
import com.reviewapp.android.data.sync.OfflineStatus
import com.reviewapp.android.di.appContainer
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.stateIn

/**
 * Whether the backend can be reached, for screens whose features need a connection (camera recognition, the
 * subscription, account changes, replies, user search): they explain it instead of failing. Provided by the root.
 */
val LocalIsOnline = compositionLocalOf { true }

/** Activity scoped: the strip is part of the root, above the bottom bar. It combines the connectivity, the offline status and the sync's activity into the strip's text. */
class ConnectivityViewModel(
    connectivity: StateFlow<Connectivity>,
    status: StateFlow<OfflineStatus>,
    running: StateFlow<Boolean>,
    pausedUntil: StateFlow<Long?>,
) : ViewModel() {

    private val sync = combine(running, pausedUntil) { isRunning, paused -> SyncActivity(isRunning, paused != null) }

    /** The strip's content, or `null` when it is hidden. */
    val banner: StateFlow<ConnectivityBanner?> = combine(connectivity, status, sync, ::connectivityBanner)
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), connectivityBanner(connectivity.value, status.value))

    /** The backend can be reached (for [LocalIsOnline]). */
    val isOnline: StateFlow<Boolean> = connectivity.map { it == Connectivity.Online }
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), connectivity.value == Connectivity.Online)

    companion object {
        val Factory: ViewModelProvider.Factory = viewModelFactory {
            initializer {
                val c = appContainer()
                ConnectivityViewModel(c.connectivityMonitor.connectivity, c.offlineGateway.status, c.syncEngine.running, c.syncEngine.pausedUntil)
            }
        }
    }
}

/**
 * A thin strip saying the app is offline, can't reach the backend, is syncing, or has changes waiting; hidden
 * otherwise. With changes waiting a tap opens them ([onOpenChanges]). [aboveNavigationBar]: the bottom bar is below
 * it (else it keeps clear of the system navigation bar itself).
 */
@Composable
fun ConnectivityStrip(
    aboveNavigationBar: Boolean,
    onOpenChanges: () -> Unit,
    viewModel: ConnectivityViewModel = viewModel(factory = ConnectivityViewModel.Factory),
) {
    val banner by viewModel.banner.collectAsStateWithLifecycle()
    // Keeps the last text while the strip animates away
    var shown by remember { mutableStateOf(banner) }
    if (banner != null) shown = banner
    AnimatedVisibility(visible = banner != null, enter = expandVertically(), exit = shrinkVertically()) {
        val current = shown ?: return@AnimatedVisibility
        val colors = MaterialTheme.colorScheme
        Surface(
            // Problems (offline, unreachable, needs attention) in the error tint, progress and waiting in the info tint
            color = if (current.problem) colors.errorContainer else AppTheme.extendedColors.infoContainer,
            contentColor = if (current.problem) colors.onErrorContainer else AppTheme.extendedColors.onInfoContainer,
            modifier = Modifier
                .fillMaxWidth()
                .then(if (current.opensChanges) Modifier.clickable(onClickLabel = "See waiting changes", onClick = onOpenChanges) else Modifier),
        ) {
            Row(
                verticalAlignment = Alignment.CenterVertically,
                modifier = Modifier
                    .then(if (aboveNavigationBar) Modifier else Modifier.windowInsetsPadding(WindowInsets.navigationBars))
                    .padding(horizontal = 16.dp, vertical = 6.dp)
                    .semantics { liveRegion = LiveRegionMode.Polite },
            ) {
                Icon(
                    if (current.disconnected) Icons.Outlined.CloudOff else Icons.Outlined.CloudSync,
                    contentDescription = null,
                    modifier = Modifier.size(18.dp),
                )
                Text(
                    current.text,
                    style = MaterialTheme.typography.labelLarge,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis,
                    modifier = Modifier.padding(start = 8.dp).weight(1f),
                )
                if (current.opensChanges) {
                    Icon(Icons.AutoMirrored.Filled.KeyboardArrowRight, contentDescription = null, modifier = Modifier.size(18.dp))
                }
            }
        }
    }
}
