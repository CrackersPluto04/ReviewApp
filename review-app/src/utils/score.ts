/** How a 1-10 review score is rated: the same thresholds as Android's `scoreTier` (`util/Format.kt`). */
export type ScoreTier = 'great' | 'mixed' | 'poor';

/**
 * Rates a score: 7 and above is great, 4 and above mixed, anything lower poor.
 * @param score A review score or an average score.
 * @returns The tier.
 */
export function scoreTier(score: number): ScoreTier {
    return score >= 7 ? 'great' : score >= 4 ? 'mixed' : 'poor';
}

/** The label shown next to a score of each tier. */
export const SCORE_TIER_LABELS: Record<ScoreTier, string> = {
    great: 'Great',
    mixed: 'Mixed',
    poor: 'Poor',
};

/**
 * The theme palette color of a score's tier, usable as a MUI `color` prop or as `<color>.main` in `sx`.
 * @param score A review score or an average score.
 * @returns `success`, `warning` or `error`.
 */
export function scoreColor(score: number): 'success' | 'warning' | 'error' {
    const tier = scoreTier(score);
    return tier === 'great' ? 'success' : tier === 'mixed' ? 'warning' : 'error';
}
