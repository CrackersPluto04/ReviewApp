import { useMediaQuery, useTheme } from '@mui/material';

/**
 * @module layout
 * The screen classes the web app is designed for, and the layout values that depend on them. The classes map onto
 * MUI's standard breakpoints, so `sx` breakpoint objects and these hooks always agree:
 * - `small` (phones in portrait): below `sm` (600 px), the `xs` range.
 * - `medium` (tablets, small laptop windows, landscape phones): `sm` and `md`, 600 to 1199 px.
 * - `large` (laptops and monitors): `lg` (1200 px) and up, the layout the app was first built for.
 *
 * Styles that only change sizes or arrangement use `sx` breakpoint objects; the hooks are for the places where
 * the rendered elements differ per class (the bottom navigation, the header items, filter sheets, full-screen
 * dialogs), because CSS-hidden duplicates would put every label and button in the page twice.
 */

/** One of the three layouts the app is designed for (see the module docs for the widths). */
export type ScreenClass = 'small' | 'medium' | 'large';

/**
 * The current screen class, following window resizes and rotations. The theme sets `noSsr`, so the first render
 * already has the right value (no large layout flashing on a phone). Without `matchMedia` (jsdom) it is `large`.
 * @returns The screen class of the current viewport width.
 */
export function useScreenClass(): ScreenClass {
    const theme = useTheme();
    const small = useMediaQuery(theme.breakpoints.down('sm'));
    const belowLarge = useMediaQuery(theme.breakpoints.down('lg'));
    return small ? 'small' : belowLarge ? 'medium' : 'large';
}

/**
 * Whether the primary pointer is coarse (a finger). Touch behavior follows this, not the width: a tablet with a
 * mouse keeps the precise-pointer behavior, a narrow desktop window keeps hover.
 * @returns `true` on touch-first devices.
 */
export function useCoarsePointer(): boolean {
    return useMediaQuery('(pointer: coarse)');
}

/**
 * Whether a long, list-like or multi-step dialog should take the whole screen: on small screens, where a centred
 * dialog would leave a thin frame and little room for its content and the on-screen keyboard.
 * @returns `true` on small screens.
 */
export function useFullScreenDialog(): boolean {
    return useScreenClass() === 'small';
}

/**
 * The page's side padding per screen class: 16 px on small, 32 px on medium, and on large screens 96 px, eased
 * down to 48 px between 1296 and 1200 px wide, where the full header wouldn't fit beside 96 px gutters.
 */
export const PAGE_GUTTER = { xs: 2, sm: 4, lg: 'clamp(48px, calc(50vw - 552px), 96px)' } as const;

/**
 * The `top` of elements that stick below the header: the header's height (a CSS variable set per screen class by
 * the theme) plus a gap. 88 px on large screens.
 */
export const STICKY_TOP = 'calc(var(--app-header-height) + 20px)';

/** The bottom navigation's height without the safe area (the theme's `--app-bottom-nav-height` on small screens). */
export const BOTTOM_NAV_HEIGHT = 64;

/** The header's height per screen class in pixels; the theme exposes it as `--app-header-height`. */
export const HEADER_HEIGHT = { small: 56, medium: 64, large: 68 } as const;
