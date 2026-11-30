import { Box, Typography, useTheme } from '@mui/material';

/** The speech bubble outline and the star of the logo, in a 32 x 32 box (the same shapes as `public/favicon.svg`). */
const BUBBLE = 'M7 3h18a5 5 0 0 1 5 5v12a5 5 0 0 1-5 5H14l-6 5v-5H7a5 5 0 0 1-5-5V8a5 5 0 0 1 5-5z';
const STAR = 'M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6L2.5 9.4l6.6-.8z';

type LogoMarkProps = {
    /** The rendered width and height in pixels. */
    size?: number;
};

/**
 * The logo mark: a star in a speech bubble (a review), in the theme's primary color. Decorative: the wordmark
 * next to it names the app.
 */
export function LogoMark({ size = 32 }: LogoMarkProps) {
    const theme = useTheme();
    return <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" focusable="false">
        <path d={BUBBLE} fill={theme.palette.primary.main} />
        <path d={STAR} fill={theme.palette.primary.contrastText} transform="translate(9.4 7.4) scale(0.55)" />
    </svg>
}

type LogoProps = {
    /** The wordmark's font size in rem; the mark scales with it. */
    scale?: number;
    /**
     * Where the wordmark is shown, as an `sx` display value (a breakpoint object hides it on some screens, e.g. in
     * the tablet header, which has no room for it beside the navigation). Shown everywhere by default.
     */
    wordmarkDisplay?: string | Record<string, string>;
};

/** The logo mark with the "THE Review App" wordmark in the display font. */
export function Logo({ scale = 1.35, wordmarkDisplay = 'inline' }: LogoProps) {
    // The h3 look without its size, which changes per screen class (the wordmark has its own `scale`)
    const { fontFamily, fontWeight, letterSpacing } = useTheme().typography.h3;

    return <Box sx={{ display: 'inline-flex', alignItems: 'center', gap: 1 }}>
        <LogoMark size={Math.round(scale * 22)} />
        <Typography component="span" sx={{ fontFamily, fontWeight, letterSpacing, fontSize: `${scale}rem`, lineHeight: 1, whiteSpace: 'nowrap', display: wordmarkDisplay }}>
            THE Review App
        </Typography>
    </Box>
}
