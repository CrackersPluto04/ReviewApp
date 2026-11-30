import { Avatar, Box, Card, IconButton, Stack, Tooltip, Typography } from "@mui/material";
import { alpha } from "@mui/material/styles";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import MarkEmailReadOutlinedIcon from "@mui/icons-material/MarkEmailReadOutlined";
import MarkEmailUnreadOutlinedIcon from "@mui/icons-material/MarkEmailUnreadOutlined";
import EmojiEventsIcon from "@mui/icons-material/EmojiEvents";
import ChatBubbleOutlineIcon from "@mui/icons-material/ChatBubbleOutline";
import PersonAddAlt1Icon from "@mui/icons-material/PersonAddAlt1";
import InfoOutlinedIcon from "@mui/icons-material/InfoOutlined";
import WorkspacePremiumIcon from "@mui/icons-material/WorkspacePremium";
import CreditCardOffOutlinedIcon from "@mui/icons-material/CreditCardOffOutlined";
import { NotificationDto } from "../types/types";
import { formatNotificationDate, NOTIFICATION_TYPE_LABELS } from "../utils/notifications";
import { useScreenClass } from "../theme/layout";

type NotificationCardProps = {
    notification: NotificationDto;
    /** Whether the notification has somewhere to go (`getNotificationRoute` is not `null`); decides if "Take me there" is shown. */
    hasSource: boolean;
    onToggleSeen: (notification: NotificationDto) => void;
    onDelete: (notification: NotificationDto) => void;
    /** "Take me there". */
    onOpen: (notification: NotificationDto) => void;
};

function TypeIcon({ notification }: { notification: NotificationDto }) {
    // Actor avatar for notifications triggered by a person, a type icon otherwise
    if (notification.actorUsername)
        return <Avatar src={notification.actorProfilePictureUrl ?? undefined} alt={notification.actorUsername} sx={{ width: 40, height: 40 }} />;

    const icon = {
        AchievementUnlocked: <EmojiEventsIcon />,
        ReviewReply: <ChatBubbleOutlineIcon />,
        ReplyReply: <ChatBubbleOutlineIcon />,
        NewFollower: <PersonAddAlt1Icon />,
        SubscriptionStarted: <WorkspacePremiumIcon />,
        PaymentFailed: <CreditCardOffOutlinedIcon />,
        SubscriptionCancelled: <WorkspacePremiumIcon />,
        SubscriptionEnded: <WorkspacePremiumIcon />,
        System: <InfoOutlinedIcon />
    }[notification.type] ?? <InfoOutlinedIcon />;

    return <Avatar sx={{ width: 40, height: 40, bgcolor: 'surface.sand', color: 'text.secondary' }}>{icon}</Avatar>;
}

/**
 * One notification in the list: the actor's avatar or a type icon, the title, type and date, the plain-text
 * message and the actions (take me there, mark seen / unseen, delete; beside the title, on phones in a row under
 * the message). Unseen ones stand out with a dot, a bold title and an accent tint (not by color alone); seen ones
 * are calmer. It only reports the actions; the dialog applies them.
 */
export function NotificationCard({ notification, hasSource, onToggleSeen, onDelete, onOpen }: NotificationCardProps) {
    const unseen = !notification.isSeen;
    // Phones: the actions get a row of their own under the message, so the title isn't squeezed beside them
    const compact = useScreenClass() === 'small';

    const actions = <>
        {hasSource && (
            <Tooltip title="Take me there">
                <IconButton size="small" aria-label="Take me there" onClick={() => onOpen(notification)} color="primary">
                    <ArrowForwardIcon fontSize="small" />
                </IconButton>
            </Tooltip>
        )}

        <Tooltip title={unseen ? 'Mark as seen' : 'Mark as unseen'}>
            <IconButton size="small" aria-label={unseen ? 'Mark as seen' : 'Mark as unseen'} onClick={() => onToggleSeen(notification)}>
                {unseen ? <MarkEmailReadOutlinedIcon fontSize="small" /> : <MarkEmailUnreadOutlinedIcon fontSize="small" />}
            </IconButton>
        </Tooltip>
        <Tooltip title="Delete">
            <IconButton size="small" aria-label="Delete notification" onClick={() => onDelete(notification)}>
                <DeleteOutlineIcon fontSize="small" />
            </IconButton>
        </Tooltip>
    </>;

    return <Card
        variant="outlined"
        component="li"
        aria-label={`${unseen ? 'Unseen' : 'Seen'} notification: ${notification.title}`}
        sx={theme => ({
            listStyle: 'none',
            p: 1.5,
            display: 'flex',
            gap: 1.5,
            boxShadow: 'none',
            ...(unseen && { bgcolor: alpha(theme.palette.primary.main, theme.palette.mode === 'dark' ? 0.1 : 0.06), borderColor: alpha(theme.palette.primary.main, 0.35) }),
        })}
    >
        <TypeIcon notification={notification} />

        <Box sx={{ flexGrow: 1, minWidth: 0 }}>
            <Stack direction="row" alignItems="flex-start" spacing={1}>
                <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                    <Typography variant="subtitle2" fontWeight={unseen ? 800 : 500} sx={{ wordBreak: 'break-word', display: 'flex', alignItems: 'center', gap: 0.75 }}>
                        {unseen && <Box component="span" aria-hidden sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: 'primary.main', flexShrink: 0 }} />}
                        {notification.title}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                        {NOTIFICATION_TYPE_LABELS[notification.type] ?? notification.type} · {formatNotificationDate(notification.createdAt)}
                    </Typography>
                </Box>

                {!compact && actions}
            </Stack>

            {/* Plain text only, messages contain usernames and reply snippets */}
            <Typography variant="body2" color={unseen ? 'text.primary' : 'text.secondary'} sx={{ mt: 0.5, whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
                {notification.message}
            </Typography>

            {compact && <Stack direction="row" justifyContent="flex-end" spacing={1} sx={{ mt: 0.5 }}>{actions}</Stack>}
        </Box>
    </Card>
}
