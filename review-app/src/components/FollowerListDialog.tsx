import { useEffect, useState } from "preact/hooks";
import { Link as RouterLink } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { UserCompactDto } from "../types/types";
import { userService } from "../services/UserService";
import { followerService } from "../services/FollowerService";
import { Alert, Avatar, Box, Button, Dialog, DialogContent, DialogTitle, IconButton, Link, List, ListItem, Skeleton, Stack, Typography } from "@mui/material";
import CloseIcon from '@mui/icons-material/Close';

type FollowerListDialogProps = {
    open: boolean;
    onClose: () => void;
    /** Whose followers or following are listed. */
    username: string;
    type: 'followers' | 'following';
    /** Called after the profile owner removed a follower, so the header count can drop. */
    onFollowerRemoved?: () => void;
    /** Called when the profile owner follows (+1) or unfollows (-1) someone from the list, so the header count follows. */
    onFollowingCountChanged?: (delta: number) => void;
}

/**
 * A dialog with a user's followers or following. Logged-in viewers can follow or unfollow each row, with an
 * optimistic update that rolls back if the request fails; on their own followers list the owner can also remove
 * a follower. The list is loaded every time the dialog opens, starting clean (no list or error of an earlier
 * opening), and a user's name or avatar opens their profile.
 */
export function FollowerListDialog({ open, onClose, username, type, onFollowerRemoved, onFollowingCountChanged }: FollowerListDialogProps) {
    const { user, isLoggedIn } = useAuth();

    const [users, setUsers] = useState<UserCompactDto[]>([]);
    const [loading, setLoading] = useState(false);
    const [errorMessage, setErrorMessage] = useState('');

    const isOwner = user?.username === username;
    const title = type === 'followers' ? 'Followers' : 'Following';

    useEffect(() => {
        if (!open) return;

        let current = true;
        const fetchUsers = async () => {
            setLoading(true);
            setUsers([]);
            setErrorMessage('');

            const result = type === 'followers'
                ? await userService.getUserFollowers(username)
                : await userService.getUserFollowing(username);
            if (!current) return;

            if (result.success)
                setUsers(result.data);
            else
                setErrorMessage(result.message);

            setLoading(false);
        };

        fetchUsers();
        return () => { current = false; };
    }, [open, username, type]);

    const handleToggleFollow = async (targetUserId: number, currentlyFollowing: boolean) => {
        setUsers(prev => prev.map(u =>
            u.id === targetUserId ? { ...u, isFollowedByCurrentUser: !currentlyFollowing } : u
        ));

        if (isOwner && onFollowingCountChanged) {
            onFollowingCountChanged(currentlyFollowing ? -1 : 1);
        }

        const result = currentlyFollowing
            ? await followerService.unfollow(targetUserId)
            : await followerService.follow(targetUserId);

        if (!result.success) {
            setUsers(prev => prev.map(u =>
                u.id === targetUserId ? { ...u, isFollowedByCurrentUser: currentlyFollowing } : u
            ));

            if (isOwner && onFollowingCountChanged) {
                onFollowingCountChanged(currentlyFollowing ? 1 : -1);
            }

            setErrorMessage(result.message);
        }
    };

    const handleRemoveFollower = async (followerId: number) => {
        if (!globalThis.confirm("Remove this follower?")) return;

        setUsers(prev => prev.filter(u => u.id !== followerId));

        const result = await followerService.remove(followerId);
        if (result.success)
            onFollowerRemoved?.();
        else
            setErrorMessage(result.message);
    };

    const profilePath = (name: string) => `/profile/${encodeURIComponent(name)}/overview`;

    return <Dialog open={open} onClose={onClose} fullWidth maxWidth="xs">
        <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', pr: 1.5 }}>
            {title}
            <IconButton aria-label="Close" onClick={onClose}>
                <CloseIcon />
            </IconButton>
        </DialogTitle>

        <DialogContent sx={{ minHeight: 280, pt: 0 }}>
            {errorMessage && <Alert severity="error" sx={{ mb: 1.5 }}>{errorMessage}</Alert>}

            {loading ? (
                <Box role="status" aria-busy="true" aria-label={`Loading ${title.toLowerCase()}`}>
                    {Array.from({ length: 4 }, (_, i) => (
                        <Stack key={i} direction="row" spacing={1.5} alignItems="center" sx={{ py: 1 }}>
                            <Skeleton variant="circular" width={40} height={40} />
                            <Skeleton width="40%" />
                        </Stack>
                    ))}
                </Box>
            ) : users.length === 0 ? (
                // A failed load (e.g. an unknown user, 404) shows only its error, not an empty list
                !errorMessage && (
                    <Typography textAlign="center" color="text.secondary" sx={{ mt: 6 }}>
                        No {type} found.
                    </Typography>
                )
            ) : (
                <List disablePadding>
                    {users.map((u) => (
                        <ListItem key={u.id} disableGutters sx={{ gap: 1.5, py: 1 }}>
                            {/* The name is the same link, so the avatar is skipped by the keyboard */}
                            <Box component={RouterLink} to={profilePath(u.username)} onClick={onClose} tabIndex={-1} sx={{ lineHeight: 0 }}>
                                <Avatar src={u.profilePictureUrl}>{u.username.charAt(0).toUpperCase()}</Avatar>
                            </Box>

                            <Link component={RouterLink} to={profilePath(u.username)} onClick={onClose} color="inherit" underline="hover" fontWeight={700} sx={{ flexGrow: 1, minWidth: 0, overflowWrap: 'anywhere' }}>
                                {u.username}
                            </Link>

                            {isLoggedIn && user?.username !== u.username && (
                                <Stack direction="row" spacing={1} sx={{ flexShrink: 0 }}>
                                    {isOwner && type === 'followers' && (
                                        <Button size="small" color="error" onClick={() => handleRemoveFollower(u.id)}>
                                            Remove
                                        </Button>
                                    )}

                                    <Button
                                        size="small"
                                        variant={u.isFollowedByCurrentUser ? "outlined" : "contained"}
                                        onClick={() => handleToggleFollow(u.id, u.isFollowedByCurrentUser)}
                                    >
                                        {u.isFollowedByCurrentUser ? 'Unfollow' : 'Follow'}
                                    </Button>
                                </Stack>
                            )}
                        </ListItem>
                    ))}
                </List>
            )}
        </DialogContent>
    </Dialog>
}
