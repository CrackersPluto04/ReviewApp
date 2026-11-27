import { useEffect, useState } from 'preact/hooks';
import { reviewService } from '../services/ReviewService';

/** The community score of one title. */
export type MediaStats = { averageScore: number; reviewCount: number };

/** At most this many score requests run at once, the same limit as Android's `ReviewRepository.requestStats`. */
export const MAX_PARALLEL_STATS = 4;

let running = 0;
const waiting: (() => void)[] = [];

/**
 * Runs a score request when one of the {@link MAX_PARALLEL_STATS} slots is free. Every media card asks for its
 * own score (the API has no batch endpoint), so a page of 15-45 cards would otherwise send them all at once.
 */
async function limited<T>(request: () => Promise<T>): Promise<T> {
    if (running >= MAX_PARALLEL_STATS)
        await new Promise<void>(resolve => waiting.push(resolve));

    running++;
    try {
        return await request();
    } finally {
        running--;
        waiting.shift()?.();
    }
}

/**
 * Loads the average score and review count of a title through the shared request limit. Nothing is cached:
 * a score changes whenever someone reviews the title, and a card shown again should show the current one.
 * @param externalApiId The TMDb or Spotify ID.
 * @param mediaType The `MediaType` value (0 = movie, 1 = series, 2 = music).
 * @param enabled `false` waits without requesting (e.g. until the card is on screen).
 * @returns The stats (zeros until loaded), whether they are still loading, and the error message of a failure.
 */
export function useMediaStats(externalApiId: string, mediaType: number, enabled = true) {
    const [stats, setStats] = useState<MediaStats>({ averageScore: 0, reviewCount: 0 });
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        if (!enabled) return;

        // A card can be unmounted or show another title before its queued request returns
        let current = true;
        setLoading(true);
        setError('');

        limited(() => reviewService.getAverageScore(externalApiId, mediaType)).then(result => {
            if (!current) return;
            if (result.success)
                setStats(result.data);
            else
                setError(result.message);
            setLoading(false);
        });

        return () => { current = false; };
    }, [externalApiId, mediaType, enabled]);

    return { stats, loading, error };
}
