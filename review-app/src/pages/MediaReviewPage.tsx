import { useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Box, Button, Skeleton, Stack, Tab, Tabs } from '@mui/material';
import SearchOffIcon from '@mui/icons-material/SearchOff';
import { useEffect, useState } from 'preact/hooks';
import { MediaHero } from '../components/MediaHero';
import { MediaReviews } from '../components/MediaReviews';
import { WriteEditReview } from '../components/WriteEditReview';
import { PleaseLogin } from '../components/PleaseLogin';
import { EmptyState } from '../components/StatusStates';
import { MediaDto } from '../types/types';
import { useAuth } from '../context/AuthContext';
import { mediaService } from '../services/MediaService';
import { useScreenClass } from '../theme/layout';

const TYPE_NAMES = ['movie', 'series', 'music'];

/** Whether a title (from the router state) is the one the URL names; the URL's type may be the number or its name. */
function isTitle(media: MediaDto | undefined, mediaType?: string, externalApiId?: string): media is MediaDto {
    return !!media && media.externalApiID === externalApiId
        && (mediaType === String(media.mediaType) || mediaType === TYPE_NAMES[media.mediaType]);
}

type Fetched = { key: string; media?: MediaDto; error?: string };

/**
 * One title (`/media/:mediaType/:externalApiId`, `?tab=`): the {@link MediaHero} and two tabs, Reviews
 * (`details`, the public reviews) and Your review (`review`, the form; needs a login). The title normally arrives
 * in `location.state.media` from the card that was clicked; it is used only when it is the title the URL names, so
 * moving to another title with the state of the previous one still loads the right one. Opening the URL directly
 * (or reloading) fetches it; a title that can't be loaded shows why, with a retry. The tab switch keeps the
 * router state, so it survives the change.
 */
export function MediaReviewPage() {
    const { isLoggedIn } = useAuth();
    const { mediaType, externalApiId } = useParams();
    const [searchParams, setSearchParams] = useSearchParams();
    const location = useLocation();
    const navigate = useNavigate();
    // Phones: the two tabs split the width, so both are easy to hit
    const small = useScreenClass() === 'small';

    const key = `${mediaType}/${externalApiId}`;
    const stateMedia: MediaDto | undefined = location.state?.media;
    const fromState = isTitle(stateMedia, mediaType, externalApiId);

    const [fetched, setFetched] = useState<Fetched | null>(null);
    const [attempt, setAttempt] = useState(0);

    useEffect(() => {
        if (fromState || !mediaType || !externalApiId) return;

        let current = true;
        setFetched(null);
        mediaService.getMediaDetails(mediaType, externalApiId).then(result => {
            if (current) setFetched(result.success ? { key, media: result.data } : { key, error: result.message });
        });
        return () => { current = false; };
    }, [key, fromState, attempt]);

    const media = fromState ? stateMedia : fetched?.key === key ? fetched.media : undefined;
    const error = !fromState && fetched?.key === key ? fetched.error : undefined;

    const activeTab = searchParams.get('tab') === 'review' ? 'review' : 'details';
    const openTab = (tab: string) => {
        setSearchParams(prev => {
            const next = new URLSearchParams(prev);
            next.set('tab', tab);
            return next;
        }, { state: location.state });
    };

    if (error) {
        return <EmptyState
            icon={SearchOffIcon}
            title="This title couldn't be loaded"
            description={error}
            action={<Stack direction="row" spacing={1.5} justifyContent="center">
                <Button variant="contained" onClick={() => setAttempt(n => n + 1)}>Retry</Button>
                <Button variant="outlined" onClick={() => navigate('/home')}>Go to the home page</Button>
            </Stack>}
        />
    }

    if (!media) {
        return <Box role="status" aria-busy="true" aria-label="Loading title" sx={{ display: 'flex', flexDirection: { xs: 'column', sm: 'row' }, alignItems: { xs: 'center', sm: 'stretch' }, gap: { xs: 3, md: 5 }, p: { xs: 3, md: 5 }, borderRadius: 5, bgcolor: 'surface.sunken' }}>
            <Skeleton variant="rounded" sx={{ width: { xs: 120, md: 220 }, height: { xs: 180, md: 330 }, borderRadius: 3, flexShrink: 0 }} />
            <Box sx={{ flexGrow: 1, width: '100%' }}>
                <Skeleton width="30%" />
                <Skeleton width="60%" height={64} />
                <Skeleton variant="rounded" width={180} height={40} sx={{ my: 2, borderRadius: 999 }} />
                <Skeleton /><Skeleton /><Skeleton width="80%" />
            </Box>
        </Box>
    }

    return <Box>
        <MediaHero media={media} onReview={activeTab === 'details' ? () => openTab('review') : undefined} />

        <Tabs value={activeTab} onChange={(_: Event, tab: string) => openTab(tab)} variant={small ? 'fullWidth' : 'standard'} sx={{ mb: 3, borderBottom: 1, borderColor: 'divider' }}>
            <Tab label="Reviews" value="details" />
            <Tab label="Your review" value="review" />
        </Tabs>

        {activeTab === 'details' && <MediaReviews media={media} onReview={() => openTab('review')} />}

        {activeTab === 'review' && (
            isLoggedIn
                ? <WriteEditReview media={media} />
                : <PleaseLogin message={`Join the community to log your review for ${media.title}!`} />
        )}
    </Box>
}
