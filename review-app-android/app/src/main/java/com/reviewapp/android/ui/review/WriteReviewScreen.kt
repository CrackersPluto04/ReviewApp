package com.reviewapp.android.ui.review

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.outlined.History
import androidx.compose.material3.Button
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Slider
import androidx.compose.material3.SliderDefaults
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.stateDescription
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewmodel.compose.viewModel
import com.reviewapp.android.domain.model.Media
import com.reviewapp.android.ui.components.AppCard
import com.reviewapp.android.ui.components.DetailTopBar
import com.reviewapp.android.ui.components.ErrorState
import com.reviewapp.android.ui.components.InfoNotice
import com.reviewapp.android.ui.components.LimitedTextField
import com.reviewapp.android.ui.components.LoadingState
import com.reviewapp.android.ui.components.MessageBanner
import com.reviewapp.android.ui.components.Poster
import com.reviewapp.android.ui.components.VisibilityChoice
import com.reviewapp.android.ui.components.posterAspect
import com.reviewapp.android.ui.components.reviewVisibilityHint
import com.reviewapp.android.ui.theme.color
import com.reviewapp.android.ui.theme.rememberAppHaptics
import com.reviewapp.android.util.MAX_SCORE
import com.reviewapp.android.util.MIN_SCORE
import com.reviewapp.android.util.Validation
import com.reviewapp.android.util.formatDate
import com.reviewapp.android.util.formatScore
import com.reviewapp.android.util.scoreTier
import com.reviewapp.android.util.snapScore

/**
 * The review form: the media, then grouped sections for the score, the text with pros and cons and the
 * visibility. Save sits in a bar at the bottom that stays above the keyboard. [onClose] is called after saving
 * and by the close button.
 */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun WriteReviewScreen(
    onClose: () -> Unit,
    viewModel: WriteReviewViewModel = viewModel(factory = WriteReviewViewModel.Factory),
) {
    val state by viewModel.state.collectAsStateWithLifecycle()

    LaunchedEffect(viewModel) {
        viewModel.saved.collect { onClose() }
    }

    val showForm = !state.isLoading && state.loadError == null
    Scaffold(
        topBar = {
            DetailTopBar(
                title = if (state.isEdit) "Edit your review" else "Write your review",
                subtitle = if (state.isEdit) "You already reviewed this, saving updates it" else null,
                onBack = onClose,
                navigationIcon = {
                    IconButton(onClick = onClose) { Icon(Icons.Filled.Close, contentDescription = "Close") }
                },
            )
        },
        bottomBar = { if (showForm) SaveBar(state, viewModel::save) },
    ) { padding ->
        val modifier = Modifier.fillMaxSize().padding(padding)
        when {
            state.isLoading -> Box(modifier) { LoadingState() }
            state.loadError != null -> Box(modifier) { ErrorState(state.loadError!!, viewModel::load, Modifier.fillMaxWidth()) }
            else -> ReviewForm(state, viewModel, modifier)
        }
    }
}

@Composable
private fun ReviewForm(state: WriteReviewUiState, viewModel: WriteReviewViewModel, modifier: Modifier) {
    val draft = state.draft
    Column(
        modifier
            .verticalScroll(rememberScrollState())
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(24.dp),
    ) {
        Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
            state.media?.let { MediaSummary(it) }
            if (state.restoredDraft) {
                InfoNotice("Your unsaved changes are back. Save them, or go back to throw them away.", icon = Icons.Outlined.History)
            }
        }

        FormSection("Your score") {
            ScoreCard(score = draft.score, onScoreChange = { score -> viewModel.updateDraft { copy(score = score) } })
        }

        FormSection("Your review") {
            LimitedTextField(
                value = draft.reviewText,
                onValueChange = { text -> viewModel.updateDraft { copy(reviewText = text) } },
                label = "What did you think?",
                maxLength = Validation.MAX_REVIEW_LENGTH,
                minLines = 5,
            )
            LimitedTextField(
                value = draft.pros,
                onValueChange = { text -> viewModel.updateDraft { copy(pros = text) } },
                label = "Pros",
                maxLength = Validation.MAX_PROS_CONS_LENGTH,
                minLines = 2,
            )
            LimitedTextField(
                value = draft.cons,
                onValueChange = { text -> viewModel.updateDraft { copy(cons = text) } },
                label = "Cons",
                maxLength = Validation.MAX_PROS_CONS_LENGTH,
                minLines = 2,
            )
        }

        FormSection("Who can see it") {
            VisibilityChoice(
                selected = draft.visibility,
                onSelect = { visibility -> viewModel.updateDraft { copy(visibility = visibility) } },
                hint = ::reviewVisibilityHint,
            )
        }

        state.saveError?.let { MessageBanner(it, isError = true) }
    }
}

/** A titled group of the form. */
@Composable
private fun FormSection(title: String, content: @Composable ColumnScope.() -> Unit) {
    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
        Text(title, style = MaterialTheme.typography.titleMedium, modifier = Modifier.semantics { heading() })
        content()
    }
}

/** The bottom bar with the full-width Save button; the Scaffold keeps it above the keyboard through [imePadding]. */
@Composable
private fun SaveBar(state: WriteReviewUiState, onSave: () -> Unit) {
    Surface(color = MaterialTheme.colorScheme.surfaceContainer, modifier = Modifier.imePadding()) {
        Column {
            HorizontalDivider()
            Button(
                onClick = onSave,
                enabled = state.canSave,
                modifier = Modifier.fillMaxWidth().padding(horizontal = 16.dp, vertical = 12.dp).height(52.dp),
            ) {
                if (state.isSaving) {
                    CircularProgressIndicator(Modifier.size(22.dp), strokeWidth = 2.dp)
                } else {
                    Text(if (state.isEdit) "Save changes" else "Save review", style = MaterialTheme.typography.titleMedium)
                }
            }
        }
    }
}

/** The media being reviewed, as a card above the form. */
@Composable
private fun MediaSummary(media: Media) {
    AppCard(Modifier.fillMaxWidth()) {
        Row(Modifier.padding(12.dp), verticalAlignment = Alignment.CenterVertically) {
            val square = posterAspect(media.mediaType) == 1f
            Poster(media.posterUrl, media.mediaType, Modifier.size(width = 56.dp, height = if (square) 56.dp else 84.dp))
            Spacer(Modifier.width(12.dp))
            Column(verticalArrangement = Arrangement.spacedBy(2.dp)) {
                Text(
                    media.title,
                    style = MaterialTheme.typography.titleMedium,
                    fontWeight = FontWeight.SemiBold,
                    maxLines = 2,
                    overflow = TextOverflow.Ellipsis,
                )
                Text(
                    listOfNotNull(media.mediaType.label, formatDate(media.releaseDate)).joinToString(" · "),
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                )
                if (media.creator.isNotBlank()) {
                    Text(media.creator, style = MaterialTheme.typography.bodySmall, maxLines = 1, overflow = TextOverflow.Ellipsis)
                }
            }
        }
    }
}

/**
 * The 1-10 score in half steps: the value large in its tier's color with the tier label, and a slider in the same
 * color; each half step ticks.
 */
@Composable
private fun ScoreCard(score: Double, onScoreChange: (Double) -> Unit) {
    val tier = scoreTier(score)
    val color = tier.color()
    val haptics = rememberAppHaptics()
    AppCard(Modifier.fillMaxWidth()) {
        Column(Modifier.padding(horizontal = 16.dp, vertical = 12.dp)) {
            Row(verticalAlignment = Alignment.Bottom) {
                Text(
                    formatScore(score),
                    style = MaterialTheme.typography.displaySmall,
                    color = color,
                )
                Text(
                    " / 10",
                    style = MaterialTheme.typography.titleMedium,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                    modifier = Modifier.padding(bottom = 6.dp),
                )
                Spacer(Modifier.weight(1f))
                Text(
                    tier.label,
                    style = MaterialTheme.typography.titleMedium,
                    fontWeight = FontWeight.SemiBold,
                    color = color,
                    modifier = Modifier.padding(bottom = 6.dp),
                )
            }
            Slider(
                value = score.toFloat(),
                onValueChange = {
                    val snapped = snapScore(it.toDouble())
                    if (snapped != score) haptics.tick()
                    onScoreChange(snapped)
                },
                valueRange = MIN_SCORE.toFloat()..MAX_SCORE.toFloat(),
                // 1-10 in steps of 0.5 is 18 intervals, so 17 stops between the ends
                steps = 17,
                colors = SliderDefaults.colors(
                    thumbColor = color,
                    activeTrackColor = color,
                    // The large value shows the half steps, 17 tick dots would only clutter the track
                    activeTickColor = Color.Transparent,
                    inactiveTickColor = Color.Transparent,
                ),
                modifier = Modifier.semantics { stateDescription = "${formatScore(score)} out of 10, ${tier.label}" },
            )
            Row {
                Text(formatScore(MIN_SCORE), style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                Spacer(Modifier.weight(1f))
                Text(formatScore(MAX_SCORE), style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
            }
        }
    }
}
