import { Box, Button, Link, Skeleton, Stack, Typography } from '@mui/material';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import CameraAltIcon from '@mui/icons-material/CameraAlt';
import ExploreIcon from '@mui/icons-material/Explore';
import { ComponentChildren } from 'preact';
import { useCallback, useEffect, useState } from 'preact/hooks';
import { Link as RouterLink, useLocation, useNavigate } from 'react-router-dom';
import { SearchBar } from '../components/SearchBar';
import { SlidingRow } from '../components/SlidingRow';
import { MediaCard } from '../components/MediaCard';
import { FeedReviewCard } from '../components/FeedReviewCard';
import { LoadError } from '../components/StatusStates';
import { mediaService } from '../services/MediaService';
import { reviewService } from '../services/ReviewService';
import { useAuth } from '../context/AuthContext';
import { FeedReviewDto, MediaDto } from '../types/types';
import { DEFAULT_MARKET, DEFAULT_MUSIC_GENRE, DEFAULT_SORT } from '../utils/discoverOptions';

/** How many titles a popular row shows: the first ones of the default discover list, as on Android. */
export const POPULAR_ROW_SIZE = 15;
/** How many reviews the recent reviews feed shows. */
export const RECENT_REVIEW_COUNT = 8;

/** The width of a poster tile in the sliding rows. */
const TILE_WIDTH = { xs: 140, sm: 160, md: 176 };

type Section<T> = { items: T[]; loading: boolean; error: string };
type ServiceResult<T> = { success: boolean; data?: T; message?: string };

/**
 * Loads one block of the home page on its own, so one failing source (TMDb, Spotify, the API) leaves the
 * others showing. Loads on mount, so coming back to the page (also with the back button) shows fresh data.
 * @param load The request; its result follows the services' `{ success, data | message }` convention.
 * @returns The block's state and a retry function.
 */
function useSection<T>(load: () => Promise<ServiceResult<T[]>>): Section<T> & { retry: () => void } {
    const [section, setSection] = useState<Section<T>>({ items: [], loading: true, error: '' });

    const run = useCallback(async () => {
        setSection(prev => ({ ...prev, loading: true, error: '' }));
        const result = await load();
        setSection(result.success
            ? { items: result.data ?? [], loading: false, error: '' }
            : { items: [], loading: false, error: result.message ?? 'Something went wrong.' });
    }, []);

    useEffect(() => { run(); }, [run]);

    return { ...section, retry: run };
}

/** The first {@link POPULAR_ROW_SIZE} titles of a discover page, which is TMDb's or Spotify's popularity order. */
async function firstOfPage(request: Promise<{ success: boolean; data?: any; message?: string }>): Promise<ServiceResult<MediaDto[]>> {
    const result = await request;
    return result.success
        ? { success: true, data: (result.data?.items ?? []).slice(0, POPULAR_ROW_SIZE) }
        : { success: false, message: result.message ?? 'Something went wrong.' };
}

type SectionHeaderProps = { title: string; seeAllTo?: string };

/** A section's heading with an optional "See all" link to the full list. */
function SectionHeader({ title, seeAllTo }: SectionHeaderProps) {
    return <Stack direction="row" alignItems="baseline" justifyContent="space-between" sx={{ mb: 0.5 }}>
        <Typography variant="h5" component="h2" fontWeight="bold">{title}</Typography>
        {seeAllTo && (
            <Link component={RouterLink} to={seeAllTo} underline="hover" fontWeight="medium" aria-label={`See all ${title.toLowerCase()}`} sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.5 }}>
                See all <ArrowForwardIcon fontSize="small" />
            </Link>
        )}
    </Stack>
}

type SectionBodyProps<T> = {
    section: Section<T> & { retry: () => void };
    /** What is shown while loading, shaped like the section's cards. */
    skeleton: ComponentChildren;
    /** The text of an empty section. */
    empty: string;
    children: (items: T[]) => ComponentChildren;
};

/** The loading, failed (with Retry), empty or loaded state of one section. */
function SectionBody<T>({ section, skeleton, empty, children }: SectionBodyProps<T>) {
    if (section.loading) return <>{skeleton}</>;

    if (section.error) return <LoadError message={section.error} onRetry={section.retry} />;

    if (section.items.length === 0)
        return <Typography color="text.secondary" sx={{ py: 3 }}>{empty}</Typography>;

    return <>{children(section.items)}</>;
}

type MediaRowSectionProps = {
    title: string;
    seeAllTo: string;
    section: Section<MediaDto> & { retry: () => void };
    /** Music covers are square, which makes the loading tiles shorter. */
    square?: boolean;
};

/** A popular titles section: a heading and a sliding row of poster tiles. */
function MediaRowSection({ title, seeAllTo, section, square }: MediaRowSectionProps) {
    // The sliding row is the named region itself, so the wrapper stays a plain block
    return <Box>
        <SectionHeader title={title} seeAllTo={seeAllTo} />
        <SectionBody
            section={section}
            empty="Nothing to show here right now."
            skeleton={
                <SlidingRow label={`${title} (loading)`} itemWidth={TILE_WIDTH}>
                    {Array.from({ length: 8 }, (_, i) => (
                        <Box key={i} aria-hidden>
                            <Skeleton variant="rounded" sx={{ width: '100%', height: 'auto', aspectRatio: square ? '1 / 1' : '2 / 3', borderRadius: 3 }} />
                            <Skeleton width="80%" sx={{ mt: 1 }} />
                            <Skeleton width="40%" />
                        </Box>
                    ))}
                </SlidingRow>
            }
        >
            {items => (
                <SlidingRow label={title} itemWidth={TILE_WIDTH}>
                    {items.map(media => <MediaCard key={media.id} media={media} variant="poster" />)}
                </SlidingRow>
            )}
        </SectionBody>
    </Box>
}

/**
 * The landing page (`/home`), the web counterpart of the Android home screen: a hero with the media search and
 * a call to action, sliding rows of popular movies, series and music (the first titles of the default discover
 * lists), and the newest public reviews as a two-column feed. Every block loads, fails and retries on its own.
 */
export function HomePage() {
    const navigate = useNavigate();
    const location = useLocation();
    const { isLoggedIn } = useAuth();

    const movies = useSection(() => firstOfPage(mediaService.discoverMovies({ page: 1, sortBy: DEFAULT_SORT })));
    const series = useSection(() => firstOfPage(mediaService.discoverSeries({ page: 1, sortBy: DEFAULT_SORT })));
    const music = useSection(() => firstOfPage(mediaService.discoverMusic({ page: 1, genre: DEFAULT_MUSIC_GENRE, market: DEFAULT_MARKET })));
    const reviews = useSection<FeedReviewDto>(() => reviewService.getRecentReviews(RECENT_REVIEW_COUNT));

    return <Stack spacing={6}>
        <Box component="section" sx={{ textAlign: 'center', py: { xs: 3, md: 6 }, px: 2, borderRadius: 5, bgcolor: 'surface.sunken', border: 1, borderColor: 'surface.border' }}>
            <Typography variant="h3" component="h1" fontWeight="bold" gutterBottom>
                Welcome to THE Review App!
            </Typography>

            <Typography variant="h6" component="p" color="text.secondary" sx={{ mb: 4 }}>
                Tons of reviews, different opinions. Time to make your own.
            </Typography>

            <Box sx={{ maxWidth: 760, mx: 'auto' }}>
                <SearchBar placeholder="Search for a piece of media..." showTypeSelect={true} />
            </Box>

            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} justifyContent="center" sx={{ mt: 4 }}>
                {isLoggedIn ? <>
                    <Button variant="contained" size="large" startIcon={<ExploreIcon />} onClick={() => navigate('/discover?type=movie')}>
                        Find something to review
                    </Button>
                    <Button variant="outlined" size="large" startIcon={<CameraAltIcon />} onClick={() => navigate('/recognize')}>
                        Recognize from a photo
                    </Button>
                </> : (
                    <Button variant="contained" size="large" onClick={() => navigate('/login', { state: { returnTo: location } })}>
                        Log in or sign up to start reviewing
                    </Button>
                )}
            </Stack>
        </Box>

        <MediaRowSection title="Popular movies" seeAllTo="/discover?type=movie" section={movies} />
        <MediaRowSection title="Popular series" seeAllTo="/discover?type=series" section={series} />
        <MediaRowSection title="Popular music" seeAllTo="/discover/music" section={music} square />

        <Box component="section">
            <SectionHeader title="Recent reviews" />
            <SectionBody
                section={reviews}
                empty="No reviews yet. Be the first to write one!"
                skeleton={
                    <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'repeat(2, minmax(0, 1fr))' }, gap: 2, mt: 1.5 }}>
                        {Array.from({ length: 4 }, (_, i) => <Skeleton key={i} variant="rounded" height={140} sx={{ borderRadius: 3 }} />)}
                    </Box>
                }
            >
                {items => (
                    <Box component="ul" aria-label="Recent reviews" sx={{ listStyle: 'none', p: 0, m: 0, mt: 1.5, display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'repeat(2, minmax(0, 1fr))' }, gap: 2 }}>
                        {items.map(review => <li key={review.id}><FeedReviewCard review={review} /></li>)}
                    </Box>
                )}
            </SectionBody>
        </Box>
    </Stack>
}
