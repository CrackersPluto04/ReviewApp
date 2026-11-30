import { Box, Button, Skeleton, Stack, Typography } from '@mui/material';
import RateReviewIcon from '@mui/icons-material/RateReview';
import { MediaDto } from '../types/types';
import { useMediaStats } from '../hooks/useMediaStats';
import { formatDay } from '../utils/format';
import { Poster } from './Poster';
import { ScoreBadge } from './ScoreBadge';

const TYPE_LABELS = ['Movie', 'Series', 'Music'];

type MediaHeroProps = {
    media: MediaDto;
    /** Shows the "Rate & review" button, which calls this (the media page switches to its review tab). */
    onReview?: () => void;
};

/**
 * The head of a media page: the poster over a blurred, faded copy of itself, the type and release date, the title
 * (the page's `h1`), the artists (music) or the overview, the community score and an optional call to review.
 * The score loads through {@link useMediaStats} like the cards'. The backdrop is decoration only; the text sits on
 * the recessed surface tone with the backdrop faded, so it stays readable over any artwork. On phones everything
 * is stacked and centred under the poster, with a full-width call to review.
 */
export function MediaHero({ media, onReview }: MediaHeroProps) {
    const { stats, loading, error } = useMediaStats(media.externalApiID, media.mediaType, true);
    const isMusic = media.mediaType === 2;
    const meta = [TYPE_LABELS[media.mediaType], media.releaseDate ? formatDay(media.releaseDate) : 'Unknown release date'].filter(Boolean).join(' · ');

    return <Box component="section" aria-label="About this title" sx={{ position: 'relative', overflow: 'hidden', borderRadius: 5, border: 1, borderColor: 'surface.border', bgcolor: 'surface.sunken', mb: 3 }}>
        {media.posterUrl && (
            <Box
                aria-hidden
                sx={{
                    position: 'absolute', inset: -60,
                    backgroundImage: `url(${JSON.stringify(media.posterUrl)})`, backgroundSize: 'cover', backgroundPosition: 'center',
                    filter: 'blur(56px) saturate(1.2)',
                    opacity: theme => theme.palette.mode === 'dark' ? 0.3 : 0.22,
                }}
            />
        )}

        <Box sx={{ position: 'relative', display: 'flex', flexDirection: { xs: 'column', sm: 'row' }, alignItems: { xs: 'center', sm: 'flex-start' }, gap: { xs: 3, md: 5 }, p: { xs: 3, md: 5 } }}>
            <Poster
                src={media.posterUrl}
                alt={media.title}
                mediaType={media.mediaType}
                sx={{ width: { xs: 160, md: 220 }, aspectRatio: isMusic ? '1 / 1' : '2 / 3', borderRadius: 3, boxShadow: 8, flexShrink: 0 }}
            />

            <Box sx={{ minWidth: 0, flexGrow: 1, textAlign: { xs: 'center', sm: 'left' } }}>
                <Typography variant="overline" color="text.secondary">{meta}</Typography>
                <Typography variant="h2" component="h1" sx={{ fontSize: { xs: '2rem', md: '3rem' }, overflowWrap: 'anywhere' }}>{media.title}</Typography>

                {isMusic && (
                    <Typography variant="h6" component="p" color="text.secondary" sx={{ mt: 0.5 }}>
                        by <Box component="span" sx={{ color: 'text.primary' }}>{media.creator || 'Unknown artist'}</Box>
                    </Typography>
                )}

                <Stack direction="row" spacing={1.5} alignItems="center" justifyContent={{ xs: 'center', sm: 'flex-start' }} flexWrap="wrap" useFlexGap sx={{ mt: 2, minHeight: 44, rowGap: 1 }}>
                    {loading ? (
                        <Skeleton variant="rounded" width={180} height={40} sx={{ borderRadius: 999 }} />
                    ) : error ? null : stats.reviewCount > 0 ? <>
                        <ScoreBadge score={stats.averageScore} size="large" />
                        <Typography color="text.secondary">
                            average of {stats.reviewCount} {stats.reviewCount === 1 ? 'review' : 'reviews'}
                        </Typography>
                    </> : (
                        <Typography color="text.secondary">Not rated yet</Typography>
                    )}
                </Stack>

                {!isMusic && (
                    // Left-aligned also on phones: a long centred paragraph is hard to read
                    <Typography sx={{ mt: 2, lineHeight: 1.75, maxWidth: 760, textAlign: 'left' }}>
                        {media.overview || 'No overview available for this title.'}
                    </Typography>
                )}

                {onReview && (
                    <Button variant="contained" size="large" startIcon={<RateReviewIcon />} onClick={onReview} sx={{ mt: 3, width: { xs: '100%', sm: 'auto' } }}>
                        Rate & review
                    </Button>
                )}
            </Box>
        </Box>
    </Box>
}
