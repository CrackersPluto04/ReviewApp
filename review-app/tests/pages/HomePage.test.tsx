import { describe, expect, it } from 'vitest';
import { screen, within } from '@testing-library/preact';
import { HomePage, POPULAR_ROW_SIZE, RECENT_REVIEW_COUNT } from '../../src/pages/HomePage';
import { apiError, deferred, networkError, ok } from '../support/api';
import { album, authUser, feedReview, movie, paged, series } from '../support/builders';
import { muteConsoleError } from '../support/browser';
import { serveHome } from '../support/handlers';
import { currentLocation, renderWithApp } from '../support/render';

const row = (name: string) => screen.findByRole('region', { name });

describe('HomePage', () => {
    it('welcomes and searches with a type picker', async () => {
        serveHome();
        const { user } = renderWithApp(<HomePage />);

        expect(screen.getByRole('heading', { name: /Welcome to THE Review App!/ })).toBeInTheDocument();
        await user.type(screen.getByPlaceholderText('Search for a piece of media...'), 'dune');
        await user.click(screen.getByRole('combobox'));
        await user.click(screen.getByRole('option', { name: 'Movies' }));
        await user.click(screen.getByRole('button', { name: 'Search' }));

        expect(currentLocation()).toBe('/search?q=dune&type=movie&page=1');
    });

    it('asks the default discover lists and the newest reviews', async () => {
        const home = serveHome();
        renderWithApp(<HomePage />);
        await screen.findByText('No reviews yet. Be the first to write one!');

        expect(Object.fromEntries(home.movies.last.url.searchParams)).toEqual({ page: '1', sortBy: 'popularity.desc' });
        expect(Object.fromEntries(home.series.last.url.searchParams)).toEqual({ page: '1', sortBy: 'popularity.desc' });
        expect(Object.fromEntries(home.music.last.url.searchParams)).toEqual({ page: '1', genre: 'pop', market: 'US' });
        expect(Object.fromEntries(home.reviews.last.url.searchParams)).toEqual({ count: String(RECENT_REVIEW_COUNT) });
    });

    it('shows the first titles of each popular list as poster tiles', async () => {
        const movies = Array.from({ length: 20 }, (_, i) => movie({ title: `Movie title ${i}` }));
        serveHome({
            movies: ok(paged(movies)),
            series: ok(paged([series({ title: 'Severance' })])),
            music: ok(paged([album({ title: 'Discovery', creator: 'Daft Punk' })])),
        });
        renderWithApp(<HomePage />);

        const movieRow = await row('Popular movies');
        expect(await within(movieRow).findAllByRole('link', { name: /Movie title/ })).toHaveLength(POPULAR_ROW_SIZE);
        expect(within(await row('Popular series')).getByText('Severance')).toBeInTheDocument();
        expect(within(await row('Popular music')).getByText('Daft Punk')).toBeInTheDocument();
    });

    it('opens a title from its tile', async () => {
        serveHome({ movies: ok(paged([movie({ title: 'Arrival', externalApiID: 'tmdb-1' })])) });
        const { user } = renderWithApp(<HomePage />);

        await user.click(await screen.findByText('Arrival'));

        expect(currentLocation()).toBe('/media/0/tmdb-1');
    });

    it('links every row to its full list', async () => {
        serveHome();
        renderWithApp(<HomePage />);

        expect(await screen.findByRole('link', { name: 'See all popular movies' })).toHaveAttribute('href', '/discover?type=movie');
        expect(screen.getByRole('link', { name: 'See all popular series' })).toHaveAttribute('href', '/discover?type=series');
        expect(screen.getByRole('link', { name: 'See all popular music' })).toHaveAttribute('href', '/discover/music');
    });

    it('shows loading placeholders until a block arrives', async () => {
        const movies = deferred(() => ok(paged([movie({ title: 'Arrival' })])));
        serveHome({ movies: () => movies.promise });
        renderWithApp(<HomePage />);

        expect(await row('Popular movies (loading)')).toBeInTheDocument();
        // The other blocks don't wait for it
        expect(await screen.findByText('No reviews yet. Be the first to write one!')).toBeInTheDocument();

        movies.release();
        expect(await screen.findByText('Arrival')).toBeInTheDocument();
        expect(screen.queryByRole('region', { name: 'Popular movies (loading)' })).not.toBeInTheDocument();
    });

    it('keeps the other blocks when one fails, and retries it', async () => {
        let fail = true;
        serveHome({
            movies: () => fail ? apiError(503, 'TMDb is unavailable.') : ok(paged([movie({ title: 'Arrival' })])),
            series: ok(paged([series({ title: 'Severance' })])),
            reviews: ok([feedReview({ title: 'Dune' })]),
        });
        const { user } = renderWithApp(<HomePage />);

        expect(await screen.findByText('TMDb is unavailable.')).toBeInTheDocument();
        expect(await screen.findByText('Severance')).toBeInTheDocument();
        expect(await screen.findByText('Dune')).toBeInTheDocument();

        fail = false;
        await user.click(screen.getByRole('button', { name: 'Retry' }));

        expect(await screen.findByText('Arrival')).toBeInTheDocument();
        expect(screen.queryByText('TMDb is unavailable.')).not.toBeInTheDocument();
    });

    it('explains a network failure', async () => {
        muteConsoleError();
        serveHome({ reviews: networkError() });
        renderWithApp(<HomePage />);

        expect(await screen.findByText('Network error while reaching reviews.')).toBeInTheDocument();
    });

    describe('recent reviews', () => {
        it('lists the newest reviews with author, media, score and replies', async () => {
            serveHome({
                reviews: ok([
                    feedReview({ username: 'alice', title: 'Dune', score: 9, reviewText: 'A spectacle.', replyCount: 2, createdAt: '2026-03-10' }),
                    feedReview({ username: 'bob', title: 'Cats', score: 2, reviewText: null, pros: null, cons: 'Everything.', replyCount: 1 }),
                ]),
            });
            renderWithApp(<HomePage />);

            const list = await screen.findByRole('list', { name: 'Recent reviews' });
            const [dune, cats] = within(list).getAllByRole('listitem');
            expect(within(dune).getByText('9/10')).toBeInTheDocument();
            expect(within(dune).getByText('Great')).toBeInTheDocument();
            expect(within(dune).getByText('A spectacle.')).toBeInTheDocument();
            expect(within(dune).getByText(/Mar 10, 2026/)).toBeInTheDocument();
            expect(within(dune).getByText('2 replies')).toBeInTheDocument();
            // Without a review text the snippet falls back to the pros, then the cons
            expect(within(cats).getByText('Cons: Everything.')).toBeInTheDocument();
            expect(within(cats).getByText('Poor')).toBeInTheDocument();
            expect(within(cats).getByText('1 reply')).toBeInTheDocument();
        });

        it('opens the review, the media and the author', async () => {
            serveHome({ reviews: ok([feedReview({ id: 12, username: 'alice', title: 'Dune', mediaType: 0, externalApiID: 'tmdb-9', reviewText: 'A spectacle.' })]) });
            const { user } = renderWithApp(<HomePage />);

            await user.click(await screen.findByText('A spectacle.'));
            expect(currentLocation()).toBe('/review/12');

            await user.click(screen.getByRole('link', { name: 'Dune' }));
            expect(currentLocation()).toBe('/media/0/tmdb-9');

            await user.click(screen.getByRole('link', { name: 'alice' }));
            expect(currentLocation()).toBe('/profile/alice');
        });

        it('opens the review from anywhere on the card', async () => {
            serveHome({ reviews: ok([feedReview({ id: 12, replyCount: 3 })]) });
            const { user } = renderWithApp(<HomePage />);

            await user.click(await screen.findByText('3 replies'));

            expect(currentLocation()).toBe('/review/12');
        });
    });

    describe('call to action', () => {
        it('invites visitors to log in', async () => {
            serveHome();
            const { user } = renderWithApp(<HomePage />, { user: null });

            await user.click(await screen.findByRole('button', { name: 'Log in or sign up to start reviewing' }));

            expect(currentLocation()).toBe('/login');
        });

        it('points logged-in users to discovery and recognition', async () => {
            serveHome();
            const { user } = renderWithApp(<HomePage />, { user: authUser() });

            await user.click(await screen.findByRole('button', { name: 'Recognize from a photo' }));
            expect(currentLocation()).toBe('/recognize');

            expect(screen.getByRole('button', { name: 'Find something to review' })).toBeInTheDocument();
        });
    });
});
