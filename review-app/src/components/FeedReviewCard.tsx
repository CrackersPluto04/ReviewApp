import { Avatar, Box, Card, Link, Stack, Typography } from '@mui/material';
import ChatBubbleOutlineIcon from '@mui/icons-material/ChatBubbleOutline';
import { Link as RouterLink, useNavigate } from 'react-router-dom';
import { FeedReviewDto } from '../types/types';
import { SCORE_TIER_LABELS, scoreColor, scoreTier } from '../utils/score';

type FeedReviewCardProps = {
    review: FeedReviewDto;
};

/**
 * The text a feed card shows: the review text, or else the pros, or else the cons (the feed only lists reviews
 * that have at least one of them).
 */
function snippet(review: FeedReviewDto): string {
    if (review.reviewText?.trim()) return review.reviewText;
    if (review.pros?.trim()) return `Pros: ${review.pros}`;
    return `Cons: ${review.cons ?? ''}`;
}

/**
 * A compact review in the home page feed, the web counterpart of Android's `FeedReviewCard`: the media's
 * poster and title, the author with the date, a three-line snippet, the score with its tier and the reply
 * count. The card opens the review page; the poster and title open the media page and the author opens their
 * profile, each as a real link so they work from the keyboard too.
 * @param review The review as `GET api/Review/recent` returns it.
 */
export function FeedReviewCard({ review }: FeedReviewCardProps) {
    const navigate = useNavigate();
    const reviewPath = `/review/${review.id}`;
    const mediaPath = `/media/${review.mediaType}/${review.externalApiID}`;
    const profilePath = `/profile/${encodeURIComponent(review.username)}`;
    const color = scoreColor(review.score);
    // `yyyy-MM-dd` parses as UTC midnight, so the date is formatted in UTC to stay the same day everywhere
    const date = new Date(review.createdAt).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' });

    // A link inside the card navigates itself; letting its click reach the card would navigate a second time
    const stop = (e: MouseEvent) => e.stopPropagation();

    return <Card
        onClick={() => navigate(reviewPath)}
        sx={{
            display: 'flex', gap: 2, p: 2, height: '100%', cursor: 'pointer', borderRadius: 3,
            transition: 'transform 0.2s ease, box-shadow 0.2s ease',
            '&:hover, &:focus-within': { transform: 'translateY(-2px)', boxShadow: 6 },
        }}
    >
        {/* The title is the same link, so the poster is skipped by the keyboard and screen readers */}
        <Box component={RouterLink} to={mediaPath} onClick={stop} tabIndex={-1} aria-hidden sx={{ flexShrink: 0, display: 'block', lineHeight: 0 }}>
            <Box
                component="img"
                src={review.posterUrl || 'https://placehold.co/120x180?text=No+Poster'}
                alt={review.title}
                sx={{ width: 72, height: review.mediaType === 2 ? 72 : 108, objectFit: 'cover', borderRadius: 2 }}
            />
        </Box>

        <Stack sx={{ minWidth: 0, flexGrow: 1 }} spacing={0.75}>
            <Stack direction="row" spacing={1} alignItems="flex-start" justifyContent="space-between">
                <Link component={RouterLink} to={mediaPath} onClick={stop} underline="hover" color="inherit" variant="subtitle1" fontWeight="bold" noWrap sx={{ minWidth: 0 }}>
                    {review.title}
                </Link>

                <Box sx={{ textAlign: 'right', flexShrink: 0 }}>
                    <Typography variant="subtitle1" fontWeight="bold" color={`${color}.main`} lineHeight={1.2}>
                        {review.score}/10
                    </Typography>
                    <Typography variant="caption" color={`${color}.main`}>
                        {SCORE_TIER_LABELS[scoreTier(review.score)]}
                    </Typography>
                </Box>
            </Stack>

            <Stack direction="row" spacing={1} alignItems="center" sx={{ minWidth: 0 }}>
                <Avatar src={review.profilePictureUrl ?? undefined} alt={review.username} sx={{ width: 22, height: 22 }} />
                <Typography variant="body2" color="text.secondary" noWrap>
                    <Link component={RouterLink} to={profilePath} onClick={stop} underline="hover" color="inherit" fontWeight="medium">
                        {review.username}
                    </Link>
                    {' · '}{date}
                </Typography>
            </Stack>

            <Link
                component={RouterLink}
                to={reviewPath}
                onClick={stop}
                underline="none"
                color="text.primary"
                variant="body2"
                aria-label={`Read ${review.username}'s review of ${review.title}`}
                sx={{ overflow: 'hidden', textOverflow: 'ellipsis', display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflowWrap: 'anywhere' }}
            >
                {snippet(review)}
            </Link>

            <Stack direction="row" spacing={0.5} alignItems="center" sx={{ color: 'text.secondary', mt: 'auto' }}>
                <ChatBubbleOutlineIcon sx={{ fontSize: 16 }} />
                <Typography variant="caption">
                    {review.replyCount} {review.replyCount === 1 ? 'reply' : 'replies'}
                </Typography>
            </Stack>
        </Stack>
    </Card>
}
