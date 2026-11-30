import { Box, Button, Card, CardActionArea, Link, Paper, Skeleton, Stack, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import RateReviewOutlinedIcon from '@mui/icons-material/RateReviewOutlined';
import StarOutlineIcon from '@mui/icons-material/StarOutline';
import CollectionsBookmarkOutlinedIcon from '@mui/icons-material/CollectionsBookmarkOutlined';
import EmojiEventsOutlinedIcon from '@mui/icons-material/EmojiEventsOutlined';
import EmojiEventsIcon from '@mui/icons-material/EmojiEvents';
import MovieOutlinedIcon from '@mui/icons-material/MovieOutlined';
import TvOutlinedIcon from '@mui/icons-material/TvOutlined';
import MusicNoteOutlinedIcon from '@mui/icons-material/MusicNoteOutlined';
import { ComponentChildren, ComponentType } from 'preact';
import { useState } from 'preact/hooks';
import { SvgIconProps } from '@mui/material';
import { Link as RouterLink, useParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useLoad } from '../hooks/useLoad';
import { userService } from '../services/UserService';
import { achievementService } from '../services/AchievementService';
import { collectionService } from '../services/CollectionService';
import { AchievementDto, CollectionDto, FeedReviewDto, MediaDto, UserStatsDto } from '../types/types';
import { iconUrl, unlockedTierCount } from '../utils/achievements';
import { scoreColor } from '../utils/score';
import { FeedReviewCard } from './FeedReviewCard';
import { MediaGrid } from './MediaGrid';
import { Poster } from './Poster';
import { ScoreBadge } from './ScoreBadge';
import { useScreenClass } from '../theme/layout';
import { EmptyState, LoadError } from './StatusStates';
import { TierMedals } from './TierMedals';

/** Titles in the "Top rated" and Favourites rows: one full row of the five-column grid. */
const ROW_SIZE = 5;
const RECENT_COUNT = 3;
const ACHIEVEMENT_COUNT = 4;

const DEFAULT_LIST_PARAMS = { page: 1, minScore: 1, maxScore: 10, hasWrittenText: false };

/** A review as `GET api/User/{username}/reviews` lists it: the media fields without the author. */
type ProfileReview = Omit<FeedReviewDto, 'username' | 'profilePictureUrl'>;

type FavouritesPreview = { collection: CollectionDto; items: MediaDto[] };

/** The Favourites collection's first titles, or `null` when the viewer can't see it or it is empty. */
async function loadFavourites(username: string) {
    const collections = await userService.getUserCollections(username);
    if (!collections.success) return { success: false, message: collections.message };

    const favourites = (collections.data as CollectionDto[]).find(c => c.isDefault);
    if (!favourites || favourites.mediaCount === 0) return { success: true, data: null };

    const detail = await collectionService.getCollectionWithMedias(favourites.id);
    if (!detail.success) return { success: false, message: detail.message };

    return { success: true, data: { collection: favourites, items: detail.data.mediaItems.slice(0, ROW_SIZE).map((item: { media: MediaDto }) => item.media) } as FavouritesPreview };
}

/** The highest earned achievements: most tiers first, then by title; nothing earned is left out. */
function topAchievements(achievements: AchievementDto[]) {
    return achievements
        .filter(a => unlockedTierCount(a) > 0)
        .sort((a, b) => unlockedTierCount(b) - unlockedTierCount(a) || a.title.localeCompare(b.title))
        .slice(0, ACHIEVEMENT_COUNT);
}

type SectionProps = { title: string; seeAllTo?: string; seeAllLabel?: string; children: ComponentChildren };

/** A titled block with an optional "See all" link to the tab that has the whole list. */
function Section({ title, seeAllTo, seeAllLabel = 'See all', children }: SectionProps) {
    return <Box component="section" aria-label={title}>
        <Stack direction="row" alignItems="baseline" justifyContent="space-between" sx={{ mb: 1.5 }}>
            <Typography variant="h5" component="h2">{title}</Typography>
            {seeAllTo && <Link component={RouterLink} to={seeAllTo} underline="hover" fontWeight={600}>{seeAllLabel}</Link>}
        </Stack>
        {children}
    </Box>
}

type StatTileProps = { icon: ComponentType<SvgIconProps>; label: string; value: ComponentChildren; detail?: string; to?: string };

/** One number of the summary strip; with `to` the whole tile is a link to the tab behind the number. */
function StatTile({ icon: Icon, label, value, detail, to }: StatTileProps) {
    const content = <Stack spacing={0.75} sx={{ p: 2.5, height: '100%' }}>
        <Stack direction="row" spacing={1} alignItems="center" sx={{ color: 'text.secondary' }}>
            <Icon fontSize="small" />
            <Typography variant="body2" fontWeight={600}>{label}</Typography>
        </Stack>
        <Box sx={{ fontSize: '2rem', fontWeight: 700, lineHeight: 1.2, minHeight: 40, display: 'flex', alignItems: 'center' }}>{value}</Box>
        {detail && <Typography variant="body2" color="text.secondary">{detail}</Typography>}
    </Stack>;

    return <Card sx={{ height: '100%' }}>
        {to ? <CardActionArea component={RouterLink} to={to} sx={{ height: '100%' }}>{content}</CardActionArea> : content}
    </Card>
}

/** The count of a number with its noun in the right form ("1 review", "3 reviews"). */
const plural = (count: number, noun: string) => `${count} ${noun}${count === 1 ? '' : 's'}`;

type StatsStripProps = { stats: UserStatsDto; base: string };

/** Reviews, average score, collections and achievements, each leading to its tab. */
function StatsStrip({ stats, base }: StatsStripProps) {
    // Phones show two tiles per row, too narrow for the large badge
    const badgeSize = useScreenClass() === 'small' ? 'medium' : 'large';

    return <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'repeat(2, minmax(0, 1fr))', md: 'repeat(4, minmax(0, 1fr))' }, gap: 2 }}>
        <StatTile icon={RateReviewOutlinedIcon} label="Reviews" value={stats.reviewCount} detail={`${stats.writtenReviewCount} with written text`} to={`${base}/reviews`} />
        <StatTile
            icon={StarOutlineIcon}
            label="Average score"
            value={stats.averageScore !== null ? <ScoreBadge score={stats.averageScore} size={badgeSize} /> : '–'}
            detail={stats.averageScore !== null ? `Across ${plural(stats.reviewCount, 'review')}` : 'No reviews yet'}
        />
        <StatTile icon={CollectionsBookmarkOutlinedIcon} label="Collections" value={stats.collectionCount} to={`${base}/collections`} />
        <StatTile
            icon={EmojiEventsOutlinedIcon}
            label="Achievements"
            value={<>{stats.unlockedTierCount}<Box component="span" sx={{ fontSize: '1rem', color: 'text.secondary', ml: 0.75 }}>/ {stats.tierCount}</Box></>}
            detail="Tiers earned"
            to={`${base}/achievements`}
        />
    </Box>
}

/**
 * How the user scores: one bar per whole score (each with its half point) in the score's tier color, and the
 * split of the reviews between movies, series and music. The bars are a list with a label per score, so a
 * screen reader reads the same numbers the chart shows.
 */
function RatingsCard({ stats, emptyAction }: { stats: UserStatsDto; emptyAction?: ComponentChildren }) {
    if (stats.reviewCount === 0)
        return <Paper variant="outlined" sx={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <EmptyState icon={StarOutlineIcon} title="No ratings to show yet" description="Score distribution and favourite media types appear after the first review." action={emptyAction} />
        </Paper>;

    const highest = Math.max(...stats.scoreDistribution);
    const types = [
        { label: 'Movies', count: stats.movieReviewCount, icon: MovieOutlinedIcon, color: 'primary.main' },
        { label: 'Series', count: stats.seriesReviewCount, icon: TvOutlinedIcon, color: 'secondary.main' },
        { label: 'Music', count: stats.musicReviewCount, icon: MusicNoteOutlinedIcon, color: 'premium.main' },
    ];

    return <Paper variant="outlined" sx={{ p: { xs: 2.5, md: 3 }, height: '100%' }}>
        <Typography variant="h6" component="h3">Score distribution</Typography>

        <Box component="ol" aria-label="Score distribution" sx={{ listStyle: 'none', p: 0, m: 0, mt: 2, display: 'grid', gridTemplateColumns: 'repeat(10, minmax(0, 1fr))', gap: { xs: 0.75, md: 1.25 }, alignItems: 'end' }}>
            {stats.scoreDistribution.map((count, i) => {
                const score = i + 1;
                return <Box component="li" key={score} aria-label={`Score ${score}: ${plural(count, 'review')}`} sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 0.5 }}>
                    <Typography variant="caption" color="text.secondary" aria-hidden sx={{ visibility: count > 0 ? 'visible' : 'hidden' }}>{count}</Typography>
                    <Box
                        aria-hidden
                        sx={theme => ({
                            width: '100%', borderRadius: 1.5,
                            // A thin baseline marks empty scores, so the scale stays readable
                            height: count > 0 ? `${Math.max(8, (count / highest) * 120)}px` : '3px',
                            bgcolor: count > 0 ? alpha(theme.palette[scoreColor(score)].main, 0.85) : 'surface.border',
                        })}
                    />
                    <Typography variant="caption" fontWeight={600} aria-hidden>{score}</Typography>
                </Box>
            })}
        </Box>

        <Typography variant="h6" component="h3" sx={{ mt: 3.5, mb: 1.5 }}>Reviewed media</Typography>
        <Stack spacing={1.25}>
            {types.map(({ label, count, icon: Icon, color }) => (
                <Stack key={label} direction="row" spacing={1.5} alignItems="center">
                    <Icon fontSize="small" sx={{ color: 'text.secondary' }} />
                    <Typography variant="body2" fontWeight={600} sx={{ width: 56 }}>{label}</Typography>
                    <Box aria-hidden sx={{ flexGrow: 1, height: 10, borderRadius: 999, bgcolor: 'surface.sand', overflow: 'hidden' }}>
                        <Box sx={{ width: `${(count / stats.reviewCount) * 100}%`, height: '100%', bgcolor: color, borderRadius: 999 }} />
                    </Box>
                    <Typography variant="body2" color="text.secondary" sx={{ width: 32, textAlign: 'right' }}>{count}</Typography>
                </Stack>
            ))}
        </Stack>
    </Paper>
}

/** An achievement's icon; a missing file falls back to a trophy, like on the achievement cards. */
function AchievementIcon({ achievement }: { achievement: AchievementDto }) {
    const [failed, setFailed] = useState(false);
    return failed
        ? <EmojiEventsIcon sx={{ fontSize: 44, color: 'text.secondary' }} />
        : <Box component="img" src={iconUrl(achievement.iconKey)} alt="" onError={() => setFailed(true)} sx={{ width: 44, height: 44 }} />;
}

/** The user's highest earned achievements with their medals. */
function AchievementHighlights({ username, base }: { username: string; base: string }) {
    const achievements = useLoad<AchievementDto[]>(() => achievementService.getUserAchievements(username), username);
    const top = topAchievements(achievements.data ?? []);

    return <Paper variant="outlined" sx={{ p: { xs: 2.5, md: 3 }, height: '100%' }}>
        <Stack direction="row" alignItems="baseline" justifyContent="space-between" sx={{ mb: 2 }}>
            <Typography variant="h6" component="h3">Top achievements</Typography>
            <Link component={RouterLink} to={`${base}/achievements`} underline="hover" fontWeight={600}>See all</Link>
        </Stack>

        {achievements.loading ? (
            <Box role="status" aria-busy="true" aria-label="Loading achievements">
                {Array.from({ length: ACHIEVEMENT_COUNT }, (_, i) => <Skeleton key={i} variant="rounded" height={60} sx={{ mb: 1.25, borderRadius: 2 }} />)}
            </Box>
        ) : achievements.error ? (
            <LoadError message={achievements.error} onRetry={achievements.retry} />
        ) : top.length === 0 ? (
            <Typography color="text.secondary">No achievements earned yet.</Typography>
        ) : (
            <Stack component="ul" spacing={1.25} sx={{ listStyle: 'none', p: 0, m: 0 }}>
                {top.map(a => (
                    <Stack component="li" key={a.groupCode} direction="row" spacing={2} alignItems="center" sx={{ p: 1.25, borderRadius: 2, bgcolor: 'surface.sunken' }}>
                        <AchievementIcon achievement={a} />
                        <Typography fontWeight={600} sx={{ flexGrow: 1, minWidth: 0, overflowWrap: 'anywhere' }}>{a.title}</Typography>
                        <TierMedals tiers={a.tiers} />
                    </Stack>
                ))}
            </Stack>
        )}
    </Paper>
}

/** A title the user scored highly: the poster, the title and the user's own score (not the community's). */
function RatedTile({ review }: { review: ProfileReview }) {
    return <Card sx={{ height: '100%', transition: 'transform 0.2s ease, box-shadow 0.2s ease', '&:hover, &:focus-within': { transform: 'translateY(-4px)', boxShadow: 6 } }}>
        <CardActionArea component={RouterLink} to={`/media/${review.mediaType}/${review.externalApiID}`} sx={{ height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'stretch', justifyContent: 'flex-start' }}>
            <Poster src={review.posterUrl} alt={review.title} mediaType={review.mediaType} sx={{ aspectRatio: review.mediaType === 2 ? '1 / 1' : '2 / 3', width: '100%' }} />
            <Stack spacing={1} sx={{ p: 1.5, flexGrow: 1 }}>
                <Typography variant="subtitle2" fontWeight="bold" sx={{ overflow: 'hidden', textOverflow: 'ellipsis', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', lineHeight: 1.3 }}>
                    {review.title}
                </Typography>
                <Box sx={{ mt: 'auto' }}><ScoreBadge score={review.score} /></Box>
            </Stack>
        </CardActionArea>
    </Card>
}

/** Skeletons in the shape of a row of tiles. */
function TileSkeletons({ label }: { label: string }) {
    return <Box role="status" aria-busy="true" aria-label={`Loading ${label}`} sx={{ display: 'grid', gridTemplateColumns: { xs: 'repeat(2, minmax(0, 1fr))', sm: 'repeat(4, minmax(0, 1fr))', lg: 'repeat(5, minmax(0, 1fr))' }, gap: 2 }}>
        {Array.from({ length: ROW_SIZE }, (_, i) => <Skeleton key={i} variant="rounded" sx={{ width: '100%', height: 'auto', aspectRatio: '2 / 3', borderRadius: 3 }} />)}
    </Box>
}

/**
 * The profile's Overview tab (`/profile/:username/overview`, the default tab): a summary of the user as the viewer
 * may see them. The numbers (`GET api/User/{username}/stats`) lead to their tabs; then how the user scores
 * (score distribution and media types) beside their top achievements, their five highest-scored titles, their
 * latest reviews and the first titles of their Favourites. Each block loads, fails and retries on its own, and
 * blocks with nothing to show (no visible reviews, an empty or hidden Favourites) are left out. Everything loads
 * again for another profile or viewer, since the viewer decides what is visible.
 */
export function OverviewTab() {
    const { username = '' } = useParams();
    const { user } = useAuth();
    const isOwner = user?.username === username;
    const base = `/profile/${encodeURIComponent(username)}`;
    const key = `${username}|${user?.id ?? ''}`;

    const stats = useLoad<UserStatsDto>(() => userService.getUserStats(username), key);
    const topRated = useLoad<{ items: ProfileReview[] }>(() => userService.getUserReviews(username, { ...DEFAULT_LIST_PARAMS, sortBy: 'score_desc' }), key);
    const recent = useLoad<{ items: ProfileReview[] }>(() => userService.getUserReviews(username, { ...DEFAULT_LIST_PARAMS, sortBy: 'created_desc' }), key);
    const favourites = useLoad<FavouritesPreview | null>(() => loadFavourites(username), key);

    const emptyAction = isOwner
        ? <Button variant="contained" component={RouterLink} to="/discover?type=movie">Find something to review</Button>
        : undefined;

    const topItems = (topRated.data?.items ?? []).slice(0, ROW_SIZE);
    const recentItems = (recent.data?.items ?? []).slice(0, RECENT_COUNT);

    return <Stack spacing={5}>
        {stats.loading ? (
            <Box role="status" aria-busy="true" aria-label="Loading profile stats" sx={{ display: 'grid', gridTemplateColumns: { xs: 'repeat(2, minmax(0, 1fr))', md: 'repeat(4, minmax(0, 1fr))' }, gap: 2 }}>
                {Array.from({ length: 4 }, (_, i) => <Skeleton key={i} variant="rounded" height={128} sx={{ borderRadius: 3.5 }} />)}
            </Box>
        ) : stats.error ? (
            <LoadError message={stats.error} onRetry={stats.retry} />
        ) : stats.data && <StatsStrip stats={stats.data} base={base} />}

        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'minmax(0, 7fr) minmax(0, 5fr)' }, gap: 3 }}>
            {stats.loading ? <Skeleton variant="rounded" height={340} sx={{ borderRadius: 3.5 }} />
                : stats.data ? <RatingsCard stats={stats.data} emptyAction={emptyAction} />
                : <Box />}
            <AchievementHighlights username={username} base={base} />
        </Box>

        {(topRated.loading || topRated.error || topItems.length > 0) && (
            <Section title="Top rated" seeAllTo={`${base}/reviews?sortBy=score_desc`}>
                {topRated.loading ? <TileSkeletons label="top rated titles" />
                    : topRated.error ? <LoadError message={topRated.error} onRetry={topRated.retry} />
                    : <Box component="ul" aria-label="Top rated" sx={{ listStyle: 'none', p: 0, m: 0, display: 'grid', gridTemplateColumns: { xs: 'repeat(2, minmax(0, 1fr))', sm: 'repeat(4, minmax(0, 1fr))', lg: 'repeat(5, minmax(0, 1fr))' }, gap: 2 }}>
                        {topItems.map(r => <li key={r.id}><RatedTile review={r} /></li>)}
                    </Box>}
            </Section>
        )}

        {(recent.loading || recent.error || recentItems.length > 0) && (
            <Section title="Recent reviews" seeAllTo={`${base}/reviews`}>
                {recent.loading ? (
                    <Box role="status" aria-busy="true" aria-label="Loading recent reviews" sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'repeat(3, minmax(0, 1fr))' }, gap: 2 }}>
                        {Array.from({ length: RECENT_COUNT }, (_, i) => <Skeleton key={i} variant="rounded" height={150} sx={{ borderRadius: 3 }} />)}
                    </Box>
                ) : recent.error ? <LoadError message={recent.error} onRetry={recent.retry} />
                    : <Box component="ul" aria-label="Recent reviews" sx={{ listStyle: 'none', p: 0, m: 0, display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'repeat(3, minmax(0, 1fr))' }, gap: 2 }}>
                        {recentItems.map(r => <li key={r.id}><FeedReviewCard review={{ ...r, username, profilePictureUrl: null }} showAuthor={false} /></li>)}
                    </Box>}
            </Section>
        )}

        {(favourites.loading || favourites.error || favourites.data) && (
            <Section title="Favourites" seeAllTo={`${base}/collections`}>
                {favourites.loading ? <MediaGrid items={[]} loading label="Favourites" skeletonCount={ROW_SIZE} />
                    : favourites.error ? <LoadError message={favourites.error} onRetry={favourites.retry} />
                    : <MediaGrid items={favourites.data!.items} label="Favourites" />}
            </Section>
        )}
    </Stack>
}
