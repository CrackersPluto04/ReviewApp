package com.reviewapp.android.ui.components

import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.RowScope
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.TopAppBar
import androidx.compose.material3.TopAppBarDefaults
import androidx.compose.material3.TopAppBarScrollBehavior
import androidx.compose.runtime.Composable
import androidx.compose.ui.text.style.TextOverflow

/*
 * The two top bars of the app. Both sit on the page tone and change to the paper tone (`surfaceContainer`) when
 * content scrolls under them, instead of drawing a shadow; that needs the screen to pass a scroll behavior
 * (`TopAppBarDefaults.pinnedScrollBehavior()`) and add its `nestedScrollConnection` to the Scaffold.
 */

/** The colors of both bars: page while at rest, paper once content is scrolled under the bar. */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun barColors() = TopAppBarDefaults.topAppBarColors(
    containerColor = MaterialTheme.colorScheme.surface,
    scrolledContainerColor = MaterialTheme.colorScheme.surfaceContainer,
)

/**
 * The bar of a top-level screen (the bottom navigation's tabs): the title in the display font, or a custom
 * [titleContent] such as the wordmark. A tab's own screen has no back button; [navigationIcon] adds one when the
 * same screen is also pushed (another user's profile).
 */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun TopLevelTopBar(
    title: String,
    scrollBehavior: TopAppBarScrollBehavior? = null,
    titleContent: (@Composable () -> Unit)? = null,
    navigationIcon: @Composable () -> Unit = {},
    actions: @Composable RowScope.() -> Unit = {},
) {
    TopAppBar(
        title = titleContent ?: {
            Text(title, style = MaterialTheme.typography.headlineSmall, maxLines = 1, overflow = TextOverflow.Ellipsis)
        },
        navigationIcon = navigationIcon,
        actions = actions,
        colors = barColors(),
        scrollBehavior = scrollBehavior,
    )
}

/**
 * The bar of a pushed screen: back, the title (one line, ellipsized) with an optional [subtitle], and actions.
 * [onBack] null leaves the back button out (a screen that must be left through its own buttons);
 * [navigationIcon] replaces it (the review form's Close).
 */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun DetailTopBar(
    title: String,
    onBack: (() -> Unit)?,
    subtitle: String? = null,
    scrollBehavior: TopAppBarScrollBehavior? = null,
    navigationIcon: (@Composable () -> Unit)? = null,
    actions: @Composable RowScope.() -> Unit = {},
) {
    TopAppBar(
        title = {
            Column {
                Text(title, style = MaterialTheme.typography.titleLarge, maxLines = 1, overflow = TextOverflow.Ellipsis)
                subtitle?.let {
                    Text(
                        it,
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis,
                    )
                }
            }
        },
        navigationIcon = navigationIcon ?: { if (onBack != null) BackButton(onBack) },
        actions = actions,
        colors = barColors(),
        scrollBehavior = scrollBehavior,
    )
}
