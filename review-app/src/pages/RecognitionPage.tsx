import { useEffect, useRef, useState } from "preact/hooks";
import { Alert, Box, Button, Chip, CircularProgress, List, ListItem, ListItemIcon, ListItemText, Stack, Typography } from "@mui/material";
import { alpha } from "@mui/material/styles";
import LightbulbOutlinedIcon from "@mui/icons-material/LightbulbOutlined";
import CameraAltIcon from "@mui/icons-material/CameraAlt";
import PhotoLibraryIcon from "@mui/icons-material/PhotoLibrary";
import ReplayIcon from "@mui/icons-material/Replay";
import { useAuth } from "../context/AuthContext";
import { PleaseLogin } from "../components/PleaseLogin";
import { PremiumUpsell } from "../components/PremiumUpsell";
import { MediaGrid } from "../components/MediaGrid";
import { CameraCapture } from "../components/CameraCapture";
import { recognitionService } from "../services/RecognitionService";
import { downscaleToJpeg } from "../utils/image";
import { allowanceText, emptyResultMessage, formatResetTime, itemKey, mergeItems, RECOGNITION_TIPS, tierLabel } from "../utils/recognition";
import { RecognitionAllowanceDto, RecognitionResponseDto, RecognizedMediaDto, RecognitionTier } from "../types/types";

const NOTICE_KEY = 'recognitionNoticeDismissed';

type Source = 'camera' | 'file';

/** Where the page is in the flow. The photo and its object URL travel with the steps that show them. */
type Step =
    | { kind: 'start' }
    | { kind: 'camera' }
    | { kind: 'preview', photo: Blob, url: string, source: Source }
    | { kind: 'progress', photo: Blob, url: string, source: Source }
    | { kind: 'result', response: RecognitionResponseDto };

/** Splits the ranked suggestions into runs of the same tier, closest first, one section each. */
function groupByTier(items: RecognizedMediaDto[]): { tier: RecognitionTier; items: RecognizedMediaDto[] }[] {
    const groups: { tier: RecognitionTier; items: RecognizedMediaDto[] }[] = [];
    for (const item of items) {
        const last = groups[groups.length - 1];
        if (last && last.tier === item.tier) last.items.push(item);
        else groups.push({ tier: item.tier, items: [item] });
    }
    return groups;
}

// localStorage can throw (private windows, blocked site data); the notice then just shows every time
function readNoticeDismissed(): boolean {
    try {
        return localStorage.getItem(NOTICE_KEY) === 'true';
    } catch {
        return false;
    }
}

/**
 * Camera recognition, a Premium feature (`/recognize`): take or pick a photo of something movie, series or music
 * related and get a list of related titles, closest first, 10 at first and 5 more per "Show more".
 *
 * The page loads the allowance first and picks its state from it: the upsell (Free), "temporarily unavailable"
 * (switched off) or the flow `start -> camera -> preview -> progress -> result`. Photos are downscaled in the
 * browser and are never stored. A running recognition can be cancelled, and leaving the page or switching
 * user aborts it, so a result is never shown to the wrong account. A 402 turns the page into its Free state
 * while keeping a list that is already shown; the upsell dialog opens by itself (see `PremiumUpsellContext`).
 */
export function RecognitionPage() {
    const { user, isLoggedIn, isLoading } = useAuth();

    const [allowance, setAllowance] = useState<RecognitionAllowanceDto>();
    const [allowanceError, setAllowanceError] = useState('');
    const [step, setStep] = useState<Step>({ kind: 'start' });
    const [error, setError] = useState('');
    const [cameraMessage, setCameraMessage] = useState('');
    const [noticeDismissed, setNoticeDismissed] = useState(readNoticeDismissed);

    // The result list and its paging
    const [items, setItems] = useState<RecognizedMediaDto[]>([]);
    const [hasMore, setHasMore] = useState(false);
    const [nextOffset, setNextOffset] = useState(0);
    const [loadingMore, setLoadingMore] = useState(false);
    const [moreError, setMoreError] = useState('');

    const fileInputRef = useRef<HTMLInputElement>(null);
    const abortRef = useRef<AbortController | null>(null);

    const loadAllowance = async () => {
        setAllowanceError('');
        const result = await recognitionService.getAllowance();
        if (result.success) setAllowance(result.data);
        else setAllowanceError(result.message);
    };

    // A different (or no) user never sees the previous one's photo or results
    useEffect(() => {
        abortRef.current?.abort();
        setStep({ kind: 'start' });
        setItems([]);
        setError('');
        setAllowance(undefined);
        if (isLoggedIn) loadAllowance();
    }, [user?.id]);

    // The photo's preview URL lives as long as the photo is on screen
    const photoUrl = step.kind === 'preview' || step.kind === 'progress' ? step.url : undefined;
    useEffect(() => () => { if (photoUrl) URL.revokeObjectURL(photoUrl); }, [photoUrl]);

    // Leaving the page stops waiting for a running recognition
    useEffect(() => () => abortRef.current?.abort(), []);

    const showPreview = (photo: Blob, source: Source) => {
        setError('');
        setStep({ kind: 'preview', photo, url: URL.createObjectURL(photo), source });
    };

    const handleFileChosen = async (event: Event) => {
        const input = event.currentTarget as HTMLInputElement;
        const file = input.files?.[0];
        input.value = ''; // choosing the same file again still fires a change
        if (!file) return;

        try {
            showPreview(await downscaleToJpeg(file), 'file');
        } catch {
            setError("This file couldn't be read as an image. Choose a JPEG or PNG photo.");
            setStep({ kind: 'start' });
        }
    };

    const handleRetake = () => {
        setError('');
        setStep(step.kind === 'preview' && step.source === 'camera' && !cameraMessage ? { kind: 'camera' } : { kind: 'start' });
    };

    const handleUsePhoto = async () => {
        if (step.kind !== 'preview') return;
        const current = step;
        const controller = new AbortController();
        abortRef.current = controller;
        setError('');
        setStep({ ...current, kind: 'progress' });

        const result = await recognitionService.recognize(current.photo, controller.signal);
        if (controller.signal.aborted)
            return;
        abortRef.current = null;

        if (result.success) {
            const response = result.data;
            setAllowance(response.allowance);
            setItems(response.items);
            setHasMore(response.hasMore);
            setNextOffset(response.nextOffset);
            setMoreError('');
            setStep({ kind: 'result', response });
            return;
        }

        if (result.status === 402) {
            // The upsell dialog opens by itself; the page shows the Free state
            setAllowance(a => a && { ...a, premium: false });
            setStep({ kind: 'start' });
            return;
        }

        if (result.code === 'daily_limit')
            setAllowance(a => a && { ...a, remaining: 0, resetsAt: result.resetsAt ?? a.resetsAt });

        setError(result.message);
        setStep(current);
    };

    const handleCancel = () => {
        abortRef.current?.abort();
        abortRef.current = null;
        if (step.kind === 'progress')
            setStep({ ...step, kind: 'preview' });
    };

    const handleShowMore = async () => {
        if (step.kind !== 'result' || !step.response.recognitionId) return;
        setLoadingMore(true);
        setMoreError('');

        const result = await recognitionService.getItems(step.response.recognitionId, nextOffset);
        setLoadingMore(false);

        if (result.success) {
            setItems(current => mergeItems(current, result.data.items));
            setHasMore(result.data.hasMore);
            setNextOffset(result.data.nextOffset);
            return;
        }

        // 402: the upsell opens by itself, the list stays
        if (result.status === 402) return;
        if (result.code === 'not_found') {
            setHasMore(false);
            setMoreError('These suggestions have expired. Take a new photo to see more.');
            return;
        }
        setMoreError(result.message);
    };

    const handleDismissNotice = () => {
        setNoticeDismissed(true);
        try {
            localStorage.setItem(NOTICE_KEY, 'true');
        } catch {
            // Only a convenience: the notice simply shows again next time
        }
    };

    if (isLoading)
        return <Box display="flex" justifyContent="center" py={6}><CircularProgress /></Box>;

    if (!isLoggedIn)
        return <PleaseLogin message="Log in to use camera recognition." />;

    const header = <Box component="section" sx={{ textAlign: 'center', py: { xs: 3, md: 5 }, px: 2, borderRadius: 5, bgcolor: 'surface.sunken', border: 1, borderColor: 'surface.border' }}>
        <Box sx={theme => ({ width: 64, height: 64, mx: 'auto', mb: 1.5, borderRadius: '50%', display: 'grid', placeItems: 'center', color: 'primary.main', bgcolor: alpha(theme.palette.primary.main, 0.12) })}>
            <CameraAltIcon sx={{ fontSize: 34 }} />
        </Box>
        <Typography variant="h2" component="h1" sx={{ fontSize: { xs: '2.25rem', md: '3rem' } }}>Camera recognition</Typography>
        <Typography color="text.secondary" sx={{ mt: 1, maxWidth: 620, mx: 'auto' }}>
            Take a photo of a figure, poster, album cover or other collectible, and find the movies, series and music it relates to.
        </Typography>
    </Box>;

    if (allowanceError)
        return <Stack spacing={3} sx={{ maxWidth: 1040, mx: 'auto' }}>
            {header}
            <Alert severity="error" action={<Button color="inherit" onClick={loadAllowance}>Retry</Button>}>{allowanceError}</Alert>
        </Stack>;

    if (!allowance)
        return <Box display="flex" justifyContent="center" py={6}><CircularProgress aria-label="Loading" /></Box>;

    if (!allowance.enabled)
        return <Stack spacing={3} sx={{ maxWidth: 1040, mx: 'auto' }}>
            {header}
            <Alert severity="info">Camera recognition is temporarily unavailable. Please check back later.</Alert>
        </Stack>;

    if (!allowance.premium)
        return <Stack spacing={3} sx={{ maxWidth: 1040, mx: 'auto' }}>
            {header}
            <PremiumUpsell title="Camera recognition is a Premium feature"
                message="Subscribe to Premium to recognise figures, posters, covers and collectibles with your camera." />
        </Stack>;

    const outOfRecognitions = allowance.remaining === 0;

    return <Stack spacing={3} sx={{ maxWidth: 1040, mx: 'auto' }}>
        {header}

        <Box display="flex" justifyContent="center">
            <Chip label={allowanceText(allowance.remaining, allowance.limit)} color={outOfRecognitions ? 'warning' : 'default'} />
        </Box>

        {!noticeDismissed && (step.kind === 'start' || step.kind === 'camera') && (
            <Alert severity="info" onClose={handleDismissNotice}>
                Your photo is sent to an external AI service (Google Gemini) for analysis. It is not stored, and it is only used for this recognition.
            </Alert>
        )}

        {/* Progress and errors are announced to screen readers */}
        <Box aria-live="polite">
            {error && <Alert severity="error">{error}</Alert>}
            {step.kind === 'progress' && <Typography textAlign="center">Recognising your photo...</Typography>}
        </Box>

        <input ref={fileInputRef} type="file" accept="image/*" hidden onChange={handleFileChosen} data-testid="photo-input" />

        {step.kind === 'start' && (
            outOfRecognitions
                ? <Alert severity="warning">
                    You have used all your recognitions for today. They reset at {formatResetTime(allowance.resetsAt)}.
                </Alert>
                : <Stack spacing={2} alignItems="center">
                    {cameraMessage && <Alert severity="info">{cameraMessage}</Alert>}
                    <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                        {!cameraMessage && <Button variant="contained" size="large" startIcon={<CameraAltIcon />} onClick={() => setStep({ kind: 'camera' })}>
                            Take a photo
                        </Button>}
                        <Button variant={cameraMessage ? 'contained' : 'outlined'} size="large" startIcon={<PhotoLibraryIcon />}
                            onClick={() => fileInputRef.current?.click()}>
                            Choose a photo
                        </Button>
                    </Stack>
                    <Tips />
                </Stack>
        )}

        {step.kind === 'camera' && <Stack spacing={2} alignItems="center">
            <CameraCapture
                onCapture={photo => showPreview(photo, 'camera')}
                onUnavailable={reason => {
                    setCameraMessage(reason);
                    setStep({ kind: 'start' });
                }}
            />
            <Button onClick={() => setStep({ kind: 'start' })}>Back</Button>
        </Stack>}

        {(step.kind === 'preview' || step.kind === 'progress') && <Stack spacing={2} alignItems="center">
            <Box sx={{ position: 'relative', lineHeight: 0, borderRadius: 4, overflow: 'hidden', boxShadow: 8, maxWidth: '100%' }}>
                <Box component="img" src={step.url} alt="Your photo"
                    sx={{ maxWidth: '100%', maxHeight: 480, filter: step.kind === 'progress' ? 'blur(2px) saturate(0.7)' : 'none', transition: 'filter 0.3s' }} />
                {step.kind === 'progress' && (
                    <Box sx={theme => ({ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 1.5, bgcolor: alpha(theme.palette.surface.paper, 0.55) })}>
                        <CircularProgress aria-label="Recognising" />
                    </Box>
                )}
            </Box>
            {step.kind === 'preview'
                ? <Stack direction={{ xs: 'column', sm: 'row' }} spacing={{ xs: 1.5, sm: 2 }} sx={{ width: { xs: '100%', sm: 'auto' } }}>
                    <Button variant="contained" size="large" onClick={handleUsePhoto} disabled={outOfRecognitions}>
                        Use photo
                    </Button>
                    <Button variant="outlined" size="large" onClick={handleRetake}>
                        Retake
                    </Button>
                </Stack>
                : <Button onClick={handleCancel}>Cancel</Button>}
        </Stack>}

        {step.kind === 'result' && <Stack spacing={2}>
            <Alert severity={step.response.outcome === 'recognised' ? 'success' : 'info'} icon={false}>
                <Typography fontWeight="bold">{step.response.summary}</Typography>
            </Alert>

            {step.response.incomplete && (
                <Alert severity="warning">Some movie, series or music sources didn't answer, so the list may be incomplete.</Alert>
            )}

            {items.length === 0
                ? <Stack spacing={1}>
                    <Typography>{emptyResultMessage(step.response.outcome)}</Typography>
                    <Tips />
                </Stack>
                : <Stack spacing={4}>
                    {/* One section per tier, closest first, as the list is ranked */}
                    {groupByTier(items).map(group => <Box component="section" key={itemKey(group.items[0])}>
                        <Typography variant="h5" component="h2" sx={{ mb: 1.5 }}>{tierLabel(group.tier)}</Typography>
                        <MediaGrid items={group.items.map(item => item.media)} label={tierLabel(group.tier)} />
                    </Box>)}
                </Stack>}

            {moreError && <Alert severity="error" action={hasMore && <Button color="inherit" onClick={handleShowMore}>Retry</Button>}>{moreError}</Alert>}

            {items.length > 0 && (hasMore
                ? !moreError && <Box display="flex" justifyContent="center">
                    <Button variant="outlined" onClick={handleShowMore} disabled={loadingMore}
                        startIcon={loadingMore ? <CircularProgress size={18} /> : undefined}>
                        Show more
                    </Button>
                </Box>
                : !moreError && <Typography textAlign="center" color="text.secondary">That's everything we found.</Typography>)}

            <Box display="flex" justifyContent="center" sx={{ pt: 2 }}>
                <Button variant="contained" size="large" startIcon={<ReplayIcon />} onClick={() => setStep({ kind: 'start' })}>
                    Try another photo
                </Button>
            </Box>
        </Stack>}
    </Stack>;
}

/** The photo tips on a recessed panel, shown on the start step and next to an empty result. */
function Tips() {
    return <Box sx={{ p: 2.5, borderRadius: 3, bgcolor: 'surface.sunken', border: 1, borderColor: 'surface.border', maxWidth: 560, width: '100%' }}>
        <Typography variant="subtitle2" sx={{ display: 'flex', alignItems: 'center', gap: 0.75, mb: 0.5 }}>
            <LightbulbOutlinedIcon fontSize="small" color="warning" /> Tips for a good result
        </Typography>
        <List dense disablePadding>
            {RECOGNITION_TIPS.map(tip => <ListItem key={tip} disableGutters sx={{ py: 0.25 }}>
                <ListItemIcon sx={{ minWidth: 20, color: 'text.secondary' }}>•</ListItemIcon>
                <ListItemText primary={tip} />
            </ListItem>)}
        </List>
    </Box>;
}
