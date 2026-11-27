import { Card, CardMedia, CardContent, Typography, Box, IconButton, Divider, CircularProgress, Tooltip, Menu, MenuItem, Alert, Snackbar, Chip, Skeleton } from '@mui/material';
import DeleteIcon from '@mui/icons-material/Delete';
import PlaylistAddIcon from '@mui/icons-material/PlaylistAdd';
import FavoriteBorderIcon from '@mui/icons-material/FavoriteBorder';
import { CollectionDto, MediaDto } from '../types/types';
import { Link as RouterLink, useNavigate } from 'react-router-dom';
import { useRef, useState } from 'preact/compat';
import { useAuth } from '../context/AuthContext';
import { userService } from '../services/UserService';
import { collectionService } from '../services/CollectionService';
import { useMediaStats } from '../hooks/useMediaStats';
import { useInView } from '../hooks/useInView';
import { scoreColor } from '../utils/score';

type MediaCardProps = {
    media: MediaDto;
    /** Set when the card is shown inside a collection; together with `isOwner` and `onRemove` it swaps the add buttons for a remove button. */
    collectionId?: number;
    /** Removes the title from the collection. */
    onRemove?: (mediaType: number, externalApiId: string) => void;
    isOwner?: boolean;
    /** A short label next to the year, e.g. how a recognition suggestion relates to the photo. */
    badge?: string;
    /**
     * `row` (default): a wide card with the overview and a score column, for lists. `poster`: a narrow tile led by
     * the poster, with the title, year and a score chip, for sliding rows and grids.
     */
    variant?: 'row' | 'poster';
}

/**
 * A title as a card: poster, title, release date, a short overview (the artists for music; `row` only) and the
 * community average score and review count. Each card loads its score for itself once it is on screen, through
 * the shared request limit of {@link useMediaStats}. Clicking it opens the media page and passes the title
 * along, so that page needs no extra request. Logged-in users get "Add to collection" (a menu of their own
 * collections, loaded on first open) and "Add to Favourites" (the default collection) buttons.
 */
export function MediaCard({ media, collectionId, onRemove, isOwner, badge, variant = 'row' }: MediaCardProps) {
    const navigate = useNavigate();
    const { user, isLoggedIn } = useAuth();

    const cardRef = useRef<HTMLDivElement>(null);
    const visible = useInView(cardRef);
    const { stats, loading, error: errorMessage } = useMediaStats(media.externalApiID, media.mediaType, visible);

    const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
    const [collections, setCollections] = useState<CollectionDto[]>([]);
    const [isMenuLoading, setIsMenuLoading] = useState(false);

    const [toast, setToast] = useState(
        {
            open: false,
            message: '',
            severity: 'success' as 'success' | 'error'
        });

    const mediaPath = `/media/${media.mediaType}/${media.externalApiID}`;

    const handleCardClick = () => {
        navigate(mediaPath, { state: { media } })
    }

    const showToast = (message: string, severity: 'success' | 'error') => {
        setToast({ open: true, message, severity });
    };

    const handleOpenMenu = async (event: any) => {
        setAnchorEl(event.currentTarget);

        if (collections.length === 0 && user?.username) {
            setIsMenuLoading(true);

            const result = await userService.getUserCollections(user.username);
            if (result.success)
                setCollections(result.data);

            setIsMenuLoading(false);
        }
    };

    const handleCloseMenu = () => setAnchorEl(null);

    const handleAddToCollection = async (targetCollectionId: number) => {
        handleCloseMenu();

        const result = await collectionService.addMediaToCollection(targetCollectionId, media.mediaType, media.externalApiID);
        if (result.success) {
            showToast(`Added to collection!`, 'success');
        } else {
            showToast(result.message, 'error');
        }
    };

    const handleAddToFavorites = async () => {
        if (!user?.username) return;

        // The collections are loaded once, by whichever button is used first
        let collectionsToSearch = collections;
        if (collectionsToSearch.length === 0) {
            const result = await userService.getUserCollections(user.username);
            if (result.success) {
                collectionsToSearch = result.data;
                setCollections(result.data);
            }
        }

        const favCollection = collectionsToSearch.find(c => c.isDefault);

        if (!favCollection) {
            showToast("Could not find your Favourites collection.", 'error');
            return;
        }

        const result = await collectionService.addMediaToCollection(favCollection.id, media.mediaType, media.externalApiID);
        if (result.success)
            showToast(`Added to Favourites!`, 'success');
        else
            showToast(result.message, 'error');
    };

    const actions = isLoggedIn && (
        <Box sx={{ display: 'flex', gap: variant === 'poster' ? 0.5 : 1 }}>
            {collectionId && isOwner && onRemove ? (
                <Tooltip title="Remove from Collection">
                    <IconButton size="small" color="error" onClick={() => onRemove(media.mediaType, media.externalApiID)}>
                        <DeleteIcon />
                    </IconButton>
                </Tooltip>
            ) : (
                <>
                    <Tooltip title="Add to Collection">
                        <IconButton size="small" color="primary" onClick={handleOpenMenu}>
                            <PlaylistAddIcon />
                        </IconButton>
                    </Tooltip>

                    <Tooltip title="Add to Favorites">
                        <IconButton size="small" color="error" onClick={handleAddToFavorites}>
                            <FavoriteBorderIcon />
                        </IconButton>
                    </Tooltip>
                </>
            )}
        </Box>
    );

    const card = variant === 'poster' ? (
        <Card
            ref={cardRef}
            sx={{
                height: '100%', display: 'flex', flexDirection: 'column', borderRadius: 3,
                transition: 'transform 0.2s ease, box-shadow 0.2s ease',
                '&:hover, &:focus-within': { transform: 'translateY(-4px)', boxShadow: 6 },
            }}
        >
            {/* A real link, so keyboard, middle click and "open in new tab" work */}
            <Box component={RouterLink} to={mediaPath} state={{ media }} sx={{ color: 'inherit', textDecoration: 'none', display: 'block' }}>
                <Box sx={{ position: 'relative' }}>
                    <CardMedia
                        component="img"
                        image={media.posterUrl || 'https://placehold.co/300x450?text=No+Poster'}
                        alt={media.title}
                        draggable={false}
                        // Music covers are square; movie and series posters are 2:3
                        sx={{ aspectRatio: media.mediaType === 2 ? '1 / 1' : '2 / 3', objectFit: 'cover', width: '100%' }}
                    />

                    <Box sx={{ position: 'absolute', top: 8, right: 8 }}>
                        {loading ? (
                            <Skeleton variant="rounded" width={44} height={24} aria-label="Loading score" />
                        ) : !errorMessage && (
                            <Chip
                                size="small"
                                label={stats.reviewCount > 0 ? stats.averageScore : '--'}
                                color={stats.reviewCount > 0 ? scoreColor(stats.averageScore) : 'default'}
                                aria-label={stats.reviewCount > 0 ? `Average score ${stats.averageScore} of 10 from ${stats.reviewCount} ${stats.reviewCount === 1 ? 'review' : 'reviews'}` : 'No reviews yet'}
                                sx={{ fontWeight: 'bold', bgcolor: stats.reviewCount > 0 ? undefined : 'background.paper' }}
                            />
                        )}
                    </Box>
                </Box>

                <Box sx={{ px: 1.5, pt: 1.25 }}>
                    <Typography variant="subtitle2" fontWeight="bold" sx={{ overflow: 'hidden', textOverflow: 'ellipsis', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', lineHeight: 1.3 }}>
                        {media.title}
                    </Typography>
                </Box>
            </Box>

            <Box sx={{ px: 1.5, pb: 1, mt: 'auto', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1, minHeight: 40 }}>
                <Typography variant="caption" color="text.secondary" noWrap>
                    {media.mediaType === 2 ? (media.creator || 'Unknown Creator') : (media.releaseDate?.slice(0, 4) || 'Unknown Year')}
                </Typography>
                {badge && <Chip label={badge} size="small" color="primary" variant="outlined" />}
                {actions}
            </Box>
        </Card>
    ) : (
        <Card
            ref={cardRef}
            sx={{
                display: 'flex', height: 200, mb: 2,
                borderRadius: 5, border: '3px solid', borderColor: 'grey.300', boxShadow: 5,
                transition: 'transform 0.2s ease-in-out, box-shadow 0.2s ease-in-out',
                '&:hover': {
                    transform: 'scale(1.02)',
                    boxShadow: 8,
                }
            }}>
            <CardMedia
                component="img"
                onClick={handleCardClick}
                sx={{ width: 150, minWidth: 150, flexShrink: 0, objectFit: 'cover', cursor: 'pointer' }}
                image={media.posterUrl || 'https://placehold.co/140x200?text=No+Poster'}
                alt={media.title}
            />

            <CardContent sx={{ m: 1, flexGrow: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', overflow: 'hidden' }}>
                <Box sx={{ my: 0.5 }}>
                    <Typography variant="h5" fontWeight="bold" noWrap onClick={handleCardClick} sx={{ cursor: 'pointer' }}>
                        {media.title}
                    </Typography>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <Typography variant="body2" color="text.secondary">
                            {media.releaseDate ? media.releaseDate : 'Unknown Year'}
                        </Typography>
                        {badge && <Chip label={badge} size="small" color="primary" variant="outlined" />}
                    </Box>
                </Box>

                <Typography variant="body2" sx={{ mb: 1, overflow: 'hidden', textOverflow: 'ellipsis', display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical' }}>
                    {media.mediaType === 2 ? media.creator || 'Unknown Creator' : media.overview || 'No overview available for this title.'}
                </Typography>
            </CardContent>

            <Divider orientation="vertical" flexItem sx={{ borderStyle: 'dashed', borderWidth: 1 }} />

            <Box sx={{ width: 160, minWidth: 160, flexShrink: 0, display: 'flex', flexDirection: 'column', justifyContent: 'space-around', alignItems: 'center', p: 2, bgcolor: 'background.default' }}>
                {loading ? (
                    <Box display="flex" justifyContent="center" p={4}><CircularProgress /></Box>
                ) : errorMessage ? (
                    <Typography variant="h6" color='error' fontWeight="bold">
                        {errorMessage}
                    </Typography>
                ) : (
                    <>
                        <Typography variant="h6" color={stats.reviewCount === 0 ? 'textPrimary' : scoreColor(stats.averageScore)} fontWeight="bold">
                            {stats.reviewCount > 0 ? `${stats.averageScore} / 10` : '-- / 10'}
                        </Typography>
                        <Typography variant="caption" color='textSecondary' mb={2}>
                            {stats.reviewCount} {stats.reviewCount === 1 ? 'review' : 'reviews'}
                        </Typography>
                    </>
                )}

                {actions}
            </Box>
        </Card>
    );

    return <>
        {card}

        <Menu anchorEl={anchorEl} open={Boolean(anchorEl)} onClose={handleCloseMenu}>
            {isMenuLoading ? (
                <MenuItem disabled>
                    <CircularProgress size={20} sx={{ mr: 2 }} /> Loading...
                </MenuItem>
            ) : collections.length === 0 ? (
                <MenuItem disabled>No collections found.</MenuItem>
            ) : (
                collections.map(col => (
                    <MenuItem key={col.id} onClick={() => handleAddToCollection(col.id)}>
                        {col.name}
                    </MenuItem>
                ))
            )}
        </Menu>

        <Snackbar
            open={toast.open}
            autoHideDuration={4000}
            onClose={() => setToast({ ...toast, open: false })}
            anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
        >
            <Alert severity={toast.severity} variant="filled" sx={{ width: '100%' }}>
                {toast.message}
            </Alert>
        </Snackbar>
    </>
}
