import { useEffect, useRef, useState } from 'preact/hooks';

/** What the service methods resolve to (`{ success, data | message }`). */
export type LoadResult<T> = { success: boolean; data?: T; message?: string };

/** The state of one loaded value. */
export type Loaded<T> = {
    /** The last successful answer; `undefined` while loading and after a failure. */
    data: T | undefined;
    loading: boolean;
    /** The failure message; empty unless the last request failed. */
    error: string;
};

/**
 * Loads one value (e.g. one section of a page) and loads it again whenever `key` changes. A new request clears the
 * shown value and error, and the answer of a request that a newer one replaced is dropped, so switching quickly
 * between profiles never shows the previous one's data.
 * @param load Requests the value; read at request time, so it may close over the latest parameters.
 * @param key Identifies the request; any change loads again.
 * @returns The state and `retry`, which repeats the current request.
 */
export function useLoad<T>(load: () => Promise<LoadResult<T>>, key: string): Loaded<T> & { retry: () => void } {
    const [state, setState] = useState<Loaded<T>>({ data: undefined, loading: true, error: '' });
    const [attempt, setAttempt] = useState(0);
    const loadRef = useRef(load);
    loadRef.current = load;

    useEffect(() => {
        let current = true;
        setState({ data: undefined, loading: true, error: '' });

        loadRef.current().then(result => {
            if (!current) return;
            setState(result.success
                ? { data: result.data, loading: false, error: '' }
                : { data: undefined, loading: false, error: result.message || 'Something went wrong.' });
        });

        return () => { current = false; };
    }, [key, attempt]);

    return { ...state, retry: () => setAttempt(n => n + 1) };
}
