import { describe, expect, it } from 'vitest';
import { renderHook } from '@testing-library/preact';
import { useCoarsePointer, useFullScreenDialog, useScreenClass } from '../../src/theme/layout';
import { stubScreen } from '../support/browser';

describe('layout', () => {
    it('is the large layout without matchMedia (jsdom)', () => {
        expect(renderHook(() => useScreenClass()).result.current).toBe('large');
        expect(renderHook(() => useCoarsePointer()).result.current).toBe(false);
        expect(renderHook(() => useFullScreenDialog()).result.current).toBe(false);
    });

    it.each([
        ['small', true],
        ['medium', false],
        ['large', false],
    ] as const)('knows the %s screen class at once', (screen, fullScreen) => {
        stubScreen(screen);

        expect(renderHook(() => useScreenClass()).result.current).toBe(screen);
        expect(renderHook(() => useFullScreenDialog()).result.current).toBe(fullScreen);
    });

    it('follows the pointer, not the width', () => {
        stubScreen('large', { coarse: true });
        expect(renderHook(() => useCoarsePointer()).result.current).toBe(true);

        stubScreen('small', { coarse: false });
        expect(renderHook(() => useCoarsePointer()).result.current).toBe(false);
    });
});
