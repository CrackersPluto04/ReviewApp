import { useEffect, useState } from 'preact/hooks';
import { ReactNode } from 'preact/compat';
import { Alert, AlertTitle, Snackbar } from '@mui/material';
import EmojiEventsIcon from '@mui/icons-material/EmojiEvents';
import { setUnlockHandler } from '../services/apiClient';
import { UnlockedAchievementDto } from '../types/types';
import { TIER_COLORS } from '../utils/achievements';
import { DARK } from '../theme/palette';

type AchievementToastProviderProps = {
    children: ReactNode;
};

/**
 * Shows a toast for every achievement tier unlocked by any API call, so the components that trigger unlocks
 * (reviews, replies, collections) don't need to know about it. It registers itself with `setUnlockHandler`
 * (see `apiClient.ts`), which hands it the tiers from the `X-Unlocked-Achievements` response header.
 *
 * One action can unlock several tiers; they are queued and shown one after the other, 5 seconds each.
 * Mount it once, anywhere above the pages.
 */
export function AchievementToastProvider({ children }: AchievementToastProviderProps) {
    const [queue, setQueue] = useState<UnlockedAchievementDto[]>([]);
    // The toast on screen, kept until its exit animation ends (not just until it starts closing)
    const [current, setCurrent] = useState<UnlockedAchievementDto>();
    const [open, setOpen] = useState(false);

    useEffect(() => {
        setUnlockHandler(unlocked => setQueue(prev => [...prev, ...unlocked]));
        return () => setUnlockHandler(null);
    }, []);

    // Take the next one from the queue only when nothing is shown
    useEffect(() => {
        if (!current && queue.length > 0) {
            setCurrent(queue[0]);
            setQueue(prev => prev.slice(1));
            setOpen(true);
        }
    }, [queue, current]);

    const handleClose = (_event?: unknown, reason?: string) => {
        if (reason === 'clickaway') return;
        setOpen(false);
    };

    return <>
        {children}

        <Snackbar
            key={current ? `${current.groupCode}-${current.tier}` : undefined}
            open={open}
            autoHideDuration={5000}
            onClose={handleClose}
            anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
            // Below the sticky header of every screen class (a breakpoint value, so it wins over MUI's own `top`)
            sx={{ top: { xs: 'calc(var(--app-header-height) + 12px)' } }}
            slotProps={{ transition: { onExited: () => setCurrent(undefined) } }}
        >
            {current && (
                <Alert
                    onClose={handleClose}
                    variant="filled"
                    icon={<EmojiEventsIcon fontSize="large" sx={{ color: TIER_COLORS[current.tier] }} />}
                    // The dark theme's raised surface in both themes, so the tier colour of the trophy stands out
                    sx={{ width: '100%', alignItems: 'center', bgcolor: DARK.surface.raised, color: DARK.text.primary, boxShadow: 6 }}
                >
                    <AlertTitle sx={{ mb: 0 }}>Achievement unlocked!</AlertTitle>
                    {current.title} ({current.tier})
                </Alert>
            )}
        </Snackbar>
    </>
}
