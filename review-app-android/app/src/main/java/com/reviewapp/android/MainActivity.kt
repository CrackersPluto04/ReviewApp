package com.reviewapp.android

import android.graphics.Color
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.SystemBarStyle
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.getValue
import androidx.core.splashscreen.SplashScreen.Companion.installSplashScreen
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.lifecycleScope
import com.reviewapp.android.data.local.ThemeMode
import com.reviewapp.android.ui.navigation.ReviewAppRoot
import com.reviewapp.android.ui.theme.ReviewAppTheme
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.launch

/**
 * The app's only activity (`singleTask`, so a deep link of a new intent arrives in the running instance).
 * It shows the splash screen (`Theme.ReviewApp.Starting`), resolves the theme mode from
 * [com.reviewapp.android.data.local.SettingsStore], keeps the system bars in step with it and hosts
 * [ReviewAppRoot], which owns navigation and every other screen.
 */
class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        val splash = installSplashScreen()
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        val settingsStore = (application as ReviewApplication).container.settingsStore

        // The splash stays until the stored mode is read (one DataStore read), so the first frame is already in
        // the user's mode instead of flashing the system's. Deliberately not tied to the session check, which can
        // take long without a connection.
        var storedMode: ThemeMode? = null
        splash.setKeepOnScreenCondition { storedMode == null }
        lifecycleScope.launch { storedMode = settingsStore.themeMode.first() }

        setContent {
            val themeMode by settingsStore.themeMode.collectAsStateWithLifecycle(initialValue = storedMode ?: ThemeMode.System)
            val darkTheme = when (themeMode) {
                ThemeMode.System -> isSystemInDarkTheme()
                ThemeMode.Light -> false
                ThemeMode.Dark -> true
            }

            // enableEdgeToEdge() follows the system theme, the app's own theme setting can differ
            DisposableEffect(darkTheme) {
                enableEdgeToEdge(
                    statusBarStyle = SystemBarStyle.auto(Color.TRANSPARENT, Color.TRANSPARENT) { darkTheme },
                    navigationBarStyle = SystemBarStyle.auto(LIGHT_SCRIM, DARK_SCRIM) { darkTheme },
                )
                onDispose {}
            }

            ReviewAppTheme(darkTheme = darkTheme) {
                ReviewAppRoot()
            }
        }
    }

    private companion object {
        // The defaults enableEdgeToEdge() uses for the navigation bar scrim
        val LIGHT_SCRIM = Color.argb(0xe6, 0xFF, 0xFF, 0xFF)
        val DARK_SCRIM = Color.argb(0x80, 0x1b, 0x1b, 0x1b)
    }
}
