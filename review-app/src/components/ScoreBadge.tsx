import { Box } from '@mui/material';
import { alpha } from '@mui/material/styles';
import { SCORE_TIER_LABELS, scoreColor, scoreTier } from '../utils/score';

type ScoreBadgeProps = {
    /** The score, 1 to 10. */
    score: number;
    /** `large` for a review's own page and the review form, `medium` (default) for cards. */
    size?: 'medium' | 'large';
};

/**
 * A score as a pill in its tier's color: the score out of 10 and the tier label ("7/10 Great"). The tint and the
 * label carry the tier, so it doesn't rely on color alone.
 */
export function ScoreBadge({ score, size = 'medium' }: ScoreBadgeProps) {
    const color = scoreColor(score);
    const large = size === 'large';

    return <Box
        sx={theme => ({
            // Wraps the label under the score rather than overflowing a narrow container (a phone's stat tile)
            display: 'inline-flex', flexWrap: 'wrap', alignItems: 'baseline', columnGap: 0.75, flexShrink: 0, maxWidth: '100%',
            px: large ? 1.75 : 1.25, py: large ? 0.75 : 0.4, borderRadius: 999,
            bgcolor: alpha(theme.palette[color].main, theme.palette.mode === 'dark' ? 0.18 : 0.12),
            color: `${color}.main`, fontWeight: 700, lineHeight: 1.2,
        })}
    >
        <Box component="span" sx={{ fontSize: large ? '1.5rem' : '1rem' }}>{score}/10</Box>
        <Box component="span" sx={{ fontSize: large ? '0.95rem' : '0.8rem' }}>{SCORE_TIER_LABELS[scoreTier(score)]}</Box>
    </Box>
}
