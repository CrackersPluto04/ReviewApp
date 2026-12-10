import { it } from 'vitest';

/**
 * A test of the correct behaviour for an open, known bug: skipped in normal runs.
 * `KNOWN_ISSUES=1 npm test` runs them as `it.fails`, which checks that each one still fails against the current code
 * (a known issue that started passing was fixed: un-skip it, i.e. turn it into a plain `it`).
 */
export function knownIssue(id: string, name: string, fn: () => unknown, timeout?: number) {
    const title = `Known issue ${id}: ${name}`;

    if (process.env.KNOWN_ISSUES)
        it.fails(title, fn, timeout);
    else
        it.skip(title, fn, timeout);
}
