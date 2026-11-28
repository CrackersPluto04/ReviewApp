import { useEffect, useState } from "preact/hooks";
import { Alert, Avatar, Box, Button, Link, Skeleton, Stack, Typography } from "@mui/material";
import SearchOffIcon from "@mui/icons-material/SearchOff";
import { Link as RouterLink, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { reviewService } from "../services/ReviewService";
import { reviewReplyService } from "../services/ReviewReplyService";
import { ReviewCard } from "../components/ReviewCard";
import { ReplyFocus } from "../components/ReplyThread";
import { EmptyState } from "../components/StatusStates";

/**
 * A single review on its own URL (`/review/:reviewId`), the shareable link and the target of reply notifications.
 * `?reply=<id>` opens the thread at that reply: the review and the reply context are fetched together and passed
 * down as a `replyFocus`, which `ReviewCard` hands to the thread to seed, expand, scroll to and highlight it.
 *
 * A review that does not exist and one hidden from the viewer look the same (404) on purpose, so the page shows
 * one message for both. A missing reply, or one that belongs to another review, only shows a notice above the review.
 */
export function ReviewPage() {
    const { reviewId } = useParams();
    const [searchParams] = useSearchParams();
    const navigate = useNavigate();

    const id = Number.parseInt(reviewId ?? '', 10);
    const replyParam = searchParams.get('reply') ?? '';
    const replyId = Number.parseInt(replyParam, 10);

    const [review, setReview] = useState<any>(null);
    const [replyFocus, setReplyFocus] = useState<ReplyFocus>();
    const [replyMissing, setReplyMissing] = useState(false);
    const [loading, setLoading] = useState(true);
    const [errorMessage, setErrorMessage] = useState('');

    useEffect(() => {
        const load = async () => {
            setLoading(true);
            setErrorMessage('');
            setReview(null);
            setReplyFocus(undefined);
            setReplyMissing(false);

            if (Number.isNaN(id)) {
                setErrorMessage("This review doesn't exist or isn't visible to you.");
                setLoading(false);
                return;
            }

            const [reviewResult, replyResult] = await Promise.all([
                reviewService.getReview(id),
                Number.isNaN(replyId) ? Promise.resolve(null) : reviewReplyService.getReplyContext(replyId)
            ]);

            if (!reviewResult.success) {
                setErrorMessage(reviewResult.notFound
                    ? "This review doesn't exist or isn't visible to you."
                    : reviewResult.message ?? 'Something went wrong.');
                setLoading(false);
                return;
            }

            setReview(reviewResult.data);

            if (replyResult) {
                if (replyResult.success && replyResult.data?.reviewID === id)
                    setReplyFocus({ reply: replyResult.data.reply, parentReply: replyResult.data.parentReply });
                else
                    setReplyMissing(true);
            }

            setLoading(false);
        };

        load();
        // The raw URL strings, not the parsed ids: a missing id parses to NaN, and Preact compares dependencies
        // with !==, so a NaN dependency would rerun the load on every render (W12)
    }, [reviewId, replyParam]);

    const handleDelete = async (deletedId: number) => {
        if (!globalThis.confirm("Are you sure you want to delete this review? This cannot be undone!")) return;

        const result = await reviewService.deleteReview(deletedId);
        if (result.success)
            navigate(`/profile/${encodeURIComponent(review.username)}/reviews`, { replace: true });
        else
            alert(result.message || "Failed to delete review.");
    };

    if (loading) {
        return <Box role="status" aria-busy="true" aria-label="Loading review" sx={{ maxWidth: 900, mx: 'auto' }}>
            <Stack direction="row" spacing={1.5} alignItems="center" sx={{ mb: 3 }}>
                <Skeleton variant="circular" width={48} height={48} />
                <Skeleton width={240} height={44} />
            </Stack>
            <Skeleton variant="rounded" height={220} sx={{ borderRadius: '14px' }} />
        </Box>
    }

    if (errorMessage || !review) {
        return <EmptyState
            icon={SearchOffIcon}
            title="Review not available"
            description={errorMessage}
            action={<Button variant="outlined" onClick={() => navigate('/home')}>Go to the home page</Button>}
        />
    }

    const profilePath = `/profile/${encodeURIComponent(review.username)}`;

    return <Box sx={{ maxWidth: 900, mx: 'auto' }}>
        <Stack direction="row" spacing={1.5} alignItems="center" sx={{ mb: 3 }}>
            {/* The name is the same link, so the avatar is skipped by the keyboard and screen readers */}
            <Box component={RouterLink} to={profilePath} tabIndex={-1} aria-hidden sx={{ lineHeight: 0 }}>
                <Avatar src={review.profilePictureUrl} alt="" sx={{ width: 48, height: 48 }} />
            </Box>
            <Typography variant="h4" component="h1">
                <Link component={RouterLink} to={profilePath} color="inherit" underline="hover">{review.username}</Link>'s review
            </Typography>
        </Stack>

        {replyMissing && (
            <Alert severity="info" sx={{ mb: 2 }}>
                The reply you were looking for was deleted or is no longer available.
            </Alert>
        )}

        <ReviewCard rev={review} mode="profile" onDelete={handleDelete} replyFocus={replyFocus} />
    </Box>
}
