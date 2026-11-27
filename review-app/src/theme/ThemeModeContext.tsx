import { CssBaseline, ThemeProvider } from '@mui/material';
import { ComponentChildren, createContext } from 'preact';
import { useContext, useEffect, useMemo, useState } from 'preact/hooks';
import { createAppTheme } from './theme';

/** The mode the app is drawn in. */
export type ThemeMode = 'light' | 'dark';

/** What the user chose: a fixed mode, or following the operating system's setting. */
export type ThemePreference = 'system' | ThemeMode;

/** The `localStorage` key of the preference. Earlier versions stored `light` / `dark` there, which stay valid. */
export const THEME_STORAGE_KEY = 'theme';

const DARK_QUERY = '(prefers-color-scheme: dark)';

/** The theme state the header's theme menu works with. */
export type ThemeControls = {
    /** The mode in use: the preference, or the system's mode when the preference is `system`. */
    mode: ThemeMode;
    preference: ThemePreference;
    /** Applies and remembers a preference. */
    setPreference: (preference: ThemePreference) => void;
};

/** Reads the stored preference; anything else (nothing stored, an unknown value, blocked storage) is `system`. */
function readPreference(): ThemePreference {
    try {
        const stored = localStorage.getItem(THEME_STORAGE_KEY);
        return stored === 'light' || stored === 'dark' || stored === 'system' ? stored : 'system';
    } catch {
        return 'system';
    }
}

/** Whether the operating system asks for dark mode; `false` where `matchMedia` doesn't exist (jsdom). */
function systemPrefersDark(): boolean {
    return typeof matchMedia === 'function' && matchMedia(DARK_QUERY).matches;
}

/**
 * The theme preference, remembered in `localStorage`, and the mode it resolves to. `system` (the default for
 * new visitors) follows the operating system and switches along when it changes while the app is open.
 * @returns The current mode, the preference and its setter.
 */
export function useThemeMode(): ThemeControls {
    const [preference, setPreferenceState] = useState<ThemePreference>(readPreference);
    const [systemDark, setSystemDark] = useState(systemPrefersDark);

    useEffect(() => {
        if (preference !== 'system' || typeof matchMedia !== 'function') return;
        const query = matchMedia(DARK_QUERY);
        const onChange = () => setSystemDark(query.matches);
        onChange();
        query.addEventListener?.('change', onChange);
        return () => query.removeEventListener?.('change', onChange);
    }, [preference]);

    const setPreference = (next: ThemePreference) => {
        setPreferenceState(next);
        // A blocked storage only means the choice isn't remembered
        try { localStorage.setItem(THEME_STORAGE_KEY, next); } catch { /* ignored */ }
    };

    const mode: ThemeMode = preference === 'system' ? (systemDark ? 'dark' : 'light') : preference;
    return { mode, preference, setPreference };
}

const ThemeModeContext = createContext<ThemeControls | null>(null);

/**
 * Provides the app's MUI theme (`createAppTheme`) for the current mode, the global baseline styles and the
 * theme controls for the header.
 * @param children The app.
 */
export function ThemeModeProvider({ children }: { children: ComponentChildren }) {
    const controls = useThemeMode();
    const theme = useMemo(() => createAppTheme(controls.mode), [controls.mode]);

    return <ThemeModeContext.Provider value={controls}>
        <ThemeProvider theme={theme}>
            <CssBaseline />
            {children}
        </ThemeProvider>
    </ThemeModeContext.Provider>
}

/**
 * The theme controls of the surrounding {@link ThemeModeProvider}.
 * @returns The current mode, the preference and its setter.
 */
export function useThemeControls(): ThemeControls {
    const controls = useContext(ThemeModeContext);
    if (!controls) throw new Error('useThemeControls must be used inside ThemeModeProvider');
    return controls;
}
