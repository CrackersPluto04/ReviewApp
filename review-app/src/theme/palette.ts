/**
 * The app's named design values: every color the web app uses, with the hex codes documented here so the
 * Android app can adopt the same palette later. Components never use raw colors; they read these through the
 * MUI theme built by `createAppTheme` (`src/theme/theme.ts`).
 *
 * The light theme is a warm cream instead of pure white, the dark theme a slightly warm charcoal instead of
 * pure black, and the accent is a terracotta (primary) with a muted sage (secondary). Each mode has its own
 * shade of every accent, chosen so text on it and it on the page background meet WCAG AA
 * (`tests/theme/palette.test.ts` checks the pairs).
 */

/** The page and surface tones of one mode, from the page itself to the most raised surface. */
export interface SurfaceTones {
    /** The page background. */
    page: string;
    /** Cards, the header and other surfaces on the page. */
    paper: string;
    /** Dialogs, menus and popovers, one step above `paper`. */
    raised: string;
    /** Recessed areas: the hero, filter panels, the score column, input fills. */
    sunken: string;
    /** A deeper recessed tone: skeletons, placeholders, selected rows. */
    sand: string;
    /** Borders of cards and inputs. */
    border: string;
}

/** The text tones of one mode. */
export interface TextTones {
    primary: string;
    secondary: string;
    disabled: string;
}

/** One accent in the shades MUI needs: `main` for fills, `light` / `dark` for hover and pressed states, and the text color on `main`. */
export interface AccentShades {
    main: string;
    light: string;
    dark: string;
    contrastText: string;
}

/** Everything that differs between the light and the dark theme. */
export interface ModePalette {
    surface: SurfaceTones;
    text: TextTones;
    primary: AccentShades;
    secondary: AccentShades;
    success: AccentShades;
    warning: AccentShades;
    error: AccentShades;
    info: AccentShades;
    /** Premium gold for fills and icons (`main`), and a shade readable as text on this mode's surfaces (`dark` in light mode, `light` in dark mode). */
    premium: AccentShades;
    /** The color shadows are tinted with (an `r, g, b` triple, used with an alpha). */
    shadowRgb: string;
}

/** The light theme: warm ivory / cream surfaces, a dark warm brown-grey text. */
export const LIGHT: ModePalette = {
    surface: {
        page: '#FBF6EC',
        paper: '#FFFBF4',
        raised: '#FFFCF7',
        sunken: '#F3EADB',
        sand: '#EADFCB',
        border: '#E2D5BF',
    },
    text: {
        primary: '#2B241E',
        secondary: '#6B5F54',
        disabled: '#A39684',
    },
    primary: { main: '#A64A28', light: '#C2643F', dark: '#82381C', contrastText: '#FFF8F2' },
    secondary: { main: '#44705F', light: '#5F8C7C', dark: '#2F5145', contrastText: '#F4FBF8' },
    success: { main: '#37713F', light: '#529058', dark: '#27532D', contrastText: '#F3FAF4' },
    warning: { main: '#8E5508', light: '#AE7020', dark: '#6B3F05', contrastText: '#FFF8EC' },
    error: { main: '#B23A32', light: '#C95A50', dark: '#8A2A24', contrastText: '#FFF6F4' },
    info: { main: '#3B6A8C', light: '#5986A6', dark: '#2A4E68', contrastText: '#F3F8FC' },
    premium: { main: '#D4AF37', light: '#E2C25A', dark: '#7F6410', contrastText: '#2B241E' },
    shadowRgb: '74, 52, 30',
};

/**
 * A more yellow ("butter") variant of the light surfaces, shown next to {@link LIGHT} in the theme preview so
 * the two can be compared. Only the surfaces differ.
 */
export const LIGHT_BUTTER: ModePalette = {
    ...LIGHT,
    surface: {
        page: '#FBF4DE',
        paper: '#FFFAEB',
        raised: '#FFFCF2',
        sunken: '#F3E8C8',
        sand: '#E9DAB0',
        border: '#E0D0A6',
    },
};

/** The dark theme: layered, slightly warm charcoal greys, an off-white text. */
export const DARK: ModePalette = {
    surface: {
        page: '#1D1B19',
        paper: '#262321',
        raised: '#2F2B28',
        sunken: '#191715',
        sand: '#38342F',
        border: '#3F3A35',
    },
    text: {
        primary: '#EDE8E1',
        secondary: '#A9A198',
        disabled: '#6F6860',
    },
    primary: { main: '#E68A64', light: '#F0A887', dark: '#C96A45', contrastText: '#2A1A12' },
    secondary: { main: '#8DBBAB', light: '#AED2C5', dark: '#6A9A8A', contrastText: '#14211D' },
    success: { main: '#7CC48A', light: '#9DD5A8', dark: '#5BA56A', contrastText: '#122016' },
    warning: { main: '#E3AE57', light: '#ECC37E', dark: '#C79035', contrastText: '#241A08' },
    error: { main: '#EE8A7F', light: '#F4A9A0', dark: '#D4675C', contrastText: '#2A1210' },
    info: { main: '#86B6D6', light: '#A7CBE3', dark: '#6497B9', contrastText: '#0F1C26' },
    premium: { main: '#D4AF37', light: '#E2C25A', dark: '#A8891F', contrastText: '#1D1B19' },
    shadowRgb: '0, 0, 0',
};

/** The medal colors of the achievement tiers; the same in both modes, they sit on their own badge. */
export const TIER_COLORS = {
    Bronze: '#CD7F32',
    Silver: '#7A90AE',
    Gold: '#D4AF37',
} as const;

/** Corner radii in pixels: inputs and small controls, cards, and dialogs / hero areas. Buttons and chips are pills. */
export const RADIUS = {
    sm: 8,
    md: 14,
    lg: 20,
    pill: 999,
} as const;

/** The UI font (self-hosted variable font, `@fontsource-variable/plus-jakarta-sans`) with system fallbacks. */
export const FONT_BODY = '"Plus Jakarta Sans Variable", "Segoe UI", system-ui, -apple-system, sans-serif';

/** The display font for the wordmark and page titles (`@fontsource-variable/fraunces`) with serif fallbacks. */
export const FONT_DISPLAY = '"Fraunces Variable", Georgia, "Times New Roman", serif';
