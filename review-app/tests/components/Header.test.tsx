import { describe, expect, it } from 'vitest';
import { screen, waitFor, within } from '@testing-library/preact';
import { Header } from '../../src/components/Header';
import { server } from '../support/server';
import { capture, deferred, ok } from '../support/api';
import { authUser, compactUser, premiumAuthUser } from '../support/builders';
import { currentLocation, currentLocationState, renderWithApp } from '../support/render';
import { stubLocation, stubMatchMedia, stubScreen } from '../support/browser';
import { HttpResponse } from 'msw';

function renderHeader(options: Parameters<typeof renderWithApp>[1] = {}) {
    return renderWithApp(<Header />, options);
}

describe('Header', () => {
    it('navigates with the main links', async () => {
        const { user } = renderHeader({ user: null });

        await user.click(screen.getByRole('link', { name: 'Movies' }));
        expect(currentLocation()).toBe('/discover?type=movie');

        await user.click(screen.getByRole('link', { name: 'Series' }));
        expect(currentLocation()).toBe('/discover?type=series');

        await user.click(screen.getByRole('link', { name: 'Music' }));
        expect(currentLocation()).toBe('/discover/music');

        await user.click(screen.getByRole('link', { name: 'Premium' }));
        expect(currentLocation()).toBe('/premium');

        await user.click(screen.getByRole('link', { name: 'Home' }));
        expect(currentLocation()).toBe('/home');

        await user.click(screen.getByRole('link', { name: 'THE Review App, home' }));
        expect(currentLocation()).toBe('/home');
    });

    it.each([
        ['/home', 'Home'],
        ['/discover?type=movie', 'Movies'],
        ['/discover', 'Movies'],
        ['/discover?type=series', 'Series'],
        ['/discover/music', 'Music'],
        ['/premium', 'Premium'],
    ])('marks the link of %s as the current page', (route, name) => {
        renderHeader({ user: null, route });

        expect(screen.getByRole('link', { name })).toHaveAttribute('aria-current', 'page');
        expect(screen.getAllByRole('link').filter(link => link.getAttribute('aria-current') === 'page')).toHaveLength(1);
    });

    it('links logged-in users to camera recognition', async () => {
        const { user } = renderHeader({ user: authUser() });

        await user.click(await screen.findByRole('link', { name: 'Recognize' }));

        expect(currentLocation()).toBe('/recognize');
    });

    it('has no camera recognition link for visitors', () => {
        renderHeader({ user: null });

        expect(screen.queryByRole('link', { name: 'Recognize' })).not.toBeInTheDocument();
    });

    it('shows a spinner while the session is being checked', async () => {
        const response = deferred(() => HttpResponse.json({}, { status: 401 }));
        server.use(capture('get', 'Auth/check-auth', () => response.promise).handler);
        renderHeader();

        expect(screen.getByRole('progressbar')).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'Log in' })).not.toBeInTheDocument();

        response.release();
        expect(await screen.findByRole('button', { name: 'Log in' })).toBeInTheDocument();
    });

    it('sends a visitor to login, remembering where they were', async () => {
        const { user } = renderHeader({ user: null, route: '/media/movie/42?tab=x' });

        await user.click(await screen.findByRole('button', { name: 'Log in' }));

        expect(currentLocation()).toBe('/login');
        expect(currentLocationState().returnTo).toMatchObject({ pathname: '/media/movie/42', search: '?tab=x' });
        expect(screen.queryByRole('button', { name: /notifications/i })).not.toBeInTheDocument();
    });

    describe('theme menu', () => {
        it('follows the system by default and remembers a chosen mode', async () => {
            const { user } = renderHeader({ user: null });

            await user.click(screen.getByRole('button', { name: 'Theme' }));
            expect(screen.getByRole('menuitemradio', { name: 'System' })).toHaveAttribute('aria-checked', 'true');

            await user.click(screen.getByRole('menuitemradio', { name: 'Dark' }));

            expect(localStorage.getItem('theme')).toBe('dark');
            expect(screen.getByTestId('DarkModeOutlinedIcon')).toBeInTheDocument();
            await user.click(screen.getByRole('button', { name: 'Theme' }));
            expect(screen.getByRole('menuitemradio', { name: 'Dark' })).toHaveAttribute('aria-checked', 'true');
        });

        it('starts from a mode stored by an earlier version', async () => {
            localStorage.setItem('theme', 'light');
            const { user } = renderHeader({ user: null });

            expect(screen.getByTestId('LightModeOutlinedIcon')).toBeInTheDocument();
            await user.click(screen.getByRole('button', { name: 'Theme' }));
            expect(screen.getByRole('menuitemradio', { name: 'Light' })).toHaveAttribute('aria-checked', 'true');
        });

        it('treats an unknown stored value as System', async () => {
            localStorage.setItem('theme', 'purple');
            const { user } = renderHeader({ user: null });

            await user.click(screen.getByRole('button', { name: 'Theme' }));

            expect(screen.getByRole('menuitemradio', { name: 'System' })).toHaveAttribute('aria-checked', 'true');
        });

        it('uses dark mode when the system asks for it', () => {
            stubMatchMedia(query => query.includes('prefers-color-scheme: dark'));
            renderHeader({ user: null });

            // The System icon stays; the page itself is dark
            expect(screen.getByTestId('SettingsBrightnessOutlinedIcon')).toBeInTheDocument();
            expect(getComputedStyle(document.body).backgroundColor).toBe('rgb(29, 27, 25)');
        });
    });

    describe('logged in', () => {
        it('shows the bell and the account menu instead of Login', async () => {
            renderHeader({ user: authUser() });

            expect(await screen.findByRole('button', { name: 'Account menu' })).toBeInTheDocument();
            expect(screen.getByRole('button', { name: 'Notifications' })).toBeInTheDocument();
            expect(screen.queryByRole('button', { name: 'Log in' })).not.toBeInTheDocument();
        });

        it('opens the profile tabs from the menu', async () => {
            const { user } = renderHeader({ user: authUser({ username: 'a b' }) });

            for (const [item, tab] of [['My Profile', 'overview'], ['Reviews', 'reviews'], ['Collections', 'collections'], ['Achievements', 'achievements']]) {
                await user.click(await screen.findByRole('button', { name: 'Account menu' }));
                await user.click(screen.getByRole('menuitem', { name: item }));
                expect(currentLocation()).toBe(`/profile/a%20b/${tab}`);
                await waitFor(() => expect(screen.queryByRole('menu')).not.toBeInTheDocument());
            }
        });

        it('offers Premium to a Free user', async () => {
            const { user } = renderHeader({ user: authUser() });
            await user.click(await screen.findByRole('button', { name: 'Account menu' }));

            await user.click(screen.getByRole('menuitem', { name: 'Get Premium' }));

            expect(currentLocation()).toBe('/premium');
        });

        it('marks a subscriber and offers to manage the subscription', async () => {
            const { user } = renderHeader({ user: premiumAuthUser() });

            await user.click(await screen.findByRole('button', { name: 'Account menu (Premium)' }));

            expect(within(screen.getByRole('menu')).getByRole('menuitem', { name: 'Manage subscription' })).toBeInTheDocument();
        });

        it('logs out and reloads the app from the start', async () => {
            const location = stubLocation('https://localhost:5173/profile/alice/overview');
            const logout = capture('post', 'Auth/logout', ok({}));
            server.use(logout.handler);
            const { user } = renderHeader({ user: authUser() });
            await user.click(await screen.findByRole('button', { name: 'Account menu' }));

            await user.click(screen.getByRole('menuitem', { name: 'Logout' }));

            await waitFor(() => expect(location.href).toBe('/'));
            expect(logout.calls).toHaveLength(1);
        });
    });

    describe('on medium screens', () => {
        it('shows Recognize and Premium as named icon links', async () => {
            stubScreen('medium');
            const { user } = renderHeader({ user: authUser(), route: '/premium' });

            expect(screen.getByRole('link', { name: 'Movies' })).toBeInTheDocument();
            expect(screen.getByRole('link', { name: 'Premium' })).toHaveAttribute('aria-current', 'page');
            await user.click(await screen.findByRole('link', { name: 'Recognize' }));
            expect(currentLocation()).toBe('/recognize');
        });

        it('opens the user search from a button and closes it with Escape', async () => {
            stubScreen('medium');
            const { user } = renderHeader({ user: null });
            expect(screen.queryByPlaceholderText('Find users...')).not.toBeInTheDocument();

            await user.click(screen.getByRole('button', { name: 'Find users' }));

            const field = screen.getByPlaceholderText('Find users...');
            await waitFor(() => expect(field).toHaveFocus());
            expect(screen.queryByRole('link', { name: 'Movies' })).not.toBeInTheDocument();

            await user.keyboard('{Escape}');

            expect(screen.queryByPlaceholderText('Find users...')).not.toBeInTheDocument();
            expect(screen.getByRole('link', { name: 'Movies' })).toBeInTheDocument();
        });

        it('closes the search after a user is chosen', async () => {
            stubScreen('medium');
            server.use(capture('get', 'User/search', ok([compactUser({ username: 'bob' })])).handler);
            const { user } = renderHeader({ user: null });

            await user.click(screen.getByRole('button', { name: 'Find users' }));
            await user.type(screen.getByPlaceholderText('Find users...'), 'bo');
            await user.click(await screen.findByText('bob'));

            expect(currentLocation()).toBe('/profile/bob/overview');
            await waitFor(() => expect(screen.queryByPlaceholderText('Find users...')).not.toBeInTheDocument());
        });

        it('closes the search with its back button', async () => {
            stubScreen('medium');
            const { user } = renderHeader({ user: null });

            await user.click(screen.getByRole('button', { name: 'Find users' }));
            await user.click(screen.getByRole('button', { name: 'Close search' }));

            expect(screen.getByRole('button', { name: 'Find users' })).toBeInTheDocument();
        });
    });

    describe('on small screens', () => {
        it('leaves the main navigation to the bottom bar', async () => {
            stubScreen('small');
            renderHeader({ user: authUser() });

            expect(await screen.findByRole('button', { name: 'Account menu' })).toBeInTheDocument();
            expect(screen.getByRole('button', { name: 'Notifications' })).toBeInTheDocument();
            expect(screen.getByRole('button', { name: 'Find users' })).toBeInTheDocument();
            expect(screen.queryByRole('navigation', { name: 'Main' })).not.toBeInTheDocument();
            expect(screen.queryByRole('link', { name: 'Premium' })).not.toBeInTheDocument();
            expect(screen.queryByRole('button', { name: 'Theme' })).not.toBeInTheDocument();
        });

        it('moves Recognize, Premium and the theme into the account menu', async () => {
            stubScreen('small');
            const { user } = renderHeader({ user: authUser() });
            await user.click(await screen.findByRole('button', { name: 'Account menu' }));

            await user.click(screen.getByRole('menuitemradio', { name: 'Dark' }));
            expect(localStorage.getItem('theme')).toBe('dark');

            await user.click(screen.getByRole('button', { name: 'Account menu' }));
            expect(screen.getByRole('menuitemradio', { name: 'Dark' })).toHaveAttribute('aria-checked', 'true');
            expect(screen.getByRole('menuitem', { name: 'Get Premium' })).toBeInTheDocument();
            await user.click(screen.getByRole('menuitem', { name: 'Recognize' }));
            expect(currentLocation()).toBe('/recognize');
        });

        it('keeps the theme and the search for visitors, and leaves Log in to the bottom bar', async () => {
            stubScreen('small');
            const { user } = renderHeader({ user: null });

            expect(screen.getByRole('button', { name: 'Find users' })).toBeInTheDocument();
            expect(screen.queryByRole('button', { name: 'Log in' })).not.toBeInTheDocument();

            await user.click(screen.getByRole('button', { name: 'Theme' }));
            expect(screen.getByRole('menuitemradio', { name: 'System' })).toBeInTheDocument();
        });
    });
});
