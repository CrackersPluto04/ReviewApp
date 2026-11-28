import { describe, expect, it } from 'vitest';
import { SCORE_TIER_LABELS, scoreColor, scoreTier } from '../../src/utils/score';

describe('score tiers', () => {
    it.each([
        [10, 'great', 'success', 'Great'],
        [7, 'great', 'success', 'Great'],
        [6.5, 'mixed', 'warning', 'Mixed'],
        [4, 'mixed', 'warning', 'Mixed'],
        [3.5, 'poor', 'error', 'Poor'],
        [1, 'poor', 'error', 'Poor'],
    ])('rates %s as %s', (score, tier, color, label) => {
        expect(scoreTier(score)).toBe(tier);
        expect(scoreColor(score)).toBe(color);
        expect(SCORE_TIER_LABELS[scoreTier(score)]).toBe(label);
    });
});
