package com.reviewapp.android.ui.components

import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.ArrowDropDown
import androidx.compose.material.icons.filled.Check
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.Search
import androidx.compose.material.icons.outlined.Tune
import androidx.compose.material3.Button
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FilledTonalButton
import androidx.compose.material3.FilterChip
import androidx.compose.material3.FilterChipDefaults
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.TextField
import androidx.compose.material3.TextFieldDefaults
import androidx.compose.material3.rememberModalBottomSheetState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import com.reviewapp.android.util.Option

/**
 * Filter chip that opens a menu of [options]. The chip shows the selected option's label, or
 * [label] when [selected] is null (then [allLabel], if given, is offered to clear it).
 */
@Composable
fun DropdownFilterChip(
    label: String,
    options: List<Option>,
    selected: String?,
    onSelect: (String?) -> Unit,
    allLabel: String? = null,
    highlighted: Boolean = selected != null,
) {
    var expanded by remember { mutableStateOf(false) }
    Box {
        FilterChip(
            selected = highlighted,
            onClick = { expanded = true },
            label = { Text(options.firstOrNull { it.value == selected }?.label ?: label) },
            trailingIcon = { Icon(Icons.Filled.ArrowDropDown, null, Modifier.size(FilterChipDefaults.IconSize)) },
        )
        DropdownMenu(
            expanded = expanded,
            onDismissRequest = { expanded = false },
            modifier = Modifier.heightIn(max = 400.dp),
        ) {
            if (allLabel != null) {
                MenuOption(allLabel, selected == null) { expanded = false; onSelect(null) }
            }
            options.forEach { option ->
                MenuOption(option.label, option.value == selected) { expanded = false; onSelect(option.value) }
            }
        }
    }
}

/** One row of a [DropdownFilterChip] menu, with a check mark when it is the current choice. */
@Composable
private fun MenuOption(text: String, isSelected: Boolean, onClick: () -> Unit) {
    DropdownMenuItem(
        text = { Text(text) },
        onClick = onClick,
        trailingIcon = if (isSelected) ({ Icon(Icons.Filled.Check, contentDescription = "Selected") }) else null,
    )
}

/** Horizontally scrollable row of filter chips. */
@Composable
fun FilterChipRow(modifier: Modifier = Modifier, content: @Composable () -> Unit) {
    Row(
        modifier = modifier.horizontalScroll(rememberScrollState()),
        horizontalArrangement = Arrangement.spacedBy(8.dp),
    ) { content() }
}

/**
 * The search box: a filled pill with the search icon in front and a clear button while it has text. It submits
 * on the keyboard's search action; [label] is its placeholder and accessible name.
 */
@Composable
fun SearchField(
    value: String,
    onValueChange: (String) -> Unit,
    onSearch: () -> Unit,
    modifier: Modifier = Modifier,
    label: String = "Search movies, series, music",
) {
    TextField(
        value = value,
        onValueChange = onValueChange,
        placeholder = { Text(label) },
        singleLine = true,
        keyboardOptions = KeyboardOptions(imeAction = ImeAction.Search),
        keyboardActions = KeyboardActions(onSearch = { if (value.isNotBlank()) onSearch() }),
        leadingIcon = { Icon(Icons.Filled.Search, contentDescription = null) },
        trailingIcon = if (value.isNotEmpty()) {
            { IconButton(onClick = { onValueChange("") }) { Icon(Icons.Filled.Close, contentDescription = "Clear search") } }
        } else null,
        shape = MaterialTheme.shapes.small,
        colors = TextFieldDefaults.colors(
            focusedContainerColor = MaterialTheme.colorScheme.surfaceContainerHighest,
            unfocusedContainerColor = MaterialTheme.colorScheme.surfaceContainerHighest,
            focusedIndicatorColor = Color.Transparent,
            unfocusedIndicatorColor = Color.Transparent,
        ),
        modifier = modifier.fillMaxWidth().semantics { contentDescription = label },
    )
}

/**
 * The "Filters" button above a filtered list (the web's phone filter button): a tonal pill saying how many
 * filters are set ("Filters (2)"), and a "Clear" next to it while any is. [summary] (e.g. the sort order) sits at
 * the end of the row.
 */
@Composable
fun FilterBar(activeCount: Int, onOpen: () -> Unit, onClear: () -> Unit, modifier: Modifier = Modifier, summary: String? = null) {
    Row(modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
        FilterButton(activeCount, onOpen)
        if (activeCount > 0) TextButton(onClick = onClear) { Text("Clear") }
        Box(Modifier.weight(1f), contentAlignment = Alignment.CenterEnd) {
            summary?.let { Text(it, style = MaterialTheme.typography.labelLarge, color = MaterialTheme.colorScheme.onSurfaceVariant, maxLines = 1) }
        }
    }
}

/** The tonal "Filters" pill that opens a [FilterSheet], with the number of active filters ("Filters (2)"). */
@Composable
fun FilterButton(activeCount: Int, onOpen: () -> Unit, modifier: Modifier = Modifier, label: String = "Filters") {
    FilledTonalButton(
        onClick = onOpen,
        modifier = modifier.semantics { contentDescription = if (activeCount > 0) "$label, $activeCount active" else label },
    ) {
        Icon(Icons.Outlined.Tune, contentDescription = null, modifier = Modifier.size(18.dp))
        Text(if (activeCount > 0) "$label ($activeCount)" else label, modifier = Modifier.padding(start = 8.dp))
    }
}

/**
 * The bottom sheet of a list's filters (the web's phone filter sheet): the title, the scrolling [content] and a
 * row with Clear and Apply that stays at the bottom. [applyEnabled] false (an invalid value) disables Apply;
 * Apply and Clear don't close the sheet themselves, the caller does.
 */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun FilterSheet(
    onDismiss: () -> Unit,
    onApply: () -> Unit,
    onClear: () -> Unit,
    applyEnabled: Boolean = true,
    title: String = "Filters",
    content: @Composable ColumnScope.() -> Unit,
) {
    ModalBottomSheet(onDismissRequest = onDismiss, sheetState = rememberModalBottomSheetState(skipPartiallyExpanded = true)) {
        Text(
            title,
            style = MaterialTheme.typography.titleLarge,
            modifier = Modifier.padding(horizontal = 24.dp).padding(bottom = 8.dp).semantics { heading() },
        )
        Column(
            Modifier.weight(1f, fill = false).verticalScroll(rememberScrollState()).padding(horizontal = 24.dp, vertical = 8.dp),
            verticalArrangement = Arrangement.spacedBy(20.dp),
            content = content,
        )
        HorizontalDivider()
        Row(
            Modifier.fillMaxWidth().navigationBarsPadding().padding(horizontal = 24.dp, vertical = 12.dp),
            horizontalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            OutlinedButton(onClick = onClear, modifier = Modifier.weight(1f)) { Text("Clear") }
            Button(onClick = onApply, enabled = applyEnabled, modifier = Modifier.weight(1f)) { Text("Apply") }
        }
    }
}

/** A titled group inside a [FilterSheet]. */
@Composable
fun FilterGroup(title: String, content: @Composable ColumnScope.() -> Unit) {
    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
        Text(title, style = MaterialTheme.typography.titleSmall, modifier = Modifier.semantics { heading() })
        content()
    }
}

/**
 * A single choice among [options] as wrapping chips; [allLabel], when given, is an extra first chip for "no
 * value" (null).
 */
@OptIn(ExperimentalLayoutApi::class)
@Composable
fun ChoiceChips(options: List<Option>, selected: String?, onSelect: (String?) -> Unit, allLabel: String? = null) {
    FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
        if (allLabel != null) ChoiceChip(allLabel, selected == null) { onSelect(null) }
        options.forEach { option -> ChoiceChip(option.label, option.value == selected) { onSelect(option.value) } }
    }
}

/** Any number of [options] as wrapping chips that each toggle; [selected] holds the chosen ones. */
@OptIn(ExperimentalLayoutApi::class)
@Composable
fun <T> MultiChoiceChips(options: List<T>, selected: Set<T>, label: (T) -> String, onToggle: (T) -> Unit) {
    FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
        options.forEach { option -> ChoiceChip(label(option), option in selected) { onToggle(option) } }
    }
}

@Composable
private fun ChoiceChip(label: String, isSelected: Boolean, onClick: () -> Unit) {
    FilterChip(
        selected = isSelected,
        onClick = onClick,
        label = { Text(label) },
        leadingIcon = if (isSelected) ({ Icon(Icons.Filled.Check, null, Modifier.size(FilterChipDefaults.IconSize)) }) else null,
    )
}

/**
 * A whole-number field (year, runtime) holding its text, so a half-typed value stays as typed; input is limited
 * to four digits. [error] shows under it.
 */
@Composable
fun NumberField(value: String, onValueChange: (String) -> Unit, label: String, modifier: Modifier = Modifier, error: String? = null) {
    OutlinedTextField(
        value = value,
        onValueChange = { input -> if (input.length <= 4 && input.all(Char::isDigit)) onValueChange(input) },
        label = { Text(label) },
        singleLine = true,
        isError = error != null,
        supportingText = error?.let { { Text(it) } },
        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number, imeAction = ImeAction.Done),
        modifier = modifier,
    )
}
