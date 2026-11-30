package com.reviewapp.android.ui.components

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.selection.selectable
import androidx.compose.foundation.selection.selectableGroup
import androidx.compose.material3.RadioButton
import androidx.compose.ui.Alignment
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.semantics.Role
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.ArrowDropDown
import androidx.compose.material.icons.filled.Visibility
import androidx.compose.material.icons.filled.VisibilityOff
import androidx.compose.material.icons.outlined.Group
import androidx.compose.material.icons.outlined.Lock
import androidx.compose.material.icons.outlined.Public
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardCapitalization
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.text.input.VisualTransformation
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import com.reviewapp.android.domain.model.Visibility
import com.reviewapp.android.ui.theme.AppTheme

/** Text field with a live "n / max" counter that turns red over the limit (like the web forms). */
@Composable
fun LimitedTextField(
    value: String,
    onValueChange: (String) -> Unit,
    label: String,
    maxLength: Int,
    modifier: Modifier = Modifier,
    minLines: Int = 1,
    singleLine: Boolean = false,
    placeholder: String? = null,
) {
    val tooLong = value.length > maxLength
    OutlinedTextField(
        value = value,
        onValueChange = onValueChange,
        label = { Text(label) },
        placeholder = placeholder?.let { { Text(it) } },
        minLines = minLines,
        singleLine = singleLine,
        isError = tooLong,
        supportingText = {
            Text(
                "${value.length} / $maxLength",
                modifier = Modifier.fillMaxWidth(),
                textAlign = TextAlign.End,
            )
        },
        keyboardOptions = KeyboardOptions(capitalization = KeyboardCapitalization.Sentences),
        modifier = modifier.fillMaxWidth(),
    )
}

/** Read-only field that opens a menu of the three review [Visibility] levels. */
@Composable
fun VisibilityField(selected: Visibility, onSelect: (Visibility) -> Unit, modifier: Modifier = Modifier) {
    var expanded by remember { mutableStateOf(false) }
    Box(modifier) {
        OutlinedTextField(
            value = selected.label,
            onValueChange = {},
            readOnly = true,
            label = { Text("Visibility") },
            leadingIcon = { Icon(selected.icon, null) },
            trailingIcon = { Icon(Icons.Filled.ArrowDropDown, null) },
            modifier = Modifier.fillMaxWidth(),
        )
        // A read-only text field still takes the touch, so a transparent layer opens the menu
        Box(Modifier.matchParentSize().clickable { expanded = true })
        DropdownMenu(expanded = expanded, onDismissRequest = { expanded = false }) {
            Visibility.entries.forEach { visibility ->
                DropdownMenuItem(
                    text = { Text(visibility.label) },
                    leadingIcon = { Icon(visibility.icon, null) },
                    onClick = {
                        expanded = false
                        onSelect(visibility)
                    },
                )
            }
        }
    }
}

/**
 * The visibility levels as a vertical single choice (the web's phone layout of the review form): each row has
 * a radio button, the level's icon and label and [hint] (what the level means for the reader).
 */
@Composable
fun VisibilityChoice(
    selected: Visibility,
    onSelect: (Visibility) -> Unit,
    hint: (Visibility) -> String,
    modifier: Modifier = Modifier,
) {
    Column(modifier.selectableGroup()) {
        Visibility.entries.forEach { visibility ->
            val isSelected = visibility == selected
            Row(
                Modifier
                    .fillMaxWidth()
                    .clip(MaterialTheme.shapes.medium)
                    .background(if (isSelected) MaterialTheme.colorScheme.primaryContainer else Color.Transparent)
                    .selectable(selected = isSelected, role = Role.RadioButton, onClick = { onSelect(visibility) })
                    .padding(horizontal = 8.dp, vertical = 8.dp),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                // The row handles the click, so the radio button only shows the state
                RadioButton(selected = isSelected, onClick = null)
                Spacer(Modifier.width(12.dp))
                Icon(visibility.icon, contentDescription = null, modifier = Modifier.size(20.dp))
                Spacer(Modifier.width(12.dp))
                Column(Modifier.weight(1f)) {
                    Text(visibility.label, style = MaterialTheme.typography.titleSmall, color = if (isSelected) MaterialTheme.colorScheme.onPrimaryContainer else Color.Unspecified)
                    Text(
                        hint(visibility),
                        style = MaterialTheme.typography.bodySmall,
                        color = if (isSelected) MaterialTheme.colorScheme.onPrimaryContainer else MaterialTheme.colorScheme.onSurfaceVariant,
                    )
                }
            }
        }
    }
}

/** What each visibility level means for a review (the web review form's hints). */
fun reviewVisibilityHint(visibility: Visibility): String = when (visibility) {
    Visibility.Public -> "Anyone can read it, and it counts toward the title's score."
    Visibility.FollowersOnly -> "Only the people who follow you can read it."
    Visibility.Private -> "Only you can read it. Private reviews can't be replied to."
}

/** Same icons as the web app's visibility chips. */
val Visibility.icon: ImageVector
    get() = when (this) {
        Visibility.Public -> Icons.Outlined.Public
        Visibility.FollowersOnly -> Icons.Outlined.Group
        Visibility.Private -> Icons.Outlined.Lock
    }

/** Password field with a show/hide toggle; [helper] shows under it while there is no [error]. */
@Composable
fun PasswordField(
    value: String,
    onValueChange: (String) -> Unit,
    label: String,
    error: String? = null,
    helper: String? = null,
    imeAction: ImeAction = ImeAction.Next,
    keyboardActions: KeyboardActions = KeyboardActions.Default,
    modifier: Modifier = Modifier,
) {
    var visible by rememberSaveable { mutableStateOf(false) }
    OutlinedTextField(
        value = value,
        onValueChange = onValueChange,
        label = { Text(label) },
        isError = error != null,
        supportingText = (error ?: helper)?.let { { Text(it) } },
        singleLine = true,
        visualTransformation = if (visible) VisualTransformation.None else PasswordVisualTransformation(),
        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Password, imeAction = imeAction),
        keyboardActions = keyboardActions,
        trailingIcon = {
            IconButton(onClick = { visible = !visible }) {
                Icon(
                    if (visible) Icons.Filled.VisibilityOff else Icons.Filled.Visibility,
                    contentDescription = if (visible) "Hide password" else "Show password",
                )
            }
        },
        modifier = modifier.fillMaxWidth(),
    )
}

/** A green (success) or red (error) message box, the web's filled Alert. */
@Composable
fun MessageBanner(text: String, isError: Boolean, modifier: Modifier = Modifier) {
    Surface(
        color = if (isError) AppTheme.extendedColors.errorContainer else AppTheme.extendedColors.successContainer,
        contentColor = if (isError) MaterialTheme.colorScheme.error else AppTheme.extendedColors.success,
        shape = MaterialTheme.shapes.medium,
        modifier = modifier.fillMaxWidth(),
    ) {
        Text(text, modifier = Modifier.padding(12.dp), style = MaterialTheme.typography.bodyMedium)
    }
}
