import { describe, expect, it } from 'vitest';
import { renderHook, waitFor } from '@testing-library/preact';
import { MAX_PARALLEL_STATS, useMediaStats } from '../../src/hooks/useMediaStats';
import { server } from '../support/server';
import { apiError, capture, deferred, ok } from '../support/api';

describe('useMediaStats', () => {
    it('loads the score of a title', async () => {
        const stats = capture('get', 'Review/stats/average-score', ok({ averageScore: 7.5, reviewCount: 4 }));
        server.use(stats.handler);
        const { result } = renderHook(() => useMediaStats('tmdb-1', 0));

        expect(result.current.loading).toBe(true);
        await waitFor(() => expect(result.current.loading).toBe(false));

        expect(result.current).toEqual({ stats: { averageScore: 7.5, reviewCount: 4 }, loading: false, error: '' });
        expect(Object.fromEntries(stats.last.url.searchParams)).toEqual({ externalApiId: 'tmdb-1', mediaType: '0' });
    });

    it('reports a failure', async () => {
        server.use(capture('get', 'Review/stats/average-score', apiError(500, 'Stats are down')).handler);
        const { result } = renderHook(() => useMediaStats('tmdb-1', 0));

        await waitFor(() => expect(result.current.error).toBe('Stats are down'));
        expect(result.current.loading).toBe(false);
    });

    it('waits while disabled', async () => {
        const stats = capture('get', 'Review/stats/average-score', ok({ averageScore: 5, reviewCount: 1 }));
        server.use(stats.handler);
        const { result, rerender } = renderHook(({ enabled }) => useMediaStats('tmdb-1', 0, enabled), { initialProps: { enabled: false } });

        await new Promise(resolve => setTimeout(resolve, 50));
        expect(stats.calls).toHaveLength(0);
        expect(result.current.loading).toBe(true);

        rerender({ enabled: true });
        await waitFor(() => expect(result.current.stats.averageScore).toBe(5));
    });

    it(`sends at most ${MAX_PARALLEL_STATS} requests at once`, async () => {
        const answer = deferred(() => ok({ averageScore: 6, reviewCount: 2 }));
        const stats = capture('get', 'Review/stats/average-score', () => answer.promise);
        server.use(stats.handler);

        const cards = Array.from({ length: 10 }, (_, i) => renderHook(() => useMediaStats(`tmdb-${i}`, 0)));

        await waitFor(() => expect(stats.calls).toHaveLength(MAX_PARALLEL_STATS));
        await new Promise(resolve => setTimeout(resolve, 50));
        expect(stats.calls).toHaveLength(MAX_PARALLEL_STATS);

        answer.release();
        await waitFor(() => expect(cards.every(card => !card.result.current.loading)).toBe(true));
        expect(stats.calls).toHaveLength(10);
    });
});
