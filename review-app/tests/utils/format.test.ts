import { describe, expect, it } from 'vitest';
import { formatDay } from '../../src/utils/format';

describe('formatDay', () => {
    it.each([
        ['2026-03-10', 'Mar 10, 2026'],
        ['2026-03-10T23:30:00Z', 'Mar 10, 2026'],
        ['2016-11-10', 'Nov 10, 2016'],
    ])('formats %s as %s', (value, expected) => {
        expect(formatDay(value)).toBe(expected);
    });

    it.each(['2020', '2020-05', 'not a date', ''])('leaves %j as it is', value => {
        expect(formatDay(value)).toBe(value);
    });
});
