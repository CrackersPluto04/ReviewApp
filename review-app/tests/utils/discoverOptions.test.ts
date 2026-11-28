import { describe, expect, it } from 'vitest';
import { genreOptions, marketName, sortOptions, SPOTIFY_GENRES, switchDiscoverType } from '../../src/utils/discoverOptions';

describe('discover options', () => {
    it('offers each type its own TMDb sort keys in the same order', () => {
        expect(sortOptions('movie').map(o => o.value)).toEqual([
            'popularity.desc', 'popularity.asc', 'primary_release_date.desc', 'primary_release_date.asc', 'title.asc', 'title.desc',
        ]);
        expect(sortOptions('series').map(o => o.value)).toEqual([
            'popularity.desc', 'popularity.asc', 'first_air_date.desc', 'first_air_date.asc', 'name.asc', 'name.desc',
        ]);
        expect(sortOptions('movie').map(o => o.label)).toEqual(sortOptions('series').map(o => o.label));
    });

    it('has separate genre lists', () => {
        expect(genreOptions('movie').find(g => g.value === '27')?.label).toBe('Horror');
        expect(genreOptions('series').find(g => g.value === '27')).toBeUndefined();
    });

    it.each([
        ['the same order with the other key', { sortBy: 'primary_release_date.asc', withGenres: '' }, 'series', { sortBy: 'first_air_date.asc', withGenres: '' }],
        ['a shared sort key', { sortBy: 'popularity.asc', withGenres: '' }, 'series', { sortBy: 'popularity.asc', withGenres: '' }],
        ['a genre both types have', { sortBy: 'name.desc', withGenres: '18' }, 'movie', { sortBy: 'title.desc', withGenres: '18' }],
        ['no genre the other type lacks', { sortBy: 'title.asc', withGenres: '27' }, 'series', { sortBy: 'name.asc', withGenres: '' }],
        ['the default for an unknown sort', { sortBy: 'vote_count.desc', withGenres: '' }, 'movie', { sortBy: 'popularity.desc', withGenres: '' }],
    ] as const)('switching type keeps %s', (_, from, to, expected) => {
        expect(switchDiscoverType(from, to)).toEqual(expected);
    });

    it('labels the music genre seeds readably', () => {
        const label = (value: string) => SPOTIFY_GENRES.find(g => g.value === value)?.label;
        expect(label('r-n-b')).toBe('R&B');
        expect(label('edm')).toBe('EDM');
        expect(label('k-pop')).toBe('K-pop');
        expect(label('jazz')).toBe('Jazz');
    });

    it('names a market by its country', () => {
        expect(marketName('HU')).toBe('Hungary');
        expect(marketName('GB')).toBe('United Kingdom');
    });
});
