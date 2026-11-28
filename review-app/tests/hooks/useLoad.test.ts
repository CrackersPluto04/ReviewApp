import { describe, expect, it } from 'vitest';
import { act, renderHook, waitFor } from '@testing-library/preact';
import { LoadResult, useLoad } from '../../src/hooks/useLoad';

/** A load whose answers the test hands out one by one. */
function controlled<T>() {
    const pending: ((result: LoadResult<T>) => void)[] = [];
    const load = () => new Promise<LoadResult<T>>(resolve => pending.push(resolve));
    return { load, answer: (index: number, result: LoadResult<T>) => act(() => pending[index](result)), calls: () => pending.length };
}

describe('useLoad', () => {
    it('loads the value', async () => {
        const { result } = renderHook(() => useLoad(() => Promise.resolve({ success: true, data: 42 }), 'a'));

        expect(result.current.loading).toBe(true);
        await waitFor(() => expect(result.current.loading).toBe(false));
        expect(result.current).toMatchObject({ data: 42, error: '' });
    });

    it('reports a failure, with a fallback message, and retries', async () => {
        const source = controlled<number>();
        const { result } = renderHook(() => useLoad(source.load, 'a'));
        // Preact runs the effect after the next frame
        await waitFor(() => expect(source.calls()).toBe(1));

        await source.answer(0, { success: false });
        await waitFor(() => expect(result.current).toMatchObject({ data: undefined, loading: false, error: 'Something went wrong.' }));

        act(() => result.current.retry());
        await waitFor(() => expect(source.calls()).toBe(2));
        expect(result.current).toMatchObject({ loading: true, error: '' });

        await source.answer(1, { success: true, data: 7 });
        await waitFor(() => expect(result.current).toMatchObject({ data: 7, loading: false }));
    });

    it('loads again for a new key and drops the answer of the replaced request', async () => {
        const source = controlled<string>();
        const { result, rerender } = renderHook(({ key }) => useLoad(source.load, key), { initialProps: { key: 'bob' } });
        await waitFor(() => expect(source.calls()).toBe(1));

        rerender({ key: 'carol' });
        await waitFor(() => expect(source.calls()).toBe(2));

        await source.answer(1, { success: true, data: 'carol' });
        await waitFor(() => expect(result.current.data).toBe('carol'));
        await source.answer(0, { success: true, data: 'bob' });
        await new Promise(resolve => setTimeout(resolve, 50));

        expect(result.current.data).toBe('carol');
    });
});
