import { Alert, Box, Button, CircularProgress, Paper, Skeleton, Slider, Snackbar, Stack, TextField, ToggleButton, ToggleButtonGroup, Typography } from "@mui/material";
import LockIcon from "@mui/icons-material/Lock";
import PublicIcon from "@mui/icons-material/Public";
import GroupIcon from "@mui/icons-material/Group";
import { MediaDto } from "../types/types";
import { useEffect, useState } from "preact/hooks";
import { reviewService } from "../services/ReviewService";
import { scoreColor } from "../utils/score";
import { ScoreBadge } from "./ScoreBadge";
import { LoadError } from "./StatusStates";
import { useScreenClass } from "../theme/layout";

type WriteEditReviewProps = {
    media: MediaDto;
};

const MAX_REVIEW = 500;
const MAX_PROS_CONS = 250;

const SCORE_MARKS = Array.from({ length: 10 }, (_, i) => ({ value: i + 1, label: i === 0 || i === 4 || i === 9 ? String(i + 1) : undefined }));

/** The visibility levels as the API numbers them, with what each one means for the reader. */
const VISIBILITY = [
    { value: 1, label: 'Public', icon: <PublicIcon fontSize="small" />, hint: 'Anyone can read it, and it counts toward the title\'s score.' },
    { value: 2, label: 'Followers only', icon: <GroupIcon fontSize="small" />, hint: 'Only the people who follow you can read it.' },
    { value: 0, label: 'Private', icon: <LockIcon fontSize="small" />, hint: 'Only you can read it. Private reviews can\'t be replied to.' },
];

/** The outcome of the last save; it stays set while the snackbar closes, so the closing toast keeps its text. */
type Toast = { message: string; severity: 'success' | 'error'; open: boolean };

/** A character counter for a field's helper text, right-aligned. */
function counter(length: number, max: number) {
    return <Box component="span" sx={{ display: 'block', textAlign: 'right' }}>{length} / {max}</Box>;
}

/**
 * The review form of a title. It first asks the API whether the user already reviewed the title: the form then
 * starts in edit mode with that review, otherwise in create mode (a failed check shows the error with a retry
 * instead of a form, which could create a second review). A title has at most one review per user. Every save
 * reports its own outcome: a successful create turns the form into edit mode, a failed one stays a create, and
 * a failed update says why. Length limits are checked here (500 characters for the text, 250 each for pros and
 * cons) so Save is disabled early; the API validates again. New reviews default to public with a score of 5.
 */
export function WriteEditReview({ media }: WriteEditReviewProps) {
    const small = useScreenClass() === 'small';
    const [checking, setChecking] = useState(true);
    const [checkError, setCheckError] = useState('');
    const [attempt, setAttempt] = useState(0);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isEditing, setIsEditing] = useState(false);
    const [toast, setToast] = useState<Toast>({ message: '', severity: 'success', open: false });

    const [score, setScore] = useState<number>(5);
    const [reviewText, setReviewText] = useState('');
    const [pros, setPros] = useState('');
    const [cons, setCons] = useState('');
    const [visibility, setVisibility] = useState(1);

    const isReviewOver = reviewText.length > MAX_REVIEW;
    const isProsOver = pros.length > MAX_PROS_CONS;
    const isConsOver = cons.length > MAX_PROS_CONS;
    const hasErrors = isReviewOver || isProsOver || isConsOver;

    useEffect(() => {
        let current = true;

        const checkExistingReview = async () => {
            setChecking(true);
            setCheckError('');

            const result = await reviewService.checkIfUserReviewedMedia(media.externalApiID, media.mediaType);
            if (!current) return;

            if (!result.success) {
                setCheckError(result.message || 'Could not check for your review.');
            } else if (result.data.hasReviewed && result.data.reviewData) {
                const existing = result.data.reviewData;
                setIsEditing(true);
                setScore(existing.score);
                setReviewText(existing.reviewText || '');
                setPros(existing.pros || '');
                setCons(existing.cons || '');
                setVisibility(existing.visibilityLevel);
            }

            setChecking(false);
        };

        checkExistingReview();
        return () => { current = false; };
    }, [media, attempt]);

    const handleSubmit = async (event: Event) => {
        event.preventDefault();
        if (isSubmitting || hasErrors) return;
        setIsSubmitting(true);

        const payload = {
            mediaDto: media,
            reviewDto: { score, reviewText, pros, cons, visibilityLevel: visibility }
        };

        const result = isEditing ? await reviewService.editReview(payload) : await reviewService.createReview(payload);

        if (result.success) {
            setToast({ message: result.data?.message || 'Review saved.', severity: 'success', open: true });
            // The review exists now, so the next save edits it
            setIsEditing(true);
        } else {
            setToast({ message: result.message || 'Could not save your review.', severity: 'error', open: true });
        }

        setIsSubmitting(false);
    };

    const closeToast = () => setToast(prev => ({ ...prev, open: false }));

    if (checking) {
        return <Box role="status" aria-busy="true" aria-label="Loading your review" sx={{ maxWidth: 820 }}>
            <Skeleton variant="rounded" height={420} sx={{ borderRadius: '20px' }} />
        </Box>
    }

    if (checkError)
        return <Box sx={{ maxWidth: 820 }}><LoadError message={checkError} onRetry={() => setAttempt(n => n + 1)} /></Box>;

    const selectedVisibility = VISIBILITY.find(v => v.value === visibility) ?? VISIBILITY[0];

    return <Paper component="form" variant="outlined" onSubmit={handleSubmit} sx={{ maxWidth: 820, p: { xs: 2.5, md: 4 }, borderRadius: '20px' }}>
        <Typography variant="h4" component="h2">
            {isEditing ? 'Edit your review' : 'Write your review'}
        </Typography>
        <Typography color="text.secondary" sx={{ mt: 0.5 }}>
            {isEditing ? `You reviewed ${media.title}. Change anything and update it.` : `What did you think of ${media.title}?`}
        </Typography>

        <Stack spacing={3.5} sx={{ mt: 3.5 }}>
            <Box>
                <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 1 }}>
                    <Typography id="review-score-label" variant="subtitle1">Your score</Typography>
                    <ScoreBadge score={score} size="large" />
                </Stack>
                <Slider
                    value={score}
                    onChange={(_, val) => setScore(val as number)}
                    step={0.5} min={1} max={10} marks={SCORE_MARKS}
                    valueLabelDisplay="auto"
                    color={scoreColor(score)}
                    aria-labelledby="review-score-label"
                />
            </Box>

            <TextField
                label="What did you think?"
                multiline minRows={6}
                value={reviewText}
                onChange={e => setReviewText(e.currentTarget.value)}
                fullWidth
                placeholder="The story, the acting, the sound... anything worth sharing."
                error={isReviewOver}
                helperText={counter(reviewText.length, MAX_REVIEW)}
            />

            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', sm: 'repeat(2, minmax(0, 1fr))' }, gap: 2.5 }}>
                <TextField
                    label="Pros"
                    multiline minRows={2}
                    value={pros}
                    onChange={e => setPros(e.currentTarget.value)}
                    fullWidth
                    error={isProsOver}
                    helperText={counter(pros.length, MAX_PROS_CONS)}
                />
                <TextField
                    label="Cons"
                    multiline minRows={2}
                    value={cons}
                    onChange={e => setCons(e.currentTarget.value)}
                    fullWidth
                    error={isConsOver}
                    helperText={counter(cons.length, MAX_PROS_CONS)}
                />
            </Box>

            <Box>
                <Typography id="review-visibility-label" variant="subtitle1" sx={{ mb: 1 }}>Who can read it</Typography>
                <ToggleButtonGroup
                    exclusive
                    color="primary"
                    value={visibility}
                    onChange={(_: Event, value: number | null) => value !== null && setVisibility(value)}
                    aria-labelledby="review-visibility-label"
                    // Phones: one option per row, a wrapped row of joined buttons would break their borders
                    orientation={small ? 'vertical' : 'horizontal'}
                    fullWidth={small}
                    sx={{ flexWrap: 'wrap', '& .MuiToggleButton-root': small ? { justifyContent: 'flex-start' } : {} }}
                >
                    {VISIBILITY.map(v => (
                        <ToggleButton key={v.value} value={v.value} sx={{ gap: 0.75, px: 2 }}>{v.icon}{v.label}</ToggleButton>
                    ))}
                </ToggleButtonGroup>
                <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>{selectedVisibility.hint}</Typography>
            </Box>

            <Box sx={{ display: 'flex', justifyContent: 'flex-end' }}>
                <Button type="submit" variant="contained" size="large" disabled={isSubmitting || hasErrors} sx={{ minWidth: 180, width: { xs: '100%', sm: 'auto' } }}>
                    {isSubmitting ? <CircularProgress size={24} color="inherit" aria-label="Saving" /> : (isEditing ? 'Update review' : 'Save review')}
                </Button>
            </Box>
        </Stack>

        <Snackbar open={toast.open} autoHideDuration={4000} onClose={closeToast} anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}>
            <Alert severity={toast.severity} variant="filled" onClose={closeToast} sx={{ width: '100%' }}>
                {toast.message}
            </Alert>
        </Snackbar>
    </Paper>
}
