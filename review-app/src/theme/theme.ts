import { alpha, createTheme, Shadows, Theme } from '@mui/material/styles';
import { DARK, FONT_BODY, FONT_DISPLAY, LIGHT, ModePalette, RADIUS, SurfaceTones } from './palette';

declare module '@mui/material/styles' {
    interface Palette {
        /** The surface tones of the current mode (`palette.ts`), beyond MUI's `background.default` / `paper`. */
        surface: SurfaceTones;
        /** Premium gold: `main` for fills and icons, `dark` (light mode) / `light` (dark mode) readable as text. */
        premium: Palette['primary'];
    }

    interface PaletteOptions {
        surface?: SurfaceTones;
        premium?: PaletteOptions['primary'];
    }
}

declare module '@mui/material/Button' {
    interface ButtonPropsColorOverrides {
        premium: true;
    }
}

declare module '@mui/material/Chip' {
    interface ChipPropsColorOverrides {
        premium: true;
    }
}

/**
 * The Premium gold to use for text: the plain gold (`premium.main`) is too light to read on the cream surfaces,
 * so light mode uses its dark shade and dark mode its light one.
 * @param theme The current theme.
 * @returns A color readable as text on the theme's surfaces.
 */
export function premiumText(theme: Theme): string {
    return theme.palette.mode === 'dark' ? theme.palette.premium.light : theme.palette.premium.dark;
}

/**
 * Soft shadows tinted with the mode's shadow color: two layers (a wide ambient one and a tight contact one)
 * that grow with the elevation. MUI expects exactly 25 entries, the first being none.
 */
function softShadows(rgb: string, strength: number): Shadows {
    const shadows = Array.from({ length: 25 }, (_, n) => n === 0
        ? 'none'
        : `0 ${Math.round(n * 0.8)}px ${Math.round(n * 2.4)}px rgba(${rgb}, ${(0.05 + n * 0.006) * strength}), 0 1px ${Math.max(2, Math.round(n * 0.6))}px rgba(${rgb}, ${0.06 * strength})`);
    return shadows as Shadows;
}

/** Touch-first devices (`src/theme/layout.ts`): their controls get finger-sized targets. */
const COARSE_POINTER = '@media (pointer: coarse)';

/** The small screen class (below MUI's `sm`, as `theme.breakpoints.down('sm')`), for values set before the theme exists. */
const PHONE = '@media (max-width:599.95px)';

/** The smallest touch target on coarse pointers, in pixels (the WCAG / platform guideline). */
const MIN_TOUCH_TARGET = 44;

/**
 * Makes a control at least {@link MIN_TOUCH_TARGET} by {@link MIN_TOUCH_TARGET} to the finger without changing its
 * look: an invisible, centred pseudo-element extends the hit area. For controls that are deliberately compact
 * (chips, small buttons and icon buttons, page numbers), where growing the visible box would crowd their rows
 * (e.g. a poster card's actions).
 */
const expandedHitArea = {
    [COARSE_POINTER]: {
        position: 'relative',
        '&::after': {
            content: '""', position: 'absolute', left: '50%', top: '50%', width: '100%', height: '100%',
            minWidth: MIN_TOUCH_TARGET, minHeight: MIN_TOUCH_TARGET, transform: 'translate(-50%, -50%)',
        },
    },
} as const;

/**
 * Builds the app's MUI theme for one mode from the named values of `palette.ts`: the palette (with the extra
 * `surface` and `premium` entries), the fonts and type scale, the corner radii, warm shadows and the default
 * look of every MUI component the app uses, so pages don't style colors or shapes themselves.
 *
 * It also carries the screen-class rules of `layout.ts` that every page shares: the CSS variables
 * `--app-header-height` (56 / 64 / 68 px on small / medium / large) and `--app-bottom-nav-height` (64 px on small,
 * where the bottom navigation is shown, else 0), a scroll padding so anchors and `scrollIntoView` land below the
 * header, bottom snackbars above the bottom navigation, narrow dialog margins on small screens, finger-sized
 * targets on coarse pointers, and `noSsr` for `useMediaQuery` (the first render already knows the screen class).
 * @param mode Light or dark.
 * @param tones The palette to build from; defaults to the mode's own.
 * @returns The theme for `ThemeProvider`.
 */
export function createAppTheme(mode: 'light' | 'dark', tones: ModePalette = mode === 'dark' ? DARK : LIGHT): Theme {
    const { surface, text } = tones;
    const dark = mode === 'dark';

    return createTheme({
        palette: {
            mode,
            primary: tones.primary,
            secondary: tones.secondary,
            success: tones.success,
            warning: tones.warning,
            error: tones.error,
            info: tones.info,
            premium: tones.premium,
            surface,
            background: { default: surface.page, paper: surface.paper },
            text,
            divider: dark ? 'rgba(237, 232, 225, 0.10)' : 'rgba(74, 52, 30, 0.12)',
            action: {
                hover: alpha(text.primary, dark ? 0.07 : 0.05),
                selected: alpha(tones.primary.main, dark ? 0.18 : 0.12),
                focus: alpha(tones.primary.main, 0.2),
                disabled: text.disabled,
                disabledBackground: alpha(text.primary, 0.08),
            },
        },
        // The `sx` multiplier: `borderRadius: 2` = 12 px. Components get their exact radii below.
        shape: { borderRadius: 6 },
        shadows: softShadows(tones.shadowRgb, dark ? 4 : 1),
        // The display headings are smaller on phones (below `sm`), where MUI's sizes would wrap a page title onto
        // several lines; medium and large screens keep them
        typography: {
            fontFamily: FONT_BODY,
            h1: { fontFamily: FONT_DISPLAY, fontWeight: 600, letterSpacing: '-0.02em', [PHONE]: { fontSize: '3rem' } },
            h2: { fontFamily: FONT_DISPLAY, fontWeight: 600, letterSpacing: '-0.02em', [PHONE]: { fontSize: '2.5rem' } },
            h3: { fontFamily: FONT_DISPLAY, fontWeight: 600, letterSpacing: '-0.015em', [PHONE]: { fontSize: '2.25rem' } },
            h4: { fontWeight: 700, letterSpacing: '-0.01em', [PHONE]: { fontSize: '1.75rem' } },
            h5: { fontWeight: 700, letterSpacing: '-0.005em' },
            h6: { fontWeight: 700 },
            subtitle1: { fontWeight: 600 },
            subtitle2: { fontWeight: 600 },
            button: { fontWeight: 600, textTransform: 'none', letterSpacing: '0.01em' },
            overline: { fontWeight: 700, letterSpacing: '0.12em' },
        },
        components: {
            // Client-only rendering: read the media query on the first render instead of a second pass
            MuiUseMediaQuery: {
                defaultProps: { noSsr: true },
            },
            MuiCssBaseline: {
                styleOverrides: `
                    :root { --app-header-height: 56px; --app-bottom-nav-height: 64px; }
                    @media (min-width: 600px) { :root { --app-header-height: 64px; --app-bottom-nav-height: 0px; } }
                    @media (min-width: 1200px) { :root { --app-header-height: 68px; } }
                    html {
                        scroll-padding-top: calc(var(--app-header-height) + 16px);
                        scroll-padding-bottom: calc(var(--app-bottom-nav-height) + env(safe-area-inset-bottom));
                    }
                    body { background-color: ${surface.page}; color: ${text.primary}; -webkit-font-smoothing: antialiased; }
                    ::selection { background-color: ${alpha(tones.primary.main, 0.25)}; }
                    :focus-visible { outline: 2px solid ${tones.primary.main}; outline-offset: 2px; }
                    * { scrollbar-color: ${surface.sand} transparent; }
                    @media (prefers-reduced-motion: reduce) {
                        *, *::before, *::after {
                            animation-duration: 0.01ms !important;
                            animation-iteration-count: 1 !important;
                            transition-duration: 0.01ms !important;
                            scroll-behavior: auto !important;
                        }
                    }
                `,
            },
            MuiPaper: {
                styleOverrides: {
                    // MUI lightens dark surfaces with a white overlay per elevation; the surface tones do that job
                    root: { backgroundImage: 'none' },
                    rounded: { borderRadius: RADIUS.md },
                    outlined: { borderColor: surface.border },
                },
            },
            MuiCard: {
                defaultProps: { elevation: 0 },
                styleOverrides: {
                    root: ({ theme }) => ({
                        borderRadius: RADIUS.md,
                        border: `1px solid ${surface.border}`,
                        boxShadow: theme.shadows[1],
                    }),
                },
            },
            MuiAppBar: {
                defaultProps: { elevation: 0, color: 'inherit' },
                styleOverrides: {
                    root: {
                        backgroundColor: alpha(surface.paper, 0.85),
                        backdropFilter: 'blur(12px)',
                        borderBottom: `1px solid ${surface.border}`,
                    },
                },
            },
            MuiButton: {
                defaultProps: { disableElevation: true },
                styleOverrides: {
                    root: { borderRadius: RADIUS.pill, paddingInline: 18 },
                    sizeSmall: { paddingInline: 12, ...expandedHitArea },
                    sizeLarge: { paddingInline: 26, paddingBlock: 10 },
                    outlined: { borderWidth: 1.5, '&:hover': { borderWidth: 1.5 } },
                },
            },
            MuiIconButton: {
                styleOverrides: {
                    root: {
                        transition: 'background-color 150ms ease, transform 150ms ease',
                        '&:active': { transform: 'scale(0.94)' },
                        [COARSE_POINTER]: { minWidth: MIN_TOUCH_TARGET, minHeight: MIN_TOUCH_TARGET },
                    },
                    // Small ones keep their size (they sit in tight rows) and get the larger hit area invisibly
                    sizeSmall: {
                        [COARSE_POINTER]: {
                            minWidth: 0, minHeight: 0, position: 'relative',
                            '&::after': expandedHitArea[COARSE_POINTER]['&::after'],
                        },
                    },
                },
            },
            MuiChip: {
                styleOverrides: {
                    root: { borderRadius: RADIUS.pill, fontWeight: 600 },
                    clickable: expandedHitArea,
                },
            },
            MuiOutlinedInput: {
                styleOverrides: {
                    root: {
                        borderRadius: RADIUS.sm + 2,
                        backgroundColor: surface.paper,
                        '&:hover .MuiOutlinedInput-notchedOutline': { borderColor: text.secondary },
                    },
                    notchedOutline: { borderColor: surface.border, borderWidth: 1.5 },
                },
            },
            MuiDialog: {
                styleOverrides: {
                    paper: ({ theme }) => ({
                        borderRadius: RADIUS.lg,
                        backgroundColor: surface.raised,
                        border: `1px solid ${surface.border}`,
                        // Phones: a 16 px frame instead of MUI's 32 px, which would leave a short dialog little width
                        [theme.breakpoints.down('sm')]: {
                            '&:not(.MuiDialog-paperFullScreen)': { margin: 16, maxHeight: 'calc(100% - 32px)' },
                            '&.MuiDialog-paperFullWidth:not(.MuiDialog-paperFullScreen)': { width: 'calc(100% - 32px)' },
                        },
                    }),
                    paperFullScreen: { borderRadius: 0, border: 'none' },
                },
            },
            MuiPopover: {
                styleOverrides: {
                    paper: { borderRadius: RADIUS.md - 2, backgroundColor: surface.raised, border: `1px solid ${surface.border}` },
                },
            },
            MuiMenu: {
                styleOverrides: {
                    paper: { borderRadius: RADIUS.md - 2, backgroundColor: surface.raised, border: `1px solid ${surface.border}` },
                },
            },
            MuiMenuItem: {
                styleOverrides: {
                    root: { borderRadius: RADIUS.sm, marginInline: 6 },
                },
            },
            MuiTooltip: {
                styleOverrides: {
                    tooltip: { backgroundColor: text.primary, color: surface.paper, borderRadius: RADIUS.sm, fontSize: '0.75rem', fontWeight: 500 },
                },
            },
            MuiAlert: {
                styleOverrides: {
                    root: { borderRadius: RADIUS.md - 2 },
                },
            },
            MuiSnackbarContent: {
                styleOverrides: {
                    root: { borderRadius: RADIUS.md - 2 },
                },
            },
            MuiSnackbar: {
                styleOverrides: {
                    // Phones: bottom snackbars sit above the bottom navigation (the variable is 0 elsewhere)
                    root: ({ theme }) => ({
                        [theme.breakpoints.down('sm')]: {
                            '&.MuiSnackbar-anchorOriginBottomCenter, &.MuiSnackbar-anchorOriginBottomLeft, &.MuiSnackbar-anchorOriginBottomRight': {
                                bottom: 'calc(var(--app-bottom-nav-height) + env(safe-area-inset-bottom) + 8px)',
                            },
                        },
                    }),
                },
            },
            MuiTabs: {
                styleOverrides: {
                    indicator: { height: 3, borderRadius: 3 },
                },
            },
            MuiTab: {
                styleOverrides: {
                    root: { textTransform: 'none', fontWeight: 600, fontSize: '0.95rem' },
                },
            },
            MuiToggleButton: {
                styleOverrides: {
                    root: { textTransform: 'none', fontWeight: 600, borderColor: surface.border },
                    sizeSmall: expandedHitArea,
                },
            },
            MuiToggleButtonGroup: {
                styleOverrides: {
                    root: { borderRadius: RADIUS.pill },
                },
            },
            MuiPaginationItem: {
                styleOverrides: {
                    root: { borderRadius: RADIUS.sm, fontWeight: 600, ...expandedHitArea },
                },
            },
            MuiSkeleton: {
                styleOverrides: {
                    root: { backgroundColor: alpha(dark ? surface.sand : '#C9B99D', dark ? 0.7 : 0.35) },
                },
            },
            MuiLink: {
                defaultProps: { underline: 'hover' },
                styleOverrides: {
                    root: { fontWeight: 600 },
                },
            },
            MuiAvatar: {
                styleOverrides: {
                    colorDefault: { backgroundColor: surface.sand, color: text.secondary },
                },
            },
            MuiDivider: {
                styleOverrides: {
                    root: { borderColor: dark ? 'rgba(237, 232, 225, 0.10)' : 'rgba(74, 52, 30, 0.12)' },
                },
            },
            MuiBadge: {
                styleOverrides: {
                    badge: { fontWeight: 700 },
                },
            },
        },
    });
}
