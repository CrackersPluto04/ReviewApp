package com.reviewapp.android.ui.settings

import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.Logout
import androidx.compose.material.icons.outlined.AlternateEmail
import androidx.compose.material.icons.outlined.Badge
import androidx.compose.material.icons.outlined.CloudOff
import androidx.compose.material.icons.outlined.Devices
import androidx.compose.material.icons.outlined.Info
import androidx.compose.material.icons.outlined.Key
import androidx.compose.material.icons.outlined.MarkEmailRead
import androidx.compose.material.icons.outlined.Palette
import androidx.compose.material.icons.outlined.Password
import androidx.compose.material.icons.outlined.Security
import androidx.compose.material.icons.outlined.WorkspacePremium
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.ListItem
import androidx.compose.material3.ListItemDefaults
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Scaffold
import androidx.compose.material3.SnackbarHost
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.buildAnnotatedString
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.withStyle
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.LifecycleResumeEffect
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewmodel.compose.viewModel
import com.reviewapp.android.domain.model.SecurityStatus
import com.reviewapp.android.ui.components.DetailTopBar
import com.reviewapp.android.ui.components.AppCard
import com.reviewapp.android.ui.components.ErrorState
import com.reviewapp.android.ui.components.OfflineNotice
import com.reviewapp.android.ui.offline.LocalIsOnline
import com.reviewapp.android.ui.components.LoadingState
import com.reviewapp.android.ui.components.PremiumUpsell
import com.reviewapp.android.ui.theme.AppTheme

/**
 * The owner's account settings, opened from the profile's settings icon: account, security, subscription, offline
 * mode and sessions. Offline only the entries that work without the backend (Premium, offline mode, log out) remain.
 */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun AccountSettingsScreen(
    onBack: () -> Unit,
    onOpenPremium: () -> Unit,
    onOpenOffline: () -> Unit,
    /** Opens the theme preview; null hides the Developer section (release builds). */
    onOpenThemePreview: (() -> Unit)? = null,
    viewModel: AccountSettingsViewModel = viewModel(factory = AccountSettingsViewModel.Factory),
) {
    val state by viewModel.state.collectAsStateWithLifecycle()
    val snackbarHostState = remember { SnackbarHostState() }
    val currentOnBack by rememberUpdatedState(onBack)

    LaunchedEffect(viewModel) {
        viewModel.events.collect { event ->
            when (event) {
                is AccountSettingsEvent.Message -> snackbarHostState.showSnackbar(event.text)
                AccountSettingsEvent.LoggedOut -> currentOnBack()
            }
        }
    }
    // The email may have been verified or changed in the browser meanwhile
    LifecycleResumeEffect(viewModel) {
        viewModel.onResume()
        onPauseOrDispose { }
    }

    Scaffold(
        topBar = { DetailTopBar("Account settings", onBack) },
        snackbarHost = { SnackbarHost(snackbarHostState) },
    ) { padding ->
        val status = state.status
        val modifier = Modifier.fillMaxSize().padding(padding)
        val isOnline = LocalIsOnline.current
        // Back online: load what failed without one
        LaunchedEffect(isOnline) { if (isOnline && status == null && !state.isLoading) viewModel.loadStatus() }
        when {
            status == null && state.isLoading -> Box(modifier) { LoadingState() }
            // Offline: what works without a connection (Premium, offline mode, log out) stays reachable
            status == null && !isOnline -> SettingsList(state, null, viewModel, onOpenPremium, onOpenOffline, onOpenThemePreview, modifier)
            status == null -> Box(modifier) {
                ErrorState(state.error ?: "Could not load your account settings.", { viewModel.loadStatus() }, Modifier.fillMaxWidth())
            }
            else -> SettingsList(state, status, viewModel, onOpenPremium, onOpenOffline, onOpenThemePreview, modifier)
        }
    }

    AccountDialogs(state, viewModel)
}

/**
 * The settings, grouped like the web's account menu into rounded cards under section titles: Account, Security,
 * Subscription, Sessions and (debug builds) Developer. Without a [status] (offline) the account and security
 * cards give way to a notice.
 */
@Composable
private fun SettingsList(
    state: AccountSettingsUiState,
    /** Null offline: the account and security sections need the backend. */
    status: SecurityStatus?,
    viewModel: AccountSettingsViewModel,
    onOpenPremium: () -> Unit,
    onOpenOffline: () -> Unit,
    onOpenThemePreview: (() -> Unit)?,
    modifier: Modifier,
) {
    LazyColumn(
        modifier,
        contentPadding = PaddingValues(start = 16.dp, end = 16.dp, top = 8.dp, bottom = 24.dp),
        verticalArrangement = Arrangement.spacedBy(20.dp),
    ) {
        if (status == null) {
            item { OfflineNotice("Changing your username, email, password or two-factor settings needs a connection.") }
        } else {
            item { AccountSection(state, status, viewModel) }
            item { SecuritySection(state, status, viewModel) }
        }
        item { SubscriptionSection(state, onOpenPremium, onOpenOffline) }
        item {
            SettingsSection("Sessions") {
                SettingsItem(Icons.AutoMirrored.Filled.Logout, "Log out", "Log out on this device", viewModel::logout)
                RowDivider()
                SettingsItem(
                    icon = Icons.Outlined.Devices,
                    title = "Log out of all devices",
                    subtitle = "Every device, this one included",
                    onClick = viewModel::askLogoutAll,
                    color = MaterialTheme.colorScheme.error,
                )
            }
        }
        if (onOpenThemePreview != null) {
            item {
                SettingsSection("Developer") {
                    SettingsItem(Icons.Outlined.Palette, "Theme preview", "Colors, type and components in both modes", onOpenThemePreview)
                }
            }
        }
    }
}

/** Username, email (with a waiting change) and password, each opening its dialog. */
@Composable
private fun AccountSection(state: AccountSettingsUiState, status: SecurityStatus, viewModel: AccountSettingsViewModel) {
    SettingsSection("Account") {
        SettingsItem(Icons.Outlined.Badge, "Username", state.username, viewModel::openUsername)
        RowDivider()
        SettingsItem(
            icon = Icons.Outlined.AlternateEmail,
            title = "Email",
            subtitle = status.email + (status.pendingEmail?.let { "\nPending: $it" } ?: ""),
            onClick = viewModel::openEmail,
        )
        RowDivider()
        SettingsItem(Icons.Outlined.Password, "Password", "Change your password", viewModel::openPassword)
    }
}

/** The email verification, a waiting email change and two-factor authentication. */
@Composable
private fun SecuritySection(state: AccountSettingsUiState, status: SecurityStatus, viewModel: AccountSettingsViewModel) {
    SettingsSection("Security") {
        VerificationItem(state, status, viewModel::resendVerification)
        status.pendingEmail?.let { pending ->
            PendingEmailNotice(pending, enabled = !state.isSubmitting, onCancel = viewModel::cancelPendingEmail)
        }
        RowDivider()
        TwoFactorItem(status, onOpen = viewModel::openTwoFactor)
    }
}

/** The Premium entry (the upsell card for Free users) and offline mode. */
@Composable
private fun SubscriptionSection(state: AccountSettingsUiState, onOpenPremium: () -> Unit, onOpenOffline: () -> Unit) {
    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
        SectionHeader("Subscription")
        if (!state.isPremium) {
            PremiumUpsell(
                onSeePremium = onOpenPremium,
                title = "You're on the Free plan",
                message = "Subscribe to Premium to unlock exclusive features.",
            )
        }
        AppCard(Modifier.fillMaxWidth()) {
            if (state.isPremium) {
                SettingsItem(
                    icon = Icons.Outlined.WorkspacePremium,
                    title = "Premium",
                    subtitle = "Manage your subscription and payment details",
                    onClick = onOpenPremium,
                )
                RowDivider()
            }
            SettingsItem(
                icon = Icons.Outlined.CloudOff,
                title = "Offline mode",
                subtitle = if (state.isPremium) "Use the app without a connection" else "Premium: use the app without a connection",
                onClick = onOpenOffline,
            )
        }
    }
}

/** A section: its title above a card holding the rows. */
@Composable
private fun SettingsSection(title: String, content: @Composable ColumnScope.() -> Unit) {
    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
        SectionHeader(title)
        AppCard(Modifier.fillMaxWidth(), content = content)
    }
}

/** A section's title. */
@Composable
private fun SectionHeader(text: String) {
    Text(
        text,
        style = MaterialTheme.typography.titleSmall,
        color = MaterialTheme.colorScheme.primary,
        modifier = Modifier.padding(horizontal = 4.dp).semantics { heading() },
    )
}

/** The hairline between two rows of a card, inset to the text. */
@Composable
private fun RowDivider() = HorizontalDivider(Modifier.padding(start = 56.dp))

/** One row: icon, title, optional subtitle and trailing content; clickable when [onClick] is given. */
@Composable
private fun SettingsItem(
    icon: androidx.compose.ui.graphics.vector.ImageVector,
    title: String,
    subtitle: String?,
    onClick: (() -> Unit)?,
    color: Color = Color.Unspecified,
    trailing: (@Composable () -> Unit)? = null,
) {
    ListItem(
        headlineContent = { Text(title, color = color) },
        supportingContent = subtitle?.let { { Text(it) } },
        leadingContent = {
            Icon(icon, contentDescription = null, tint = if (color == Color.Unspecified) MaterialTheme.colorScheme.onSurfaceVariant else color)
        },
        trailingContent = trailing,
        colors = ListItemDefaults.colors(containerColor = Color.Transparent),
        modifier = if (onClick != null) Modifier.clickable(onClick = onClick) else Modifier,
    )
}

/** A small coloured label, the web's status chips. */
@Composable
private fun StatusChip(text: String, positive: Boolean) {
    val color = if (positive) AppTheme.extendedColors.success else AppTheme.extendedColors.warning
    Surface(
        color = color.copy(alpha = 0.15f),
        contentColor = color,
        shape = MaterialTheme.shapes.small,
    ) {
        Text(
            text,
            style = MaterialTheme.typography.labelMedium,
            fontWeight = FontWeight.SemiBold,
            modifier = Modifier.padding(horizontal = 8.dp, vertical = 4.dp),
        )
    }
}

/** The email verification state, with a resend button (and its cooldown) while unverified. */
@Composable
private fun VerificationItem(state: AccountSettingsUiState, status: SecurityStatus, onResend: () -> Unit) {
    Column {
        SettingsItem(
            icon = Icons.Outlined.MarkEmailRead,
            title = "Email verification",
            subtitle = if (status.isEmailConfirmed) {
                status.email
            } else {
                "Verify your address to enable two-factor authentication and to change your email."
            },
            onClick = null,
            trailing = { StatusChip(if (status.isEmailConfirmed) "Verified" else "Not verified", status.isEmailConfirmed) },
        )
        if (!status.isEmailConfirmed) {
            val seconds = state.verificationResendSecondsLeft
            OutlinedButton(
                onClick = onResend,
                enabled = seconds == 0 && !state.isSubmitting,
                modifier = Modifier.padding(start = 56.dp, end = 16.dp, bottom = 8.dp),
            ) {
                Text(if (seconds > 0) "Send verification email (${seconds}s)" else "Send verification email")
            }
        }
    }
}

/** Explains the email change that waits for its confirmation link (an info block inside the Security card) and offers to cancel it. */
@Composable
private fun PendingEmailNotice(pendingEmail: String, enabled: Boolean, onCancel: () -> Unit) {
    val x = AppTheme.extendedColors
    Surface(
        color = x.infoContainer,
        contentColor = x.onInfoContainer,
        shape = MaterialTheme.shapes.medium,
        modifier = Modifier.fillMaxWidth().padding(horizontal = 12.dp).padding(bottom = 12.dp),
    ) {
        Column {
            Row(Modifier.padding(start = 12.dp, top = 12.dp, end = 12.dp, bottom = 4.dp)) {
                Icon(Icons.Outlined.Info, contentDescription = null, tint = x.onInfoContainer, modifier = Modifier.padding(top = 2.dp, end = 12.dp))
                Text(
                    buildAnnotatedString {
                        append("Change to ")
                        withStyle(MaterialTheme.typography.bodyMedium.toSpanStyle().copy(fontWeight = FontWeight.Bold)) { append(pendingEmail) }
                        append(" is waiting for confirmation. Open the link we sent to that address.")
                    },
                    style = MaterialTheme.typography.bodyMedium,
                    modifier = Modifier.weight(1f),
                )
            }
            TextButton(onClick = onCancel, enabled = enabled, modifier = Modifier.align(Alignment.End).padding(end = 4.dp)) {
                Text("Cancel change")
            }
        }
    }
}

/** The 2FA state with its enable / disable button; enabling needs a verified email. */
@Composable
private fun TwoFactorItem(status: SecurityStatus, onOpen: (enable: Boolean) -> Unit) {
    Column {
        SettingsItem(
            icon = Icons.Outlined.Security,
            title = "Two-factor authentication",
            subtitle = "When it's on, logging in also requires a 6-digit code that we send to your email address.",
            onClick = null,
            trailing = { StatusChip(if (status.isTwoFactorEnabled) "On" else "Off", status.isTwoFactorEnabled) },
        )
        Column(
            Modifier.padding(start = 56.dp, end = 16.dp, bottom = 8.dp),
            verticalArrangement = Arrangement.spacedBy(4.dp),
        ) {
            if (status.isTwoFactorEnabled) {
                OutlinedButton(
                    onClick = { onOpen(false) },
                    colors = ButtonDefaults.outlinedButtonColors(contentColor = MaterialTheme.colorScheme.error),
                ) {
                    Text("Disable two-factor authentication")
                }
            } else {
                Button(onClick = { onOpen(true) }, enabled = status.isEmailConfirmed) {
                    Icon(Icons.Outlined.Key, contentDescription = null, modifier = Modifier.padding(end = 8.dp))
                    Text("Enable two-factor authentication")
                }
                if (!status.isEmailConfirmed) {
                    Text(
                        "Verify your email address first.",
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                    )
                }
            }
        }
    }
}
