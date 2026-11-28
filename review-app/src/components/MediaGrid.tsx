import { Box, Skeleton } from '@mui/material';
import { MediaDto } from '../types/types';
import { MediaCard } from './MediaCard';

type MediaGridProps = {
    items: MediaDto[];
    /** Shows skeleton tiles instead of the titles. */
    loading?: boolean;
    /** The list's accessible name, e.g. "Search results". */
    label: string;
    /** How many skeleton tiles stand in while loading; about one page. */
    skeletonCount?: number;
    /** Square skeleton tiles, for lists of music (album covers are square, posters 2:3). */
    square?: boolean;
};

/**
 * Fixed column counts per breakpoint instead of auto-fill: the lists come in pages of 20 (TMDb), 10 (Spotify)
 * and groups of 5 (the mixed search, the recognition's "Show more"), so a column count that divides them fills
 * every row of a full page. Auto-fill left the last row one to four tiles short, depending on the zoom.
 */
const COLUMNS = { xs: 'repeat(2, minmax(0, 1fr))', sm: 'repeat(4, minmax(0, 1fr))', lg: 'repeat(5, minmax(0, 1fr))' };

/**
 * Search and discover results as a responsive grid of poster tiles (`MediaCard variant="poster"`). While loading
 * it shows tiles of the same shape, so the page doesn't jump when the results arrive; the loading grid is a
 * busy `status` region named "Loading <label>".
 */
export function MediaGrid({ items, loading = false, label, skeletonCount = 10, square = false }: MediaGridProps) {
    const grid = { display: 'grid', gridTemplateColumns: COLUMNS, gap: { xs: 2, md: 2.5 }, listStyle: 'none', p: 0, m: 0 } as const;

    if (loading) {
        return <Box role="status" aria-busy="true" aria-label={`Loading ${label.toLowerCase()}`} sx={grid}>
            {Array.from({ length: skeletonCount }, (_, i) => (
                <Box key={i} aria-hidden>
                    <Skeleton variant="rounded" sx={{ width: '100%', height: 'auto', aspectRatio: square ? '1 / 1' : '2 / 3', borderRadius: 3 }} />
                    <Skeleton width="85%" sx={{ mt: 1 }} />
                    <Skeleton width="45%" />
                </Box>
            ))}
        </Box>
    }

    return <Box component="ul" aria-label={label} sx={grid}>
        {items.map(media => (
            <li key={`${media.mediaType}-${media.externalApiID}`}>
                <MediaCard media={media} variant="poster" />
            </li>
        ))}
    </Box>
}
