package com.reviewapp.android.ui.theme

import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyListScope
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Favorite
import androidx.compose.material.icons.filled.MilitaryTech
import androidx.compose.material.icons.outlined.Add
import androidx.compose.material.icons.outlined.Delete
import androidx.compose.material.icons.outlined.RateReview
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.AssistChip
import androidx.compose.material3.Button
import androidx.compose.material3.Checkbox
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FilledTonalButton
import androidx.compose.material3.FilledTonalIconButton
import androidx.compose.material3.FilterChip
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.OutlinedButton

import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.PrimaryTabRow
import androidx.compose.material3.RadioButton
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Slider
import androidx.compose.material3.SnackbarHost
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.Switch
import androidx.compose.material3.Tab
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.TopAppBar
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.unit.dp
import com.reviewapp.android.ui.components.DialogTitle
import com.reviewapp.android.domain.model.AchievementTier
import com.reviewapp.android.domain.model.FeedReview
import com.reviewapp.android.domain.model.Media
import com.reviewapp.android.domain.model.MediaReview
import com.reviewapp.android.domain.model.MediaType
import com.reviewapp.android.domain.model.ScoreStats
import com.reviewapp.android.ui.components.AppCard
import com.reviewapp.android.ui.components.AppLogo
import com.reviewapp.android.ui.components.ListRowSkeleton
import com.reviewapp.android.ui.components.PosterTileSkeleton
import com.reviewapp.android.ui.components.ReviewCardSkeleton
import com.reviewapp.android.ui.components.BackButton
import com.reviewapp.android.ui.components.EmptyState
import com.reviewapp.android.ui.components.ErrorState
import com.reviewapp.android.ui.components.FeedReviewCard
import com.reviewapp.android.ui.components.MessageBanner
import com.reviewapp.android.ui.components.OfflineNotice
import com.reviewapp.android.ui.components.MediaPosterCard
import com.reviewapp.android.ui.components.PremiumBadge
import com.reviewapp.android.ui.components.PremiumUpsell
import com.reviewapp.android.ui.components.ReviewCard
import com.reviewapp.android.ui.components.ScoreBadge
import com.reviewapp.android.ui.components.SearchField
import kotlinx.coroutines.launch

/**
 * The theme preview (debug builds only, from the account settings' Developer section; the web's `/dev/theme`):
 * the surface layers, every color role, the type scale and the main components with sample data. The switch in
 * the top bar renders the whole screen in the other mode, whatever the app's own setting is, so both palettes can
 * be checked side by side on one device.
 */
@OptIn(ExperimentalMaterial3Api::class, ExperimentalLayoutApi::class)
@Composable
fun ThemePreviewScreen(onBack: () -> Unit) {
    val appIsDark = AppTheme.extendedColors.isDark
    var dark by remember { mutableStateOf(appIsDark) }

    ReviewAppTheme(darkTheme = dark) {
        val snackbarHostState = remember { SnackbarHostState() }
        val scope = rememberCoroutineScope()
        var showSheet by remember { mutableStateOf(false) }
        var showDialog by remember { mutableStateOf(false) }

        Scaffold(
            topBar = {
                TopAppBar(
                    title = { Text("Theme preview") },
                    navigationIcon = { BackButton(onBack) },
                    actions = {
                        Text(if (dark) "Dark" else "Light", style = MaterialTheme.typography.labelLarge)
                        Switch(checked = dark, onCheckedChange = { dark = it }, modifier = Modifier.padding(horizontal = 12.dp))
                    },
                )
            },
            snackbarHost = { SnackbarHost(snackbarHostState) },
        ) { padding ->
            LazyColumn(
                Modifier.fillMaxSize().padding(padding),
                contentPadding = PaddingValues(16.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp),
            ) {
                section("Brand") { AppLogo(large = true) }
                surfaces(if (dark) DarkPalette else LightPalette)
                colorRoles()
                typeScale()
                section("Buttons") { Buttons() }
                section("Chips, toggles and progress") { Controls() }
                section("Fields and tabs") { FieldsAndTabs() }
                section("Scores, Premium and medals") { Badges() }
                section("Cards") { Cards() }
                section("States") { States() }
                section("Loading") { Skeletons() }
                section("Overlays") {
                    FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        OutlinedButton(onClick = { showSheet = true }) { Text("Open sheet") }
                        OutlinedButton(onClick = { showDialog = true }) { Text("Open dialog") }
                        OutlinedButton(onClick = { scope.launch { snackbarHostState.showSnackbar("Saved to Favourites", "Undo") } }) {
                            Text("Show snackbar")
                        }
                    }
                }
            }
        }

        if (showSheet) {
            ModalBottomSheet(onDismissRequest = { showSheet = false }) {
                Column(Modifier.padding(horizontal = 24.dp).padding(bottom = 32.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                    Text("Filters", style = MaterialTheme.typography.titleLarge)
                    Text("A bottom sheet on the paper surface with the large top corners.", color = MaterialTheme.colorScheme.onSurfaceVariant)
                    Button(onClick = { showSheet = false }, modifier = Modifier.fillMaxWidth()) { Text("Apply") }
                }
            }
        }
        if (showDialog) {
            AlertDialog(
                onDismissRequest = { showDialog = false },
                title = { DialogTitle("Delete this review?") },
                text = { Text("Dialogs sit on the raised surface with the extra-large corners.") },
                confirmButton = { TextButton(onClick = { showDialog = false }) { Text("Delete", color = MaterialTheme.colorScheme.error) } },
                dismissButton = { TextButton(onClick = { showDialog = false }) { Text("Cancel") } },
            )
        }
    }
}

private fun LazyListScope.section(title: String, content: @Composable () -> Unit) {
    item(key = title) {
        Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
            Text(title, style = MaterialTheme.typography.titleMedium)
            content()
            HorizontalDivider(Modifier.padding(top = 8.dp))
        }
    }
}

@OptIn(ExperimentalLayoutApi::class)
private fun LazyListScope.surfaces(palette: ModePalette) = section("Surfaces") {
    val s = palette.surface
    FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
        listOf("page" to s.page, "paper" to s.paper, "raised" to s.raised, "sunken" to s.sunken, "sand" to s.sand, "border" to s.border)
            .forEach { (name, value) -> Swatch(name, Color(value), MaterialTheme.colorScheme.onSurface) }
    }
}

@OptIn(ExperimentalLayoutApi::class)
private fun LazyListScope.colorRoles() = section("Color roles") {
    val c = MaterialTheme.colorScheme
    val x = AppTheme.extendedColors
    val pairs = listOf(
        Triple("primary", c.primary, c.onPrimary),
        Triple("primaryContainer", c.primaryContainer, c.onPrimaryContainer),
        Triple("secondary", c.secondary, c.onSecondary),
        Triple("secondaryContainer", c.secondaryContainer, c.onSecondaryContainer),
        Triple("tertiary (info)", c.tertiary, c.onTertiary),
        Triple("tertiaryContainer", c.tertiaryContainer, c.onTertiaryContainer),
        Triple("error", c.error, c.onError),
        Triple("errorContainer", c.errorContainer, c.onErrorContainer),
        Triple("success", x.success, x.onSuccess),
        Triple("successContainer", x.successContainer, x.onSuccessContainer),
        Triple("warning", x.warning, x.onWarning),
        Triple("warningContainer", x.warningContainer, x.onWarningContainer),
        Triple("premium", x.premium, x.onPremium),
        Triple("surfaceContainerLow", c.surfaceContainerLow, c.onSurface),
        Triple("surfaceContainer", c.surfaceContainer, c.onSurface),
        Triple("surfaceContainerHigh", c.surfaceContainerHigh, c.onSurface),
        Triple("surfaceContainerHighest", c.surfaceContainerHighest, c.onSurface),
        Triple("surfaceVariant", c.surfaceVariant, c.onSurfaceVariant),
        Triple("inverseSurface", c.inverseSurface, c.inverseOnSurface),
        Triple("outline", c.outline, c.surface),
    )
    FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
        pairs.forEach { (name, bg, fg) -> Swatch(name, bg, fg) }
    }
    Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
        Text("Secondary text", color = c.onSurfaceVariant)
        Text("Gold text", color = x.premiumText)
        Text("Primary text", color = c.primary)
    }
}

@Composable
private fun Swatch(name: String, background: Color, content: Color) {
    Box(
        Modifier
            .width(104.dp)
            .height(56.dp)
            .background(background, MaterialTheme.shapes.extraSmall)
            .border(1.dp, AppTheme.extendedColors.border, MaterialTheme.shapes.extraSmall)
            .padding(6.dp),
    ) {
        Text(name, style = MaterialTheme.typography.labelSmall, color = content)
    }
}

private fun LazyListScope.typeScale() = section("Type scale") {
    val t = MaterialTheme.typography
    listOf<Pair<String, TextStyle>>(
        "Headline large (Fraunces)" to t.headlineLarge,
        "Headline small (Fraunces)" to t.headlineSmall,
        "Title large" to t.titleLarge,
        "Title medium" to t.titleMedium,
        "Body large: the review text, with a comfortable line height." to t.bodyLarge,
        "Body medium: secondary paragraphs and descriptions." to t.bodyMedium,
        "Label large" to t.labelLarge,
        "Label small" to t.labelSmall,
    ).forEach { (text, style) -> Text(text, style = style) }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun Buttons() {
    FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
        Button(onClick = {}) { Text("Rate & review") }
        FilledTonalButton(onClick = {}) { Text("Follow") }
        OutlinedButton(onClick = {}) { Text("Try again") }
        TextButton(onClick = {}) { Text("Cancel") }
        Button(onClick = {}, enabled = false) { Text("Disabled") }
        IconButton(onClick = {}) { Icon(Icons.Outlined.Delete, contentDescription = "Delete") }
        FilledTonalIconButton(onClick = {}) { Icon(Icons.Outlined.Add, contentDescription = "Add") }
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun Controls() {
    var on by remember { mutableStateOf(true) }
    var checked by remember { mutableStateOf(true) }
    var slider by remember { mutableFloatStateOf(0.7f) }
    FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
        FilterChip(selected = true, onClick = {}, label = { Text("Popular") })
        FilterChip(selected = false, onClick = {}, label = { Text("Newest") })
        AssistChip(onClick = {}, label = { Text("Clear") })
    }
    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
        Switch(checked = on, onCheckedChange = { on = it })
        Checkbox(checked = checked, onCheckedChange = { checked = it })
        RadioButton(selected = true, onClick = {})
        RadioButton(selected = false, onClick = {})
        CircularProgressIndicator(Modifier.size(24.dp), strokeWidth = 3.dp)
    }
    Slider(value = slider, onValueChange = { slider = it })
    LinearProgressIndicator(progress = { 0.6f }, modifier = Modifier.fillMaxWidth())
}

@Composable
private fun FieldsAndTabs() {
    var text by remember { mutableStateOf("Dune: Part Two") }
    var query by remember { mutableStateOf("") }
    var tab by remember { mutableIntStateOf(0) }
    OutlinedTextField(value = text, onValueChange = { text = it }, label = { Text("Title") }, modifier = Modifier.fillMaxWidth())
    OutlinedTextField(
        value = "ab",
        onValueChange = {},
        label = { Text("Username") },
        isError = true,
        supportingText = { Text("At least 3 characters.") },
        modifier = Modifier.fillMaxWidth(),
    )
    SearchField(value = query, onValueChange = { query = it }, onSearch = {})
    PrimaryTabRow(selectedTabIndex = tab) {
        listOf("Reviews", "Collections", "Achievements").forEachIndexed { index, label ->
            Tab(selected = tab == index, onClick = { tab = index }, text = { Text(label) })
        }
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun Badges() {
    FlowRow(horizontalArrangement = Arrangement.spacedBy(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
        ScoreBadge(8.5)
        ScoreBadge(5.5)
        ScoreBadge(2.0)
        PremiumBadge()
        Icon(Icons.Filled.Favorite, contentDescription = "Favourite", tint = AppTheme.extendedColors.favourite)
        AchievementTier.entries.forEach { Icon(Icons.Filled.MilitaryTech, contentDescription = it.name, tint = it.color, modifier = Modifier.size(28.dp)) }
    }
}

private val SampleMedia = Media(
    externalApiId = "693134",
    mediaType = MediaType.Movie,
    title = "Dune: Part Two",
    releaseDate = "2024-02-27",
    posterUrl = null,
    overview = "Paul Atreides unites with the Fremen while on a warpath of revenge against the conspirators who destroyed his family.",
    creator = "Denis Villeneuve",
)

@Composable
private fun Cards() {
    MediaPosterCard(SampleMedia, ScoreStats(8.4, 12), onNeedStats = {}, onClick = {}, modifier = Modifier.width(170.dp), badge = "Direct")
    ReviewCard(
        MediaReview(1, 9.0, "A towering, patient epic. The sound design alone is worth it.", "Visuals, score", "Long", "reviewer", null, "2026-11-28", "2026-11-28", 3),
        onClick = {},
        onOpenProfile = {},
    )
    FeedReviewCard(
        FeedReview(2, "moviefan", null, "Dune: Part Two", null, MediaType.Movie, "693134", 6.5, "Gorgeous but slow in the middle.", null, null, "2026-11-27", 0),
        onClick = {},
        onOpenMedia = {},
        onOpenProfile = {},
    )
    Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
        MediaPosterCard(SampleMedia, ScoreStats(8.4, 12), onNeedStats = {}, onClick = {}, modifier = Modifier.width(150.dp))
        AppCard(Modifier.weight(1f)) {
            Text("AppCard: paper, hairline border, soft shadow in light mode.", Modifier.padding(12.dp))
        }
    }
    PremiumUpsell(onSeePremium = {})
}

@Composable
private fun States() {
    MessageBanner("Your email is verified.", isError = false)
    MessageBanner("Wrong password.", isError = true)
    OfflineNotice("You're offline. Showing what's saved on this phone.")
    EmptyState("No reviews yet. Be the first to write one!", icon = Icons.Outlined.RateReview, action = { Button(onClick = {}) { Text("Write a review") } })
    ErrorState("Could not load the reviews.", onRetry = {})
}

@Composable
private fun Skeletons() {
    Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
        PosterTileSkeleton(width = 150.dp)
        PosterTileSkeleton(width = 150.dp)
    }
    ReviewCardSkeleton()
    ListRowSkeleton()
}
