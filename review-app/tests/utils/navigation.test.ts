import { describe, expect, it } from 'vitest';
import { isOwnProfile, NAV_LINKS, profilePath } from '../../src/utils/navigation';

const activeAt = (url: string) => {
    const { pathname, searchParams } = new URL(url, 'https://localhost');
    return NAV_LINKS.filter(link => link.active(pathname, searchParams)).map(link => link.label);
};

describe('navigation', () => {
    it.each([
        ['/home', ['Home']],
        ['/discover', ['Movies']],
        ['/discover?type=movie&page=2', ['Movies']],
        ['/discover?type=series', ['Series']],
        ['/discover/music?genre=rock', ['Music']],
        ['/premium', []],
        ['/media/0/123', []],
    ])('%s marks %j', (url, labels) => {
        expect(activeAt(url)).toEqual(labels);
    });

    it('builds encoded profile paths', () => {
        expect(profilePath('a b')).toBe('/profile/a%20b');
    });

    it('recognises the user\'s own profile and its tabs, not someone else\'s', () => {
        expect(isOwnProfile('/profile/a%20b', 'a b')).toBe(true);
        expect(isOwnProfile('/profile/a%20b/collections', 'a b')).toBe(true);
        expect(isOwnProfile('/profile/a%20bc/overview', 'a b')).toBe(false);
        expect(isOwnProfile('/profile/bob/overview', 'a b')).toBe(false);
    });
});
