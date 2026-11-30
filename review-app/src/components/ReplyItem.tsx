import { useEffect, useRef, useState } from "preact/hooks";
import { Avatar, Box, Button, CircularProgress, IconButton, Link, Stack, Tooltip, Typography } from "@mui/material";
import DeleteIcon from "@mui/icons-material/Delete";
import KeyboardArrowDownIcon from "@mui/icons-material/KeyboardArrowDown";
import KeyboardArrowUpIcon from "@mui/icons-material/KeyboardArrowUp";
import { Link as RouterLink } from "react-router-dom";
import { ReplyDto } from "../types/types";
import { reviewReplyService } from "../services/ReviewReplyService";
import { useReplyList } from "../hooks/useReplyList";
import { ReplyForm } from "./ReplyForm";
import { formatDay } from "../utils/format";

type ReplyItemProps = {
    reply: ReplyDto;
    reviewId: number;
    /** Layer 1 is the review itself; layer 3 replies can't be replied to and have no children. */
    layer: 2 | 3;
    /** Whether the viewer may reply here (logged in, and the review is not private). */
    canReply: boolean;
    /** Called after the reply was deleted. `keepAsPlaceholder` is true when it still has children, so the parent keeps it as a "deleted" placeholder. */
    onDeleted: (replyId: number, keepAsPlaceholder: boolean) => void;
    /** Called when a deleted placeholder lost its last child and should disappear. */
    onEmptied?: (replyId: number) => void;
    /** Reports a change of the thread's reply count (+1 for a created reply, -1 for a deleted one). */
    onCountChange: (delta: number) => void;
    /** Opened from a notification: this reply is highlighted and scrolled to. */
    highlighted?: boolean;
    /** Opened from a notification: one of this reply's layer 3 children is the target, which is shown right away. */
    focusChild?: ReplyDto;
};

/**
 * One reply of a thread, with its author (avatar and name link to the profile), date, text and the owner's
 * delete button. A layer 2 reply also holds its
 * own layer 3 children (loaded on demand, "load more" style) and a form to answer it. A deleted reply is shown as
 * a "This reply was deleted" placeholder while it still has answers. Reply text is plain text, never HTML.
 */
export function ReplyItem({ reply, reviewId, layer, canReply, onDeleted, onEmptied, onCountChange, highlighted, focusChild }: ReplyItemProps) {
    const children = useReplyList(reviewId, reply.id, focusChild ? [focusChild] : undefined);
    const rootRef = useRef<HTMLDivElement>(null);

    const [childCount, setChildCount] = useState(reply.childCount);
    const [showChildren, setShowChildren] = useState(!!focusChild);
    const [showForm, setShowForm] = useState(false);
    const [deleting, setDeleting] = useState(false);

    useEffect(() => {
        if (focusChild) children.loadMore();

        if (highlighted) {
            const reduceMotion = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
            rootRef.current?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'center' });
        }
    }, []);

    const profilePath = reply.username ? `/profile/${encodeURIComponent(reply.username)}` : '';

    const handleToggleChildren = () => {
        if (!showChildren && !children.loaded) children.loadMore();
        setShowChildren(prev => !prev);
    };

    const handleDelete = async () => {
        if (!globalThis.confirm("Are you sure you want to delete this reply? This cannot be undone!")) return;

        setDeleting(true);
        const result = await reviewReplyService.deleteReply(reply.id);
        setDeleting(false);

        if (result.success)
            onDeleted(reply.id, layer === 2 && childCount > 0);
        else
            alert(result.message || "Failed to delete reply.");
    };

    const handleChildCreated = (child: ReplyDto) => {
        setShowForm(false);
        setShowChildren(true);
        children.addReply(child);
        if (!children.loaded) children.loadMore();

        setChildCount(prev => prev + 1);
        onCountChange(1);
    };

    const handleChildDeleted = (childId: number) => {
        // Layer 3 replies have no children, so they are always removed
        children.removeReply(childId);
        onCountChange(-1);

        const remaining = childCount - 1;
        setChildCount(remaining);
        if (reply.isDeleted && remaining === 0) onEmptied?.(reply.id);
    };

    return <Box ref={rootRef} sx={{
        display: 'flex', gap: 1.5, py: 1,
        ...(highlighted && { bgcolor: 'action.selected', borderRadius: 2, px: 1, mx: -1 })
    }}>
        {reply.isDeleted ? (
            <Avatar sx={{ width: 32, height: 32 }} />
        ) : (
            // The name is the same link, so the avatar is skipped by the keyboard
            <Box component={RouterLink} to={profilePath} tabIndex={-1} sx={{ lineHeight: 0, flexShrink: 0 }}>
                <Avatar alt={reply.username ?? undefined} src={reply.profilePictureUrl ?? undefined} sx={{ width: 32, height: 32 }} />
            </Box>
        )}

        <Box sx={{ flexGrow: 1, minWidth: 0 }}>
            <Stack direction="row" alignItems="center" spacing={1}>
                {reply.isDeleted ? (
                    <Typography variant="body2" color="text.secondary" fontStyle="italic">
                        This reply was deleted
                    </Typography>
                ) : (
                    <>
                        <Link component={RouterLink} to={profilePath} color="inherit" underline="hover" variant="subtitle2" fontWeight={700}>
                            {reply.username}
                        </Link>
                        <Typography variant="caption" color="text.secondary">
                            {formatDay(reply.createdAt)}
                        </Typography>
                    </>
                )}

                {reply.isOwner && (
                    <Tooltip title="Delete reply">
                        <span>
                            <IconButton size="small" color="error" aria-label="Delete reply" onClick={handleDelete} disabled={deleting}>
                                <DeleteIcon fontSize="small" />
                            </IconButton>
                        </span>
                    </Tooltip>
                )}
            </Stack>

            {/* Plain text only, never rendered as HTML */}
            {!reply.isDeleted && (
                <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
                    {reply.content}
                </Typography>
            )}

            {/* Actions (only layer 2 replies can be replied to) */}
            {layer === 2 && (
                <Stack direction="row" spacing={1} sx={{ mt: 0.5 }}>
                    {canReply && (
                        <Button size="small" onClick={() => setShowForm(prev => !prev)}>
                            Reply
                        </Button>
                    )}
                    {childCount > 0 && (
                        <Button size="small" startIcon={showChildren ? <KeyboardArrowUpIcon /> : <KeyboardArrowDownIcon />} onClick={handleToggleChildren}>
                            {showChildren ? 'Hide replies' : `View ${childCount} ${childCount === 1 ? 'reply' : 'replies'}`}
                        </Button>
                    )}
                </Stack>
            )}

            {layer === 2 && showForm && canReply && (
                <ReplyForm
                    reviewId={reviewId}
                    parentReplyId={reply.id}
                    replyingTo={reply.username}
                    onCreated={handleChildCreated}
                    onCancel={() => setShowForm(false)}
                    autoFocus
                />
            )}

            {layer === 2 && showChildren && (
                <Box sx={{ borderLeft: '2px solid', borderColor: 'divider', pl: { xs: 1.25, sm: 2 }, mt: 0.5 }}>
                    {children.replies.map(child => (
                        <ReplyItem
                            key={child.id}
                            reply={child}
                            reviewId={reviewId}
                            layer={3}
                            canReply={false}
                            onDeleted={handleChildDeleted}
                            onCountChange={onCountChange}
                            highlighted={focusChild?.id === child.id}
                        />
                    ))}

                    {children.loading && <CircularProgress size={20} sx={{ my: 1 }} />}

                    {children.errorMessage && (
                        <Typography variant="body2" color="error">{children.errorMessage}</Typography>
                    )}

                    {children.hasMore && !children.loading && (
                        <Button size="small" onClick={children.loadMore}>
                            Load more replies
                        </Button>
                    )}
                </Box>
            )}
        </Box>
    </Box>
}
