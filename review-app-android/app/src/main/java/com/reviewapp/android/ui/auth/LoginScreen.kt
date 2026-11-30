package com.reviewapp.android.ui.auth

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.Login
import androidx.compose.material.icons.outlined.HowToReg
import androidx.compose.material3.Button
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.LocalFocusManager
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewmodel.compose.viewModel
import com.reviewapp.android.ui.components.AppCard
import com.reviewapp.android.ui.components.AppMark
import com.reviewapp.android.ui.components.DetailTopBar
import com.reviewapp.android.ui.components.MessageBanner
import com.reviewapp.android.ui.components.PasswordField
import com.reviewapp.android.util.Validation

/**
 * Login, registration and the 2FA code step in one screen, pushed on top of the screen that needed a login. Like
 * the web's `AuthCard`: a centred card with the mark, a title in the display font, a line under it and the form.
 * [onLoggedIn] is called once the login succeeded; [onBack] leaves without logging in.
 */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun LoginScreen(
    onLoggedIn: () -> Unit,
    onBack: () -> Unit,
    viewModel: LoginViewModel = viewModel(factory = LoginViewModel.Factory),
) {
    val state by viewModel.state.collectAsStateWithLifecycle()

    LaunchedEffect(viewModel) {
        viewModel.loggedIn.collect { onLoggedIn() }
    }

    Scaffold(
        topBar = { DetailTopBar("", onBack) },
    ) { padding ->
        Box(
            modifier = Modifier
                .fillMaxSize()
                .padding(padding)
                .imePadding()
                .verticalScroll(rememberScrollState())
                .padding(horizontal = 16.dp, vertical = 8.dp),
            contentAlignment = Alignment.TopCenter,
        ) {
            AppCard(Modifier.widthIn(max = 440.dp).fillMaxWidth(), shape = MaterialTheme.shapes.large) {
                Column(
                    Modifier.padding(24.dp),
                    verticalArrangement = Arrangement.spacedBy(16.dp),
                ) {
                    AuthHeader(state.mode)
                    state.info?.let { MessageBanner(it, isError = false) }
                    state.error?.let { MessageBanner(it, isError = true) }
                    if (state.mode == AuthMode.TwoFactor) {
                        TwoFactorForm(state, viewModel)
                    } else {
                        CredentialsForm(state, viewModel)
                    }
                }
            }
        }
    }
}

/** The mark, the step's title and the line under it (the web's texts). */
@Composable
private fun AuthHeader(mode: AuthMode) {
    val (title, subtitle) = when (mode) {
        AuthMode.Login -> "Log in to your account" to "Welcome back! Your reviews are waiting."
        AuthMode.Register -> "Create an account" to "Join the community and start reviewing."
        AuthMode.TwoFactor -> "Two-factor authentication" to
            "Enter the 6-digit code we sent to your email address. It expires in 10 minutes; check your spam folder if you can't find it."
    }
    Column(Modifier.fillMaxWidth(), horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(6.dp)) {
        AppMark(Modifier.size(44.dp))
        Text(
            title,
            style = MaterialTheme.typography.headlineMedium,
            textAlign = TextAlign.Center,
            modifier = Modifier.padding(top = 6.dp).semantics { heading() },
        )
        Text(subtitle, style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant, textAlign = TextAlign.Center)
    }
}

@Composable
private fun CredentialsForm(state: LoginUiState, viewModel: LoginViewModel) {
    val isRegister = state.mode == AuthMode.Register
    val focusManager = LocalFocusManager.current
    val nextAction = KeyboardActions(onNext = { focusManager.moveFocus(androidx.compose.ui.focus.FocusDirection.Down) })

    Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
        if (isRegister) {
            FormField(
                value = state.username,
                onValueChange = viewModel::onUsernameChange,
                label = "Username",
                error = state.fieldErrors[AuthField.Username],
                keyboardOptions = KeyboardOptions(imeAction = ImeAction.Next),
                keyboardActions = nextAction,
            )
        }
        FormField(
            value = state.email,
            onValueChange = viewModel::onEmailChange,
            label = "Email",
            error = state.fieldErrors[AuthField.Email],
            keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Email, imeAction = ImeAction.Next),
            keyboardActions = nextAction,
        )
        PasswordField(
            value = state.password,
            onValueChange = viewModel::onPasswordChange,
            label = "Password",
            error = state.fieldErrors[AuthField.Password],
            imeAction = if (isRegister) ImeAction.Next else ImeAction.Done,
            keyboardActions = if (isRegister) nextAction else KeyboardActions(onDone = { viewModel.submit() }),
        )
        if (isRegister) {
            PasswordField(
                value = state.confirmPassword,
                onValueChange = viewModel::onConfirmPasswordChange,
                label = "Confirm password",
                error = state.fieldErrors[AuthField.ConfirmPassword],
                imeAction = ImeAction.Done,
                keyboardActions = KeyboardActions(onDone = { viewModel.submit() }),
            )
        }
    }

    SubmitButton(
        text = if (isRegister) "Register" else "Log in",
        icon = if (isRegister) Icons.Outlined.HowToReg else Icons.AutoMirrored.Filled.Login,
        isSubmitting = state.isSubmitting,
        enabled = true,
        onClick = viewModel::submit,
    )

    Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.Center, verticalAlignment = Alignment.CenterVertically) {
        Text(
            if (isRegister) "Already have an account?" else "Don't have an account?",
            style = MaterialTheme.typography.bodyMedium,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
        )
        TextButton(onClick = { viewModel.switchMode(if (isRegister) AuthMode.Login else AuthMode.Register) }) {
            Text(if (isRegister) "Log in here" else "Register here")
        }
    }
}

@Composable
private fun TwoFactorForm(state: LoginUiState, viewModel: LoginViewModel) {
    // A spaced, centred code like the web's field, so the six digits are easy to check
    FormField(
        value = state.code,
        onValueChange = viewModel::onCodeChange,
        label = "Code",
        error = state.fieldErrors[AuthField.Code],
        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.NumberPassword, imeAction = ImeAction.Done),
        keyboardActions = KeyboardActions(onDone = { viewModel.submit() }),
        textStyle = MaterialTheme.typography.headlineSmall.copy(
            fontFamily = MaterialTheme.typography.bodyLarge.fontFamily,
            letterSpacing = 8.sp,
            textAlign = TextAlign.Center,
        ),
    )
    SubmitButton(
        text = "Verify and log in",
        icon = Icons.AutoMirrored.Filled.Login,
        isSubmitting = state.isSubmitting,
        enabled = state.code.length == Validation.TWO_FACTOR_CODE_LENGTH,
        onClick = viewModel::submit,
    )
    Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.Center) {
        TextButton(onClick = viewModel::resendCode, enabled = state.resendSecondsLeft == 0 && !state.isSubmitting) {
            Text(if (state.resendSecondsLeft > 0) "Resend code (${state.resendSecondsLeft}s)" else "Resend code")
        }
        TextButton(onClick = viewModel::backToLogin) { Text("Back to login") }
    }
}

@Composable
private fun FormField(
    value: String,
    onValueChange: (String) -> Unit,
    label: String,
    error: String?,
    keyboardOptions: KeyboardOptions,
    keyboardActions: KeyboardActions,
    textStyle: TextStyle = MaterialTheme.typography.bodyLarge,
) {
    OutlinedTextField(
        value = value,
        onValueChange = onValueChange,
        label = { Text(label) },
        isError = error != null,
        supportingText = error?.let { { Text(it) } },
        singleLine = true,
        textStyle = textStyle,
        keyboardOptions = keyboardOptions,
        keyboardActions = keyboardActions,
        modifier = Modifier.fillMaxWidth(),
    )
}

/** The full-width primary submit button (the web's large contained button with its icon), a spinner while busy. */
@Composable
private fun SubmitButton(text: String, icon: ImageVector, isSubmitting: Boolean, enabled: Boolean, onClick: () -> Unit) {
    Button(
        onClick = onClick,
        enabled = enabled && !isSubmitting,
        modifier = Modifier.fillMaxWidth().height(52.dp),
    ) {
        if (isSubmitting) {
            CircularProgressIndicator(Modifier.size(22.dp), strokeWidth = 2.dp, color = MaterialTheme.colorScheme.onPrimary)
        } else {
            Icon(icon, contentDescription = null, modifier = Modifier.size(20.dp))
            Box(Modifier.width(8.dp))
            Text(text, style = MaterialTheme.typography.titleMedium)
        }
    }
}
