import { Alert, Avatar, Box, Button, IconButton, Skeleton, Snackbar, Stack, Tab, Tabs, TextField, Tooltip, Typography } from "@mui/material";
import EditIcon from '@mui/icons-material/Edit';
import PersonOffOutlinedIcon from '@mui/icons-material/PersonOffOutlined';
import { useEffect, useState } from "preact/hooks";
import { Outlet, useLocation, useNavigate, useParams } from "react-router-dom";
import { UserProfileDto } from "../types/types";
import { useAuth } from "../context/AuthContext";
import { userService } from "../services/UserService";
import { followerService } from "../services/FollowerService";
import { FollowerListDialog } from "../components/FollowerListDialog";
import { EditAvatarDialog } from "../components/EditAvatarDialog";
import { AccountSettingsMenu } from "../components/AccountSettingsMenu";
import { PremiumBadge } from "../components/PremiumBadge";
import { EmptyState } from "../components/StatusStates";
import { formatDay } from "../utils/format";

const MAX_BIO = 150;
/** The tab routes nested under the layout, in tab order. */
const PROFILE_TABS = ['overview', 'reviews', 'collections', 'achievements'];

type CountButtonProps = { count: number; label: string; onClick: () => void };

/** A follower or following count that opens the list. */
function CountButton({ count, label, onClick }: CountButtonProps) {
    return <Button color="inherit" onClick={onClick} sx={{ px: 1.25, gap: 0.75, fontWeight: 500 }}>
        <Box component="span" sx={{ fontWeight: 800, fontSize: '1.1rem' }}>{count}</Box>
        <Box component="span" sx={{ color: 'text.secondary' }}>{label}</Box>
    </Button>
}

/**
 * The layout route of `/profile/:username`: the profile header (avatar, name, join date, follower counts, follow
 * button, and the bio in an About column beside them on wide screens) above the tab bar, with the tab's page
 * (overview, reviews, collections, achievements) rendered by the nested route's `Outlet`. The active tab is the last
 * URL segment.
 *
 * For the owner it adds the editing: avatar, bio and the account settings menu. Follow / unfollow update the
 * counts at once and roll back if the request fails; a logged-out visitor's Follow leads to the login page. A
 * failed action (follow, bio, avatar) is reported in a snackbar and leaves the profile as it was (an open bio
 * draft stays); only a failed load replaces the page. The profile reloads when the viewer changes (follow state
 * and the owner view depend on who looks), not when the viewer's own data does (e.g. a new avatar). A rename
 * moves the page to the new username's URL, because usernames are part of profile URLs.
 */
export function ProfileLayout() {
    const { user, setUser, isLoggedIn } = useAuth();
    const { username } = useParams();
    const navigate = useNavigate();
    const location = useLocation();

    const [profileData, setProfileData] = useState<UserProfileDto>();
    const [loading, setLoading] = useState(false);
    const [loadError, setLoadError] = useState('');
    // The message stays while the snackbar closes, so the closing toast keeps its text
    const [actionError, setActionError] = useState({ message: '', open: false });
    const isOwner = user?.username === username;

    const [dialogOpen, setDialogOpen] = useState(false);
    const [dialogType, setDialogType] = useState<'followers' | 'following'>('followers');
    const [editAvatarDialogOpen, setEditAvatarDialogOpen] = useState(false);
    const [isEditingBio, setIsEditingBio] = useState(false);
    const [draftBio, setDraftBio] = useState('');

    // `/profile/:username` itself (before the index route redirects) ends in the username, not a tab
    const lastSegment = location.pathname.split('/').pop() ?? '';
    const currentTab = PROFILE_TABS.includes(lastSegment) ? lastSegment : 'overview';
    const isBioOver = draftBio.length > MAX_BIO;
    const viewerId = user?.id;

    useEffect(() => {
        const fetchProfile = async () => {
            if (!username) return;

            setLoading(true);
            setLoadError('');

            const result = await userService.getUserProfile(username);
            if (result.success)
                setProfileData(result.data);
            else
                setLoadError(result.message);

            setLoading(false);
        }

        fetchProfile();
    }, [username, viewerId]);

    const showError = (message: string) => setActionError({ message, open: true });

    const handleOpenDialog = (type: 'followers' | 'following') => {
        setDialogType(type);
        setDialogOpen(true);
    };

    const handleMainFollowToggle = async () => {
        if (!isLoggedIn) {
            navigate('/login', { state: { returnTo: location } });
            return;
        }
        if (!profileData) return;

        const isCurrentlyFollowing = profileData.isFollowedByCurrentUser;

        setProfileData((prev: any) => ({
            ...prev,
            isFollowedByCurrentUser: !isCurrentlyFollowing,
            followersCount: isCurrentlyFollowing ? prev.followersCount - 1 : prev.followersCount + 1
        }));

        const result = isCurrentlyFollowing
            ? await followerService.unfollow(profileData.id)
            : await followerService.follow(profileData.id);

        if (!result.success) {
            setProfileData((prev: any) => ({
                ...prev,
                isFollowedByCurrentUser: isCurrentlyFollowing,
                followersCount: isCurrentlyFollowing ? prev.followersCount + 1 : prev.followersCount - 1
            }));

            showError(result.message);
        }
    };

    const handleSaveBio = async () => {
        if (!profileData) return;

        const result = await userService.updateMyProfile(draftBio);
        if (result.success) {
            setProfileData({ ...profileData, bio: draftBio });
            setIsEditingBio(false);
        } else {
            showError(result.message);
        }
    };

    const handleSaveAvatar = async (newUrl: string) => {
        if (!profileData) return;

        const result = await userService.updateMyProfile(undefined, newUrl);
        if (result.success) {
            setProfileData({ ...profileData, profilePictureUrl: newUrl });
            if (user) {
                setUser({ ...user, profilePictureUrl: newUrl });
            }
            setEditAvatarDialogOpen(false);
        } else {
            showError(result.message);
        }
    };

    const handleChangeUsername = async (newUsername: string) => {
        // Errors are returned to the dialog, which shows them next to the field
        const result = await userService.changeUsername(newUsername);
        if (!result.success)
            return { success: false, message: result.message };

        if (user)
            setUser({ ...user, username: newUsername });
        navigate(`/profile/${encodeURIComponent(newUsername)}/${currentTab}`, { replace: true });

        return { success: true };
    };

    if (loading) {
        return <Box role="status" aria-busy="true" aria-label="Loading profile" sx={{ display: 'flex', flexDirection: { xs: 'column', sm: 'row' }, alignItems: { xs: 'center', sm: 'flex-start' }, gap: { xs: 2.5, sm: 4 }, p: { xs: 3, md: 4 }, borderRadius: 5, bgcolor: 'surface.sunken', mb: 3 }}>
            <Skeleton variant="circular" sx={{ width: { xs: 96, sm: 128 }, height: { xs: 96, sm: 128 }, flexShrink: 0 }} />
            <Box sx={{ flexGrow: 1, maxWidth: '100%' }}>
                <Skeleton width={220} height={56} />
                <Skeleton width={140} />
                <Skeleton width={260} height={40} />
                <Skeleton width="70%" />
            </Box>
        </Box>
    }

    if (loadError || !profileData) {
        return <EmptyState
            icon={PersonOffOutlinedIcon}
            title="Profile not available"
            description={loadError}
            action={<Button variant="outlined" onClick={() => navigate('/home')}>Go to the home page</Button>}
        />
    }

    return <Box>
        <Box component="section" aria-label="Profile" sx={{ p: { xs: 3, md: 4 }, mb: 3, borderRadius: 5, bgcolor: 'surface.sunken', border: 1, borderColor: 'surface.border' }}>
            {/* Avatar, identity and About side by side from lg up; below that About wraps onto its own row */}
            <Box sx={{ display: 'flex', flexDirection: { xs: 'column', sm: 'row' }, flexWrap: { sm: 'wrap', lg: 'nowrap' }, alignItems: { xs: 'center', sm: 'flex-start' }, gap: { xs: 2.5, sm: 4 } }}>
                <Box sx={{ position: 'relative', flexShrink: 0 }}>
                    <Avatar src={profileData.profilePictureUrl} sx={{ width: { xs: 96, sm: 128 }, height: { xs: 96, sm: 128 }, fontSize: { xs: '2.25rem', sm: '3rem' }, border: 4, borderColor: 'surface.paper' }}>
                        {username?.charAt(0).toUpperCase()}
                    </Avatar>
                    {isOwner && (
                        <Tooltip title="Change profile picture">
                            <IconButton
                                size="small"
                                aria-label="Change profile picture"
                                onClick={() => setEditAvatarDialogOpen(true)}
                                sx={{ position: 'absolute', right: 2, bottom: 2, bgcolor: 'surface.paper', border: 1, borderColor: 'surface.border', '&:hover': { bgcolor: 'surface.sand' } }}
                            >
                                <EditIcon fontSize="small" />
                            </IconButton>
                        </Tooltip>
                    )}
                </Box>

                <Box sx={{ flex: { sm: '1 1 0', lg: '0 1 auto' }, minWidth: 0, textAlign: { xs: 'center', sm: 'left' } }}>
                    <Stack direction="row" alignItems="center" spacing={1} justifyContent={{ xs: 'center', sm: 'flex-start' }} flexWrap="wrap" useFlexGap>
                        <Typography variant="h3" component="h1" sx={{ overflowWrap: 'anywhere' }}>{username}</Typography>
                        {profileData.isPremium && <PremiumBadge />}
                        {isOwner && <AccountSettingsMenu username={username!} onChangeUsername={handleChangeUsername} />}
                    </Stack>

                    <Typography color="text.secondary" sx={{ mt: 0.5 }}>Joined {formatDay(profileData.createdAt)}</Typography>

                    <Stack direction="row" alignItems="center" spacing={1} flexWrap="wrap" useFlexGap justifyContent={{ xs: 'center', sm: 'flex-start' }} sx={{ mt: 1.5, ml: { sm: -1.25 } }}>
                        <CountButton count={profileData.followersCount} label="Followers" onClick={() => handleOpenDialog('followers')} />
                        <CountButton count={profileData.followingCount} label="Following" onClick={() => handleOpenDialog('following')} />
                        {!isOwner && (
                            <Button
                                variant={profileData.isFollowedByCurrentUser ? "outlined" : "contained"}
                                onClick={handleMainFollowToggle}
                                sx={{ ml: 1 }}
                            >
                                {profileData.isFollowedByCurrentUser ? 'Unfollow' : 'Follow'}
                            </Button>
                        )}
                    </Stack>
                </Box>

                <Box
                    component="section"
                    aria-label="About"
                    sx={{
                        flex: { xs: '0 0 auto', sm: '1 1 100%', lg: '1 1 0' }, alignSelf: { xs: 'stretch', lg: 'auto' }, minWidth: 0,
                        textAlign: { xs: 'center', sm: 'left' },
                        pl: { lg: 4 }, borderLeft: { lg: 1 }, borderColor: { lg: 'surface.border' },
                    }}
                >
                    <Typography variant="overline" color="text.secondary" component="h2" sx={{ display: 'block', lineHeight: 2 }}>About</Typography>
                    <Box sx={{ maxWidth: 720, mx: { xs: 'auto', sm: 0 } }}>
                        {isEditingBio ? (
                            <Box>
                                <TextField
                                    fullWidth multiline minRows={3}
                                    value={draftBio}
                                    onChange={(e: any) => setDraftBio(e.target.value)}
                                    placeholder="Write something about yourself..."
                                    error={isBioOver}
                                    helperText={<Box component="span" sx={{ display: 'block', textAlign: 'right' }}>{draftBio.length} / {MAX_BIO}</Box>}
                                    slotProps={{ htmlInput: { 'aria-label': 'Bio' } }}
                                />
                                <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 1, mt: 1 }}>
                                    <Button size="small" color="inherit" onClick={() => setIsEditingBio(false)}>Cancel</Button>
                                    <Button size="small" variant="contained" onClick={handleSaveBio} disabled={isBioOver}>Save</Button>
                                </Box>
                            </Box>
                        ) : (
                            <Stack direction="row" spacing={0.5} alignItems="flex-start" justifyContent={{ xs: 'center', sm: 'flex-start' }}>
                                <Typography color={profileData.bio ? "text.primary" : "text.secondary"} sx={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere', pt: 0.5 }}>
                                    {profileData.bio || `Welcome to ${username}'s profile!`}
                                </Typography>
                                {isOwner && (
                                    <Tooltip title="Edit bio">
                                        <IconButton
                                            size="small"
                                            aria-label="Edit bio"
                                            onClick={() => {
                                                setDraftBio(profileData.bio || '');
                                                setIsEditingBio(true);
                                            }}
                                        >
                                            <EditIcon fontSize="small" />
                                        </IconButton>
                                    </Tooltip>
                                )}
                            </Stack>
                        )}
                    </Box>
                </Box>
            </Box>
        </Box>

        <Tabs
            value={currentTab}
            onChange={(_: Event, tab: string) => navigate(`/profile/${encodeURIComponent(username!)}/${tab}`)}
            variant="scrollable"
            sx={{ borderBottom: 1, borderColor: 'divider', mb: 3 }}
        >
            <Tab label="Overview" value="overview" />
            <Tab label="Reviews" value="reviews" />
            <Tab label="Collections" value="collections" />
            <Tab label="Achievements" value="achievements" />
        </Tabs>

        <Outlet />

        <FollowerListDialog
            open={dialogOpen}
            onClose={() => setDialogOpen(false)}
            username={username!}
            type={dialogType}

            onFollowerRemoved={() => {
                setProfileData((prev: any) => ({
                    ...prev,
                    followersCount: prev.followersCount - 1
                }));
            }}

            onFollowingCountChanged={(delta) => {
                setProfileData((prev: any) => ({
                    ...prev,
                    followingCount: prev.followingCount + delta
                }));
            }}
        />

        <EditAvatarDialog
            open={editAvatarDialogOpen}
            onClose={() => setEditAvatarDialogOpen(false)}
            currentAvatarUrl={profileData.profilePictureUrl || ''}
            onSave={handleSaveAvatar}
        />

        <Snackbar open={actionError.open} autoHideDuration={5000} onClose={() => setActionError(prev => ({ ...prev, open: false }))} anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}>
            <Alert severity="error" variant="filled" onClose={() => setActionError(prev => ({ ...prev, open: false }))}>{actionError.message}</Alert>
        </Snackbar>
    </Box>
}
