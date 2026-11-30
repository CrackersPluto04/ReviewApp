import { describe, expect, it } from 'vitest';
import { screen, within } from '@testing-library/preact';
import { BottomNav } from '../../src/components/BottomNav';
import { authUser } from '../support/builders';
import { currentLocation, currentLocationState, renderWithApp } from '../support/render';

function renderNav(options: Parameters<typeof renderWithApp>[1] = {}) {
    const { user } = renderWithApp(<BottomNav />, options);
    return { user, nav: within(screen.getByRole('navigation', { name: 'Main' })) };
}

const marked = (nav: ReturnType<typeof within>) =>
    nav.getAllByRole('link').filter(link => link.getAttribute('aria-current') === 'page').map(link => link.textContent);

describe('BottomNav', () => {
    it('leads to the main destinations', async () => {
        const { user, nav } = renderNav({ user: null });

        for (const [name, url] of [['Movies', '/discover?type=movie'], ['Series', '/discover?type=series'], ['Music', '/discover/music'], ['Home', '/home']]) {
            await user.click(nav.getByRole('link', { name }));
            expect(currentLocation()).toBe(url);
        }
    });

    it.each([
        ['/home', ['Home']],
        ['/discover', ['Movies']],
        ['/discover?type=series', ['Series']],
        ['/discover/music', ['Music']],
        ['/premium', []],
    ])('marks the destination of %s', (route, expected) => {
        const { nav } = renderNav({ user: null, route });

        expect(marked(nav)).toEqual(expected);
    });

    it('takes a visitor to the login page, remembering where they were', async () => {
        const { user, nav } = renderNav({ user: null, route: '/discover/music?genre=rock' });

        await user.click(await nav.findByRole('button', { name: 'Log in' }));

        expect(currentLocation()).toBe('/login');
        expect(currentLocationState()).toMatchObject({ returnTo: { pathname: '/discover/music', search: '?genre=rock' } });
    });

    it('leads a logged-in user to their own profile, marked on any of its tabs', async () => {
        const { nav } = renderNav({ user: authUser({ username: 'a b' }), route: '/profile/a%20b/collections' });

        const profile = await nav.findByRole('link', { name: 'Profile' });
        expect(profile).toHaveAttribute('href', '/profile/a%20b/overview');
        expect(profile).toHaveAttribute('aria-current', 'page');
        expect(nav.queryByRole('button', { name: 'Log in' })).not.toBeInTheDocument();
    });

    it('does not mark Profile on someone else\'s profile', async () => {
        const { nav } = renderNav({ user: authUser({ username: 'alice' }), route: '/profile/bob/overview' });

        expect(await nav.findByRole('link', { name: 'Profile' })).not.toHaveAttribute('aria-current');
    });
});
