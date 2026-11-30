import { Avatar, Box, Card, Chip, IconButton, Link, Stack, Tooltip, Typography } from "@mui/material";
import { alpha } from "@mui/material/styles";
import LockIcon from "@mui/icons-material/Lock";
import PublicIcon from "@mui/icons-material/Public";
import GroupIcon from "@mui/icons-material/Group";
import EditIcon from "@mui/icons-material/Edit";
import DeleteIcon from "@mui/icons-material/Delete";
import ThumbUpOutlinedIcon from "@mui/icons-material/ThumbUpOutlined";
import ThumbDownOutlinedIcon from "@mui/icons-material/ThumbDownOutlined";
import { Link as RouterLink } from "react-router-dom";
import { useState } from "preact/hooks";
import { ComponentChildren } from "preact";
import { ReplyFocus, ReplyThread } from "./ReplyThread";
import { Poster } from "./Poster";
import { ScoreBadge } from "./ScoreBadge";
import { formatDay } from "../utils/format";

type ReviewCardProps = {
    /** The review as the API returns it in lists (author or media fields included, depending on the list). */
    rev: any;
    /** `media`: shown on a title's page, so the author leads; `profile`: shown on a profile or the review page, so the title and poster lead. */
    mode?: 'media' | 'profile';
    /** Deletes the review; only offered to the owner in `profile` mode. The parent confirms and removes it. */
    onDelete?: (reviewId: number) => void;
    /** Opens the reply thread at this reply (the review page opened from a notification). */
    replyFocus?: ReplyFocus;
}

const VISIBILITY = [
    { label: 'Private', icon: <LockIcon /> },
    { label: 'Public', icon: <PublicIcon /> },
    { label: 'Followers', icon: <GroupIcon /> },
];

type ProsConsProps = { kind: 'pros' | 'cons'; children: ComponentChildren };

/** A tinted box of a review's pros (success tone) or cons (error tone), with an icon so the tone isn't the only cue. */
function ProsCons({ kind, children }: ProsConsProps) {
    const color = kind === 'pros' ? 'success' : 'error';
    const Icon = kind === 'pros' ? ThumbUpOutlinedIcon : ThumbDownOutlinedIcon;

    return <Box sx={theme => ({ p: 1.5, borderRadius: 2, bgcolor: alpha(theme.palette[color].main, theme.palette.mode === 'dark' ? 0.12 : 0.07) })}>
        <Typography variant="subtitle2" color={`${color}.main`} sx={{ display: 'flex', alignItems: 'center', gap: 0.75, mb: 0.5 }}>
            <Icon sx={{ fontSize: 16 }} /> {kind === 'pros' ? 'Pros' : 'Cons'}
        </Typography>
        <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{children}</Typography>
    </Box>
}

/**
 * A review with its score badge, text, pros and cons and its collapsible reply thread. In `media` mode the
 * author (a link to the profile) leads; in `profile` mode the title and poster lead (links to the media page),
 * and the owner also sees the visibility and edit / delete buttons. The date sits beside the lead and says when the review was edited,
 * if it was on a later day. Missing pros and cons are left out. The reply count is kept locally and adjusted by
 * the thread, so it stays right without a refetch. A private review cannot be replied to.
 */
export function ReviewCard({ rev, mode = 'media', onDelete, replyFocus }: ReviewCardProps) {
    const [replyCount, setReplyCount] = useState<number>(rev.replyCount ?? 0);

    const mediaPath = `/media/${rev.mediaType}/${rev.externalApiID}?tab=details`;
    const profilePath = `/profile/${encodeURIComponent(rev.username)}`;
    const edited = rev.updatedAt && formatDay(rev.updatedAt) !== formatDay(rev.createdAt);
    const dateLine = `${formatDay(rev.createdAt)}${edited ? ` · edited ${formatDay(rev.updatedAt)}` : ''}`;
    const visibility = VISIBILITY[rev.visibilityLevel] ?? VISIBILITY[1];

    return <Card component="article" sx={{ mb: 2.5 }}>
        <Box sx={{ display: 'flex', gap: 2, p: { xs: 2, md: 2.5 } }}>
            {mode === 'profile' && (
                // The title is the same link, so the poster is skipped by the keyboard and screen readers
                <Box component={RouterLink} to={mediaPath} tabIndex={-1} aria-hidden sx={{ flexShrink: 0, display: 'block', lineHeight: 0 }}>
                    <Poster src={rev.posterUrl} alt={rev.title} mediaType={rev.mediaType} sx={{ width: { xs: 64, sm: 88 }, height: { xs: rev.mediaType === 2 ? 64 : 96, sm: rev.mediaType === 2 ? 88 : 132 }, borderRadius: 2 }} />
                </Box>
            )}

            <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                {/* Phones: the score and the owner's actions go under the lead instead of squeezing it */}
                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={{ xs: 1, sm: 2 }} alignItems="flex-start" justifyContent="space-between">
                    {/* The lead, the date and the visibility share one row, wrapping only when the title is long */}
                    <Stack direction="row" alignItems="center" flexWrap="wrap" useFlexGap sx={{ minWidth: 0, columnGap: 1.5, rowGap: 0.5 }}>
                        {mode === 'media' ? (
                            <Link component={RouterLink} to={profilePath} color="inherit" underline="hover" sx={{ display: 'inline-flex', alignItems: 'center', gap: 1.25, maxWidth: '100%' }}>
                                <Avatar src={rev.profilePictureUrl} alt="" sx={{ width: 36, height: 36 }} />
                                <Typography component="span" variant="subtitle1" fontWeight={700} noWrap>{rev.username}</Typography>
                            </Link>
                        ) : (
                            <Link component={RouterLink} to={mediaPath} color="inherit" underline="hover" variant="h6" sx={{ overflowWrap: 'anywhere' }}>
                                {rev.title}
                            </Link>
                        )}

                        <Typography variant="body2" color="text.secondary">{dateLine}</Typography>
                        {mode === 'profile' && rev.isOwner && (
                            <Chip size="small" variant="outlined" icon={visibility.icon} label={visibility.label} />
                        )}
                    </Stack>

                    <Stack direction="row" spacing={0.5} alignItems="center" sx={{ flexShrink: 0 }}>
                        <ScoreBadge score={rev.score} />
                        {mode === 'profile' && rev.isOwner && <>
                            <Tooltip title="Edit review">
                                <IconButton component={RouterLink} to={`/media/${rev.mediaType}/${rev.externalApiID}?tab=review`} size="small" aria-label="Edit review">
                                    <EditIcon fontSize="small" />
                                </IconButton>
                            </Tooltip>
                            <Tooltip title="Delete review">
                                <IconButton size="small" color="error" aria-label="Delete review" onClick={() => onDelete?.(rev.id)}>
                                    <DeleteIcon fontSize="small" />
                                </IconButton>
                            </Tooltip>
                        </>}
                    </Stack>
                </Stack>

                <Typography variant="body1" sx={{ mt: 1.5, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>
                    {rev.reviewText || <Box component="span" sx={{ fontStyle: 'italic', color: 'text.secondary' }}>No written review.</Box>}
                </Typography>

                {(rev.pros || rev.cons) && (
                    <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', sm: rev.pros && rev.cons ? 'repeat(2, minmax(0, 1fr))' : 'minmax(0, 1fr)' }, gap: 1.5, mt: 2 }}>
                        {rev.pros && <ProsCons kind="pros">{rev.pros}</ProsCons>}
                        {rev.cons && <ProsCons kind="cons">{rev.cons}</ProsCons>}
                    </Box>
                )}
            </Box>
        </Box>

        {/* Replies span the full card width, under the poster too */}
        {/* (media list only shows public reviews, so visibilityLevel is only set in profile mode) */}
        <Box sx={{ px: { xs: 2, md: 2.5 }, py: 1, borderTop: 1, borderColor: 'divider', bgcolor: 'surface.sunken' }}>
            <ReplyThread
                reviewId={rev.id}
                replyCount={replyCount}
                replyable={rev.visibilityLevel !== 0}
                onCountChange={delta => setReplyCount(prev => prev + delta)}
                focus={replyFocus}
            />
        </Box>
    </Card>
}
