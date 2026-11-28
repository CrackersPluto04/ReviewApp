import { useEffect, useRef, useState } from 'preact/hooks';

/** What the paged service methods resolve to (`{ success, data | message }`). */
export type PagedResult<T> = {
    success: boolean;
    data?: { items?: T[]; totalCount?: number; totalPages?: number };
    message?: string;
};

/** One page of a list and how it got there. */
export type PagedList<T> = {
    items: T[];
    totalCount: number;
    totalPages: number;
    loading: boolean;
    /** The failure message; empty unless the last request failed. */
    error: string;
};

const EMPTY: PagedList<never> = { items: [], totalCount: 0, totalPages: 0, loading: false, error: '' };

/**
 * Loads one page of a list (search and discover results, a title's reviews) and reloads it whenever `key`
 * changes (a new query, filter, type or page). Each request starts with a cleared error, a failure clears the
 * items (so an error never stands next to the results of an earlier request), and the answer of a request that a
 * newer one replaced is dropped, so quickly switching tabs or pages never shows a stale list.
 * @param load Requests the current page; read at request time, so it may close over the latest parameters.
 * @param key Identifies the request; any change loads again.
 * @param enabled False skips loading and shows an empty, idle list (e.g. a search without a query).
 * @returns The page state, `retry`, which repeats the current request, and `mutate`, which changes the shown page
 * locally (e.g. drops a deleted item) without a request.
 */
export function usePagedList<T>(load: () => Promise<PagedResult<T>>, key: string, enabled = true): PagedList<T> & { retry: () => void; mutate: (update: (list: PagedList<T>) => PagedList<T>) => void } {
    const [state, setState] = useState<PagedList<T>>({ ...EMPTY, loading: enabled });
    const [attempt, setAttempt] = useState(0);
    const loadRef = useRef(load);
    loadRef.current = load;

    useEffect(() => {
        if (!enabled) {
            setState(EMPTY);
            return;
        }

        let current = true;
        setState(prev => ({ ...prev, loading: true, error: '' }));

        loadRef.current().then(result => {
            if (!current) return;
            setState(result.success
                ? {
                    items: result.data?.items ?? [],
                    totalCount: result.data?.totalCount ?? 0,
                    totalPages: result.data?.totalPages ?? 0,
                    loading: false,
                    error: '',
                }
                : { ...EMPTY, error: result.message || 'Something went wrong.' });
        });

        return () => { current = false; };
    }, [key, enabled, attempt]);

    return { ...state, retry: () => setAttempt(n => n + 1), mutate: setState };
}
