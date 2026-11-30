package com.reviewapp.android.ui.components

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.selection.toggleable
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.RangeSlider
import androidx.compose.material3.SliderDefaults
import androidx.compose.material3.Surface
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.reviewapp.android.data.repository.ReviewFilter
import com.reviewapp.android.ui.theme.rememberAppHaptics
import com.reviewapp.android.util.DiscoverOptions
import com.reviewapp.android.util.MAX_SCORE
import com.reviewapp.android.util.MIN_SCORE
import com.reviewapp.android.util.formatScore
import com.reviewapp.android.util.snapScore

// Review list filters shared by the media details and profile review lists: a "Filters (n)" button opens
// ReviewFilterSheet, whose choices apply on Apply.

/** [ReviewsBar] on the page tone, meant as a sticky header. */
@Composable
fun ReviewsHeader(totalCount: Int, filter: ReviewFilter, onOpenFilters: () -> Unit, onClear: () -> Unit) {
    Surface(color = MaterialTheme.colorScheme.background, modifier = Modifier.fillMaxWidth()) {
        ReviewsBar(totalCount, filter, onOpenFilters, onClear, Modifier.padding(vertical = 8.dp))
    }
}

/** "Reviews (N)" with Clear (while a filter is set) and the "Filters (n)" button at the end. */
@Composable
fun ReviewsBar(totalCount: Int, filter: ReviewFilter, onOpenFilters: () -> Unit, onClear: () -> Unit, modifier: Modifier = Modifier) {
    Row(
        modifier.fillMaxWidth().padding(horizontal = 16.dp),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(4.dp),
    ) {
        Text(
            "Reviews ($totalCount)",
            style = MaterialTheme.typography.titleLarge,
            modifier = Modifier.weight(1f).semantics { heading() },
            maxLines = 2,
        )
        if (filter.activeCount > 0) TextButton(onClick = onClear) { Text("Clear") }
        FilterButton(filter.activeCount, onOpenFilters)
    }
}

/**
 * The review list's sort and filters in a [FilterSheet] (the web's "Sort & filter"): the sort order, the score
 * range (1-10 in half steps) and written reviews only. [onApply] gets the new filter, Clear applies the default.
 */
@Composable
fun ReviewFilterSheet(filter: ReviewFilter, onApply: (ReviewFilter) -> Unit, onDismiss: () -> Unit) {
    var sortBy by rememberSaveable { mutableStateOf(filter.sortBy) }
    var min by rememberSaveable { mutableFloatStateOf(filter.minScore.toFloat()) }
    var max by rememberSaveable { mutableFloatStateOf(filter.maxScore.toFloat()) }
    var writtenOnly by rememberSaveable { mutableStateOf(filter.writtenOnly) }
    val haptics = rememberAppHaptics()

    FilterSheet(
        title = "Sort & filter",
        onDismiss = onDismiss,
        onApply = {
            onApply(ReviewFilter(sortBy, snapScore(min.toDouble()), snapScore(max.toDouble()), writtenOnly))
        },
        onClear = { onApply(ReviewFilter()) },
    ) {
        FilterGroup("Sort by") {
            ChoiceChips(DiscoverOptions.reviewSortOptions, sortBy, { sortBy = it ?: DiscoverOptions.DEFAULT_REVIEW_SORT })
        }
        Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Text("Score", style = MaterialTheme.typography.titleSmall, modifier = Modifier.weight(1f).semantics { heading() })
                Text(
                    "${formatScore(snapScore(min.toDouble()))} - ${formatScore(snapScore(max.toDouble()))}",
                    style = MaterialTheme.typography.titleMedium,
                    fontWeight = FontWeight.SemiBold,
                    color = MaterialTheme.colorScheme.primary,
                )
            }
            RangeSlider(
                value = min..max,
                onValueChange = { range ->
                    if (snapScore(range.start.toDouble()) != snapScore(min.toDouble()) ||
                        snapScore(range.endInclusive.toDouble()) != snapScore(max.toDouble())
                    ) haptics.tick()
                    min = range.start
                    max = range.endInclusive
                },
                valueRange = MIN_SCORE.toFloat()..MAX_SCORE.toFloat(),
                // 1-10 in steps of 0.5 is 18 intervals, so 17 stops between the ends
                steps = 17,
                // The range above shows the half steps, 17 tick dots would only clutter the track
                colors = SliderDefaults.colors(activeTickColor = Color.Transparent, inactiveTickColor = Color.Transparent),
            )
        }
        Row(
            Modifier
                .fillMaxWidth()
                .heightIn(min = 48.dp)
                .toggleable(value = writtenOnly, role = Role.Switch, onValueChange = {
                    writtenOnly = it
                    haptics.toggle(it)
                }),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Column(Modifier.weight(1f)) {
                Text("Written reviews only", style = MaterialTheme.typography.titleSmall)
                Text(
                    "Leave out reviews with only a score.",
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                )
            }
            // The row is the toggle, so the switch itself takes no clicks of its own
            Switch(checked = writtenOnly, onCheckedChange = null)
        }
    }
}
