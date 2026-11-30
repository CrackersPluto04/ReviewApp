package com.reviewapp.android.ui.subscription

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.width
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.WorkspacePremium
import androidx.compose.material.icons.outlined.CheckCircle
import androidx.compose.material.icons.outlined.CloudOff
import androidx.compose.material.icons.outlined.PhotoCamera
import androidx.compose.material.icons.outlined.Schedule
import androidx.compose.material.icons.outlined.WarningAmber
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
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
import androidx.compose.ui.platform.LocalUriHandler
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.LifecycleResumeEffect
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewmodel.compose.viewModel
import com.reviewapp.android.ui.components.DialogTitle
import com.reviewapp.android.domain.model.Plan
import com.reviewapp.android.domain.model.SubscriptionSummary
import com.reviewapp.android.ui.components.DetailTopBar
import com.reviewapp.android.ui.components.AppCard
import com.reviewapp.android.ui.components.ErrorState
import com.reviewapp.android.ui.components.OfflineNotice
import com.reviewapp.android.ui.offline.LocalIsOnline
import com.reviewapp.android.ui.components.LoadingState
import com.reviewapp.android.ui.components.PremiumBadge
import com.reviewapp.android.ui.theme.AppTheme
import com.reviewapp.android.util.formatDate

/** The Free plan's feature list; it is fixed text, the API describes only the Premium plan. */
private val FreeFeatures = listOf(
    "Reviews, replies and scores",
    "Collections and favourites",
    "Followers and achievements",
    "Everything the app offers today stays free",
)

/** Free vs Premium, subscribing, and the current subscription for subscribers. Visible without logging in. */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun PremiumScreen(
    onBack: () -> Unit,
    onLogin: () -> Unit,
    onOpenRecognition: () -> Unit,
    onOpenOffline: () -> Unit,
    viewModel: PremiumViewModel = viewModel(factory = PremiumViewModel.Factory),
) {
    val state by viewModel.state.collectAsStateWithLifecycle()
    val snackbarHostState = remember { SnackbarHostState() }
    val uriHandler = LocalUriHandler.current
    val currentOnLogin by rememberUpdatedState(onLogin)

    LaunchedEffect(viewModel) {
        viewModel.events.collect { event ->
            when (event) {
                // Payment happens on the provider's page in the browser, never in the app
                is PremiumEvent.OpenUrl -> runCatching { uriHandler.openUri(event.url) }
                    .onFailure { snackbarHostState.showSnackbar("No browser found to open the payment page.") }
                is PremiumEvent.Message -> snackbarHostState.showSnackbar(event.text)
                PremiumEvent.LoginRequired -> currentOnLogin()
            }
        }
    }
    LifecycleResumeEffect(viewModel) {
        viewModel.onResume()
        onPauseOrDispose { }
    }

    Scaffold(
        topBar = { DetailTopBar("Premium", onBack) },
        snackbarHost = { SnackbarHost(snackbarHostState) },
    ) { padding ->
        val modifier = Modifier.fillMaxSize().padding(padding)
        val plan = state.plan
        val isOnline = LocalIsOnline.current
        // Back online: load what failed without one
        LaunchedEffect(isOnline) { if (isOnline && plan == null && !state.isLoading) viewModel.loadPlan() }
        when {
            plan == null && !isOnline -> Column(modifier.padding(16.dp)) {
                OfflineNotice("The plans and your subscription need a connection. Offline mode keeps working meanwhile.")
            }
            plan == null && state.isLoading -> Column(modifier) { LoadingState() }
            plan == null -> Column(modifier) {
                ErrorState(state.error ?: "Could not load the plans.", viewModel::loadPlan, Modifier.fillMaxWidth())
            }
            else -> PremiumContent(state, plan, viewModel, onOpenRecognition, onOpenOffline, modifier)
        }
    }

    val subscription = state.subscription
    if (state.confirmCancel && subscription != null) {
        CancelSubscriptionDialog(
            accessEndsOn = formatDate(subscription.accessEndsAt),
            isBusy = state.isBusy,
            onConfirm = viewModel::confirmCancel,
            onDismiss = viewModel::dismissCancel,
        )
    }
}

/** The plans page content: header, the subscription card for subscribers, both plan cards and the feature links. */
@Composable
private fun PremiumContent(
    state: PremiumUiState,
    plan: Plan,
    viewModel: PremiumViewModel,
    onOpenRecognition: () -> Unit,
    onOpenOffline: () -> Unit,
    modifier: Modifier,
) {
    val subscription = state.subscription
    val isPremium = subscription?.isPremium == true

    LazyColumn(
        modifier,
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp),
    ) {
        item {
            Column(Modifier.fillMaxWidth(), horizontalAlignment = Alignment.CenterHorizontally) {
                Icon(Icons.Filled.WorkspacePremium, contentDescription = null, tint = AppTheme.extendedColors.premium, modifier = Modifier.size(56.dp))
                Text("THE Review App Premium", style = MaterialTheme.typography.headlineSmall, fontWeight = FontWeight.Bold, textAlign = TextAlign.Center)
                Text(
                    "Support the app and unlock exclusive features. Cancel any time.",
                    style = MaterialTheme.typography.bodyMedium,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                    textAlign = TextAlign.Center,
                )
            }
        }

        if (subscription != null && (isPremium || subscriptionView(subscription).canManagePayment)) {
            item { SubscriptionCard(subscription, state.isBusy, viewModel) }
        }

        item { PremiumPlanCard(plan, state, isPremium, viewModel::subscribe) }
        item { FreePlanCard(isCurrent = state.isLoggedIn && !isPremium) }

        if (state.isLoggedIn) {
            item {
                FeatureCard(
                    icon = Icons.Outlined.PhotoCamera,
                    title = "Camera recognition",
                    text = "Take a photo of a figure, poster, album cover or other collectible and get the movies, series and music it relates to.",
                    action = if (isPremium) "Try camera recognition" else "See how it works",
                    onAction = onOpenRecognition,
                )
            }
            item {
                FeatureCard(
                    icon = Icons.Outlined.CloudOff,
                    title = "Offline mode",
                    text = "Keep using the app on a flight or in the subway: your reviews and collections stay on this phone, you can " +
                        "edit them without a connection, and your changes sync when you're back online.",
                    action = if (isPremium) "Offline mode settings" else "See how it works",
                    onAction = onOpenOffline,
                )
            }
        }

        item {
            Text(
                "Terms of Service: the full terms are not published yet. Premium is currently in test mode, no real payments are taken.",
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
            )
        }
    }
}

/** A Premium feature with its icon in a gold tile, what it does and a link to it. */
@Composable
private fun FeatureCard(icon: ImageVector, title: String, text: String, action: String, onAction: () -> Unit) {
    AppCard(Modifier.fillMaxWidth()) {
        Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Box(
                    Modifier.size(40.dp).background(AppTheme.extendedColors.premium.copy(alpha = 0.18f), MaterialTheme.shapes.medium),
                    contentAlignment = Alignment.Center,
                ) {
                    Icon(icon, contentDescription = null, tint = AppTheme.extendedColors.premiumText)
                }
                Spacer(Modifier.width(12.dp))
                Text(title, style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)
            }
            Text(text, style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
            OutlinedButton(onClick = onAction) { Text(action) }
        }
    }
}

/** The user's subscription: status chips, the date that matters, a note and the actions its state allows ([subscriptionView]). */
@Composable
private fun SubscriptionCard(subscription: SubscriptionSummary, isBusy: Boolean, viewModel: PremiumViewModel) {
    val view = subscriptionView(subscription)
    AppCard(Modifier.fillMaxWidth()) {
        Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            Text("Your subscription", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
                if (subscription.isPremium) PremiumBadge()
                view.chips.forEach { StatusChip(it) }
            }
            view.warning?.let { warning ->
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Icon(Icons.Outlined.WarningAmber, contentDescription = null, tint = AppTheme.extendedColors.warning)
                    Text(warning, style = MaterialTheme.typography.bodyMedium, fontWeight = FontWeight.SemiBold, modifier = Modifier.padding(start = 8.dp))
                }
            }
            val date = formatDate(subscription.accessEndsAt)
            if (view.dateLabel != null && date != null) {
                Text("${view.dateLabel}: $date", style = MaterialTheme.typography.bodyMedium, fontWeight = FontWeight.SemiBold)
            }
            Text(view.note, style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)

            if (view.canResume) {
                Button(onClick = viewModel::resume, enabled = !isBusy, modifier = Modifier.fillMaxWidth()) { Text("Resume subscription") }
            }
            if (view.canManagePayment) {
                OutlinedButton(onClick = viewModel::managePayment, enabled = !isBusy, modifier = Modifier.fillMaxWidth()) {
                    Text("Manage payment details")
                }
            }
            if (view.canCancel) {
                TextButton(
                    onClick = viewModel::askCancel,
                    enabled = !isBusy,
                    colors = ButtonDefaults.textButtonColors(contentColor = MaterialTheme.colorScheme.error),
                    modifier = Modifier.fillMaxWidth(),
                ) { Text("Cancel subscription") }
            }
        }
    }
}

/** A coloured subscription status label. */
@Composable
private fun StatusChip(chip: SubscriptionView.Chip) {
    val color = when (chip) {
        SubscriptionView.Chip.Renews -> AppTheme.extendedColors.success
        SubscriptionView.Chip.Cancelled -> MaterialTheme.colorScheme.onSurfaceVariant
        SubscriptionView.Chip.PaymentProblem -> AppTheme.extendedColors.warning
    }
    Surface(color = color.copy(alpha = 0.15f), contentColor = color, shape = MaterialTheme.shapes.small) {
        Text(chip.label, style = MaterialTheme.typography.labelMedium, fontWeight = FontWeight.SemiBold, modifier = Modifier.padding(horizontal = 8.dp, vertical = 4.dp))
    }
}

/** The Premium plan: price, features, and Subscribe (or "Your current plan"). */
@Composable
private fun PremiumPlanCard(plan: Plan, state: PremiumUiState, isPremium: Boolean, onSubscribe: () -> Unit) {
    val price = formatPrice(plan)
    AppCard(Modifier.fillMaxWidth(), border = BorderStroke(2.dp, AppTheme.extendedColors.premium)) {
        Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Text("Premium", style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Bold)
                Icon(Icons.Filled.WorkspacePremium, contentDescription = null, tint = AppTheme.extendedColors.premium, modifier = Modifier.padding(start = 6.dp))
            }
            Text(price, style = MaterialTheme.typography.headlineSmall, color = AppTheme.extendedColors.premiumText)

            plan.features.forEach { feature ->
                FeatureRow(
                    title = feature.title,
                    description = feature.description,
                    comingSoon = feature.comingSoon,
                    available = !feature.comingSoon,
                )
            }

            if (isPremium) {
                Text("Your current plan", style = MaterialTheme.typography.labelLarge, color = AppTheme.extendedColors.premiumText, fontWeight = FontWeight.Bold)
            } else {
                // The web's `color="premium"` button: gold with its own readable text color
                Button(
                    onClick = onSubscribe,
                    enabled = !state.isBusy,
                    colors = ButtonDefaults.buttonColors(
                        containerColor = AppTheme.extendedColors.premium,
                        contentColor = AppTheme.extendedColors.onPremium,
                    ),
                    modifier = Modifier.fillMaxWidth().height(48.dp),
                ) {
                    Text(if (state.isLoggedIn) "Subscribe for $price" else "Log in to subscribe")
                }
            }
            Text(
                "Premium renews automatically every ${plan.interval} until you cancel. You can cancel any time and keep Premium " +
                    "until the end of the period you paid for. Payment happens on our payment provider's secure page.",
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
            )
        }
    }
}

/** The Free plan, marked as current for a logged-in Free user. */
@Composable
private fun FreePlanCard(isCurrent: Boolean) {
    AppCard(Modifier.fillMaxWidth()) {
        Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            Text("Free", style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Bold)
            Text("Forever", style = MaterialTheme.typography.titleMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
            FreeFeatures.forEach { FeatureRow(title = it, description = null, comingSoon = false, available = true, free = true) }
            if (isCurrent) Text("Your current plan", style = MaterialTheme.typography.labelLarge, fontWeight = FontWeight.Bold)
        }
    }
}

/** One feature line; a feature that is not available yet is dimmed and marked "coming soon". */
@Composable
private fun FeatureRow(title: String, description: String?, comingSoon: Boolean, available: Boolean, free: Boolean = false) {
    Row(verticalAlignment = Alignment.Top) {
        Icon(
            if (available) Icons.Outlined.CheckCircle else Icons.Outlined.Schedule,
            contentDescription = null,
            tint = when {
                !available -> MaterialTheme.colorScheme.outline
                free -> AppTheme.extendedColors.success
                else -> AppTheme.extendedColors.premium
            },
            modifier = Modifier.padding(top = 2.dp, end = 12.dp).size(20.dp),
        )
        Column {
            Text(if (comingSoon) "$title (coming soon)" else title, style = MaterialTheme.typography.bodyLarge)
            description?.let {
                Text(it, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
            }
        }
    }
}

/** Explains that cancelling only stops renewal: Premium stays until the paid period ends. */
@Composable
private fun CancelSubscriptionDialog(accessEndsOn: String?, isBusy: Boolean, onConfirm: () -> Unit, onDismiss: () -> Unit) {
    AlertDialog(
        onDismissRequest = onDismiss,
        title = { DialogTitle("Cancel Premium?") },
        text = {
            Text(
                "Your subscription won't renew. You keep every Premium feature " +
                    (accessEndsOn?.let { "until $it" } ?: "until the end of the period you paid for") +
                    ", and you can resume it until then. Nothing you created is deleted.",
            )
        },
        confirmButton = {
            TextButton(
                onClick = onConfirm,
                enabled = !isBusy,
                colors = ButtonDefaults.textButtonColors(contentColor = MaterialTheme.colorScheme.error),
            ) { Text("Cancel subscription") }
        },
        dismissButton = { TextButton(onClick = onDismiss, enabled = !isBusy) { Text("Keep Premium") } },
    )
}
