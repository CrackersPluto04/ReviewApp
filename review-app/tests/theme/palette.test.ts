import { describe, expect, it } from 'vitest';
import { getContrastRatio } from '@mui/material/styles';
import { DARK, LIGHT, LIGHT_BUTTER, ModePalette } from '../../src/theme/palette';
import { createAppTheme } from '../../src/theme/theme';

/** WCAG AA for normal text. */
const AA = 4.5;

const ACCENTS = ['primary', 'secondary', 'success', 'warning', 'error', 'info'] as const;

describe.each([
    ['light', LIGHT],
    ['light (butter)', LIGHT_BUTTER],
    ['dark', DARK],
] as [string, ModePalette][])('the %s palette', (_, tones) => {
    const { surface, text } = tones;
    // The surfaces text sits on: cards and the page, and the recessed areas (hero, score column, filters)
    const backgrounds = [surface.page, surface.paper, surface.raised, surface.sunken];

    it('keeps body and secondary text readable on every surface', () => {
        for (const bg of backgrounds) {
            expect(getContrastRatio(text.primary, bg)).toBeGreaterThanOrEqual(AA);
            expect(getContrastRatio(text.secondary, bg)).toBeGreaterThanOrEqual(AA);
        }
    });

    it.each(ACCENTS)('keeps %s readable as text and as a button', accent => {
        for (const bg of backgrounds)
            expect(getContrastRatio(tones[accent].main, bg)).toBeGreaterThanOrEqual(AA);
        expect(getContrastRatio(tones[accent].contrastText, tones[accent].main)).toBeGreaterThanOrEqual(AA);
    });

    it('has a readable shade of Premium gold for text', () => {
        const goldText = tones === DARK ? tones.premium.light : tones.premium.dark;
        for (const bg of backgrounds)
            expect(getContrastRatio(goldText, bg)).toBeGreaterThanOrEqual(AA);
        expect(getContrastRatio(tones.premium.contrastText, tones.premium.main)).toBeGreaterThanOrEqual(AA);
    });

    it('uses no pure white or pure black surface', () => {
        for (const bg of Object.values(surface))
            expect(['#FFFFFF', '#000000']).not.toContain(bg.toUpperCase());
    });
});

describe('createAppTheme', () => {
    it('builds both modes from their palettes', () => {
        const light = createAppTheme('light');
        const dark = createAppTheme('dark');

        expect(light.palette.mode).toBe('light');
        expect(light.palette.background.default).toBe(LIGHT.surface.page);
        expect(light.palette.primary.main).toBe(LIGHT.primary.main);
        expect(light.palette.surface.sunken).toBe(LIGHT.surface.sunken);
        expect(dark.palette.background.paper).toBe(DARK.surface.paper);
        expect(dark.palette.premium.main).toBe(DARK.premium.main);
    });

    it('builds a variant palette on request', () => {
        expect(createAppTheme('light', LIGHT_BUTTER).palette.background.default).toBe(LIGHT_BUTTER.surface.page);
    });
});
