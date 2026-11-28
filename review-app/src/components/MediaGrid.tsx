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
 * Fills the row with as many tiles of at least this width as fit; `min` keeps a single tile from overflowing a
 * very narrow screen.
 */
const COLUMNS = 'repeat(auto-fill, minmax(min(100%, 164px), 1fr))';

/**
 * Search and discover results as a responsive grid of poster tiles (`MediaCard variant="poster"`). While loading
 * it shows tiles of the same shape, so the page doesn't jump when the results arrive; the loading grid is a
 * busy `status` region named "Loading <label>".
 */
export function MediaGrid({ items, loading = false, label, skeletonCount = 12, square = false }: MediaGridProps) {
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
