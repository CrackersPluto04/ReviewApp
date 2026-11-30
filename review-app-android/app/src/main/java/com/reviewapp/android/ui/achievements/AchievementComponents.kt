package com.reviewapp.android.ui.achievements

import androidx.annotation.DrawableRes
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material.icons.filled.EmojiEvents
import androidx.compose.material.icons.filled.MilitaryTech
import androidx.compose.material.icons.outlined.MilitaryTech
import androidx.compose.material3.Icon
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.ColorFilter
import androidx.compose.ui.graphics.ColorMatrix
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import com.reviewapp.android.R
import com.reviewapp.android.domain.model.Achievement
import com.reviewapp.android.domain.model.AchievementCategory
import com.reviewapp.android.ui.components.AppCard
import com.reviewapp.android.ui.components.ChoiceChips
import com.reviewapp.android.ui.components.FilterButton
import com.reviewapp.android.ui.components.FilterGroup
import com.reviewapp.android.ui.components.FilterSheet
import com.reviewapp.android.ui.components.MultiChoiceChips
import com.reviewapp.android.ui.theme.AppTheme
import com.reviewapp.android.ui.theme.color
import com.reviewapp.android.util.AchievementFilter
import com.reviewapp.android.util.AchievementSort
import com.reviewapp.android.util.AchievementStatus
import com.reviewapp.android.util.Option
import com.reviewapp.android.util.earnedTiers
import com.reviewapp.android.util.totalTiers

/** The vector versions of `review-app/public/achievements/<iconKey>.svg`; null for an unknown key. */
@DrawableRes
fun achievementIcon(iconKey: String): Int? = when (iconKey) {
    "movie-master" -> R.drawable.achievement_movie_master
    "binge-watcher" -> R.drawable.achievement_binge_watcher
    "music-lover" -> R.drawable.achievement_music_lover
    "critic" -> R.drawable.achievement_critic
    "conversation-starter" -> R.drawable.achievement_conversation_starter
    "professional-hater" -> R.drawable.achievement_professional_hater
    "curator" -> R.drawable.achievement_curator
    else -> null
}

private val sortOptions = AchievementSort.entries.map { Option(it.name, it.label) }

/** Locked icons are drawn without colour so they read as "not yet" in either theme. */
private val greyscale = ColorFilter.colorMatrix(ColorMatrix().apply { setToSaturation(0f) })

/**
 * The Achievements tab's bar: "n of m tiers earned" over a progress bar of all tiers, Clear (while a filter is
 * set) and the "Filters (n)" button that opens [AchievementFilterSheet].
 */
@Composable
fun AchievementsBar(
    items: List<Achievement>,
    filter: AchievementFilter,
    onOpenFilters: () -> Unit,
    onClear: () -> Unit,
    modifier: Modifier = Modifier,
) {
    Row(
        modifier.fillMaxWidth().padding(horizontal = 16.dp),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(4.dp),
    ) {
        Column(Modifier.weight(1f).padding(end = 8.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
            if (items.isNotEmpty()) {
                val earned = earnedTiers(items)
                val total = totalTiers(items)
                Text(
                    "$earned of $total tiers earned",
                    style = MaterialTheme.typography.titleSmall,
                    maxLines = 2,
                    overflow = TextOverflow.Ellipsis,
                    modifier = Modifier.semantics { heading() },
                )
                ProgressBar(if (total > 0) earned.toFloat() / total else 0f, MaterialTheme.colorScheme.primary, height = 6.dp)
            }
        }
        if (filter.activeCount > 0) TextButton(onClick = onClear) { Text("Clear") }
        FilterButton(filter.activeCount, onOpenFilters)
    }
}

/**
 * The achievement filters in a bottom sheet (the web's `AchievementFilterBar`): any number of statuses and
 * categories (OR within a group, AND across) and the sort, applied on Apply.
 */
@Composable
fun AchievementFilterSheet(filter: AchievementFilter, onApply: (AchievementFilter) -> Unit, onDismiss: () -> Unit) {
    var statuses by rememberSaveable { mutableStateOf(filter.statuses.toList()) }
    var categories by rememberSaveable { mutableStateOf(filter.categories.toList()) }
    var sort by rememberSaveable { mutableStateOf(filter.sort) }

    FilterSheet(
        title = "Sort & filter",
        onDismiss = onDismiss,
        onApply = { onApply(AchievementFilter(statuses.toSet(), categories.toSet(), sort)) },
        onClear = { onApply(AchievementFilter()) },
    ) {
        FilterGroup("Status") {
            MultiChoiceChips(AchievementStatus.entries, statuses.toSet(), { it.label }) { statuses = statuses.toggled(it) }
        }
        FilterGroup("Category") {
            MultiChoiceChips(AchievementCategory.entries, categories.toSet(), { it.name }) { categories = categories.toggled(it) }
        }
        FilterGroup("Sort by") {
            ChoiceChips(sortOptions, sort.name, { name ->
                sort = AchievementSort.entries.firstOrNull { it.name == name } ?: AchievementSort.Default
            })
        }
    }
}

private fun <T> List<T>.toggled(value: T): List<T> = if (value in this) this - value else this + value

/**
 * One achievement: the icon and the tier medals on the left; the title, the next tier's goal and a rounded
 * progress bar in that tier's medal colour on the right ("Completed" once every tier is earned). Greyed out until
 * the first tier is earned.
 */
@Composable
fun AchievementRow(achievement: Achievement, modifier: Modifier = Modifier) {
    val locked = achievement.unlockedCount == 0
    AppCard(modifier.fillMaxWidth()) {
        Row(Modifier.padding(16.dp), verticalAlignment = Alignment.CenterVertically) {
            Column(horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(8.dp)) {
                AchievementIcon(achievement.iconKey, locked, Modifier.size(60.dp))
                TierMedals(achievement)
            }
            Spacer(Modifier.width(16.dp))
            Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                Text(
                    achievement.title,
                    style = MaterialTheme.typography.titleMedium,
                    fontWeight = FontWeight.SemiBold,
                    maxLines = 2,
                    overflow = TextOverflow.Ellipsis,
                )
                // The goal of the next tier, or of the last one once everything is earned
                val shownTier = achievement.nextTier ?: achievement.tiers.lastOrNull()
                if (shownTier != null) {
                    Text(
                        shownTier.description,
                        style = MaterialTheme.typography.bodyMedium,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                    )
                }
                val next = achievement.nextTier
                if (next == null) {
                    CompletedChip()
                } else {
                    val shown = achievement.currentProgress.coerceAtMost(next.targetValue)
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Text(
                            "Next: ${next.tier.name}",
                            style = MaterialTheme.typography.labelLarge,
                            modifier = Modifier.weight(1f),
                        )
                        Text(
                            "$shown / ${next.targetValue}",
                            style = MaterialTheme.typography.labelLarge,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                        )
                    }
                    ProgressBar(if (next.targetValue > 0) shown.toFloat() / next.targetValue else 0f, next.tier.color)
                }
            }
        }
    }
}

/** A rounded bar on the sunken track, without Material's gap and end dot. */
@Composable
private fun ProgressBar(progress: Float, color: Color, height: Dp = 8.dp) {
    LinearProgressIndicator(
        progress = { progress },
        color = color,
        trackColor = MaterialTheme.colorScheme.surfaceContainerHighest,
        strokeCap = StrokeCap.Round,
        gapSize = 0.dp,
        drawStopIndicator = {},
        modifier = Modifier.fillMaxWidth().height(height),
    )
}

/** The success pill of an achievement whose every tier is earned. */
@Composable
private fun CompletedChip() {
    Surface(
        color = AppTheme.extendedColors.successContainer,
        contentColor = AppTheme.extendedColors.onSuccessContainer,
        shape = MaterialTheme.shapes.small,
    ) {
        Row(Modifier.padding(horizontal = 10.dp, vertical = 4.dp), verticalAlignment = Alignment.CenterVertically) {
            Icon(Icons.Filled.CheckCircle, contentDescription = null, tint = AppTheme.extendedColors.success, modifier = Modifier.size(16.dp))
            Spacer(Modifier.width(6.dp))
            Text("Completed", style = MaterialTheme.typography.labelLarge)
        }
    }
}

/** The card's icon, greyscale and faded while locked; a trophy when the key has no drawable. */
@Composable
fun AchievementIcon(iconKey: String, locked: Boolean, modifier: Modifier = Modifier) {
    val alpha = if (locked) 0.55f else 1f
    val drawable = achievementIcon(iconKey)
    if (drawable != null) {
        Image(
            painterResource(drawable),
            contentDescription = null,
            colorFilter = if (locked) greyscale else null,
            alpha = alpha,
            modifier = modifier,
        )
    } else {
        Box(
            modifier.clip(CircleShape).background(MaterialTheme.colorScheme.secondaryContainer).alpha(alpha),
            contentAlignment = Alignment.Center,
        ) {
            Icon(
                Icons.Filled.EmojiEvents,
                contentDescription = null,
                tint = MaterialTheme.colorScheme.onSecondaryContainer,
                modifier = Modifier.fillMaxWidth().padding(12.dp),
            )
        }
    }
}

/** One medal per tier, coloured when earned. */
@Composable
private fun TierMedals(achievement: Achievement) {
    Row {
        achievement.tiers.forEach { tier ->
            Icon(
                // Outlined while not earned, so a locked medal never looks like a grey (Silver) one
                if (tier.isUnlocked) Icons.Filled.MilitaryTech else Icons.Outlined.MilitaryTech,
                contentDescription = "${tier.tier.name} ${if (tier.isUnlocked) "earned" else "not earned"}",
                tint = if (tier.isUnlocked) tier.tier.color else MaterialTheme.colorScheme.onSurfaceVariant.copy(alpha = 0.6f),
                modifier = Modifier.size(22.dp),
            )
        }
    }
}
