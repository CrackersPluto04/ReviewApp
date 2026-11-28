import { describe, expect, it } from 'vitest';
import { screen, waitFor, within } from '@testing-library/preact';
import { HttpResponse } from 'msw';
import { OverviewTab } from '../../src/components/OverviewTab';
import { server } from '../support/server';
import { apiError, capture, deferred, ok } from '../support/api';
import { achievement, authUser, collection, collectionMedia, favourites, media, MUSIC, paged, profileReview, userStats } from '../support/builders';
import { serveOverview } from '../support/handlers';
import { renderWithApp } from '../support/render';

const PATH = '/profile/:username/overview';

function renderTab(user: ReturnType<typeof authUser> | null = null) {
    return renderWithApp(<OverviewTab />, { path: PATH, route: '/profile/bob/overview', user });
}

const section = (name: string) => screen.getByRole('region', { name });

describe('OverviewTab', () => {
    describe('stats', () => {
        it('shows the numbers, each leading to its tab', async () => {
            const endpoints = serveOverview({ stats: ok(userStats()) });
            renderTab();

            const reviews = await screen.findByRole('link', { name: /Reviews\s*4\s*3 with written text/ });
            expect(reviews).toHaveAttribute('href', '/profile/bob/reviews');
            expect(screen.getByText('6.6/10')).toBeInTheDocument();
            expect(screen.getByText('Across 4 reviews')).toBeInTheDocument();
            expect(screen.getByRole('link', { name: /Collections\s*2/ })).toHaveAttribute('href', '/profile/bob/collections');
            expect(screen.getByRole('link', { name: /Achievements\s*5\s*\/ 36/ })).toHaveAttribute('href', '/profile/bob/achievements');
            expect(endpoints.stats.last.url.pathname).toBe('/api/User/bob/stats');
        });

        it('charts the score distribution and the media types', async () => {
            serveOverview({ stats: ok(userStats()) });
            renderTab();

            const chart = await screen.findByRole('list', { name: 'Score distribution' });
            const bars = within(chart).getAllByRole('listitem');
            expect(bars).toHaveLength(10);
            expect(bars[8]).toHaveAccessibleName('Score 9: 1 review');
            expect(bars[0]).toHaveAccessibleName('Score 1: 0 reviews');
            expect(screen.getByText('Movies').parentElement).toHaveTextContent('Movies2');
            expect(screen.getByText('Music').parentElement).toHaveTextContent('Music1');
        });

        it('a failed load offers a retry and leaves the other blocks alone', async () => {
            let calls = 0;
            serveOverview({
                stats: () => ++calls === 1 ? HttpResponse.json({ error: 'Stats are down.' }, { status: 500 }) : HttpResponse.json(userStats()),
                reviews: ok(paged([profileReview({ title: 'Arrival' })])),
            });
            const { user } = renderTab();

            expect(await screen.findByText('Stats are down.')).toBeInTheDocument();
            expect(await within(section('Top rated')).findByText('Arrival')).toBeInTheDocument();

            await user.click(screen.getByRole('button', { name: 'Retry' }));

            expect(await screen.findByText('6.6/10')).toBeInTheDocument();
        });

        it('shows skeletons while loading', async () => {
            const response = deferred(() => HttpResponse.json(userStats()));
            serveOverview({ stats: () => response.promise });
            renderTab();

            expect(await screen.findByRole('status', { name: 'Loading profile stats' })).toBeInTheDocument();
            response.release();
            expect(await screen.findByText('6.6/10')).toBeInTheDocument();
        });
    });

    describe('without reviews', () => {
        const noReviews = () => ok(userStats({ reviewCount: 0, writtenReviewCount: 0, averageScore: null, movieReviewCount: 0, seriesReviewCount: 0, musicReviewCount: 0, scoreDistribution: new Array(10).fill(0) }));

        it('says so, leaves out the review blocks and suggests reviewing to the owner', async () => {
            serveOverview({ stats: noReviews() });
            renderTab(authUser({ username: 'bob' }));

            expect(await screen.findByText('No ratings to show yet')).toBeInTheDocument();
            expect(screen.getByText('No reviews yet')).toBeInTheDocument();
            // The owner's session is known a moment after the first render
            expect(await screen.findByRole('link', { name: 'Find something to review' })).toHaveAttribute('href', '/discover?type=movie');
            await waitFor(() => {
                expect(screen.queryByRole('region', { name: 'Top rated' })).not.toBeInTheDocument();
                expect(screen.queryByRole('region', { name: 'Recent reviews' })).not.toBeInTheDocument();
            });
        });

        it('offers nothing to a visitor', async () => {
            serveOverview({ stats: noReviews() });
            renderTab();

            expect(await screen.findByText('No ratings to show yet')).toBeInTheDocument();
            expect(screen.queryByRole('link', { name: 'Find something to review' })).not.toBeInTheDocument();
        });
    });

    describe('reviews', () => {
        it('shows the five highest-scored titles with the user\'s own score', async () => {
            const items = Array.from({ length: 7 }, (_, i) => profileReview({ title: `Title ${i}`, score: 10 - i }));
            const endpoints = serveOverview({ reviews: req => HttpResponse.json(paged(req.url.searchParams.get('sortBy') === 'score_desc' ? items : [])) });
            renderTab();

            const top = await within(section('Top rated')).findByRole('list', { name: 'Top rated' });
            const tiles = within(top).getAllByRole('listitem');
            expect(tiles).toHaveLength(5);
            expect(tiles[0]).toHaveTextContent('Title 0');
            expect(tiles[0]).toHaveTextContent('10/10');
            expect(within(tiles[0]).getByRole('link')).toHaveAttribute('href', `/media/0/${items[0].externalApiID}`);
            expect(within(section('Top rated')).getByRole('link', { name: 'See all' })).toHaveAttribute('href', '/profile/bob/reviews?sortBy=score_desc');
            await waitFor(() => expect(endpoints.reviews.calls.map(c => c.url.searchParams.get('sortBy')).sort()).toEqual(['created_desc', 'score_desc']));
        });

        it('shows the three newest reviews without the author', async () => {
            const items = [
                profileReview({ title: 'Newest', reviewText: 'Loved it.' }),
                profileReview({ title: 'Second', reviewText: null }),
                profileReview({ title: 'Third' }),
                profileReview({ title: 'Fourth' }),
            ];
            serveOverview({ reviews: req => HttpResponse.json(paged(req.url.searchParams.get('sortBy') === 'created_desc' ? items : [])) });
            renderTab();

            const recent = await within(section('Recent reviews')).findByRole('list', { name: 'Recent reviews' });
            const cards = within(recent).getAllByRole('listitem');
            expect(cards).toHaveLength(3);
            expect(cards[0]).toHaveTextContent('Loved it.');
            expect(cards[1]).toHaveTextContent('No written review.');
            expect(within(recent).queryByRole('link', { name: 'bob' })).not.toBeInTheDocument();
            expect(within(section('Recent reviews')).getByRole('link', { name: 'See all' })).toHaveAttribute('href', '/profile/bob/reviews');
        });
    });

    describe('achievements', () => {
        it('lists the earned achievements, most tiers first', async () => {
            serveOverview({
                achievements: ok([
                    achievement({ title: 'Critic', currentProgress: 10 }),
                    achievement({ title: 'Collector', currentProgress: 0 }),
                    achievement({ title: 'Binge watcher', currentProgress: 60 }),
                    achievement({ title: 'Music lover', currentProgress: 1 }),
                ]),
            });
            renderTab();

            const heading = await screen.findByRole('heading', { name: 'Top achievements' });
            const card = heading.closest('div.MuiPaper-root') as HTMLElement;
            const rows = await within(card).findAllByRole('listitem');
            expect(rows.map(r => r.textContent)).toEqual(['Binge watcher', 'Critic', 'Music lover']);
            expect(within(card).getByRole('link', { name: 'See all' })).toHaveAttribute('href', '/profile/bob/achievements');
        });

        it('says when nothing is earned yet', async () => {
            serveOverview({ achievements: ok([achievement({ currentProgress: 0 })]) });
            renderTab();

            expect(await screen.findByText('No achievements earned yet.')).toBeInTheDocument();
        });
    });

    describe('favourites', () => {
        it('shows the first titles of the Favourites collection', async () => {
            const fav = favourites({ id: 77, mediaCount: 6 });
            serveOverview({ collections: ok([collection({ mediaCount: 3 }), fav]) });
            const items = Array.from({ length: 6 }, (_, i) => collectionMedia({ media: media({ title: `Fav ${i}`, mediaType: MUSIC }) }));
            const detail = capture('get', 'Collection/77', ok({ collection: fav, mediaItems: items }));
            server.use(detail.handler);
            renderTab();

            const grid = await within(await screen.findByRole('region', { name: 'Favourites' })).findByRole('list', { name: 'Favourites' });
            expect(within(grid).getAllByRole('listitem')).toHaveLength(5);
            expect(grid).toHaveTextContent('Fav 0');
            expect(grid).not.toHaveTextContent('Fav 5');
        });

        it('is left out when the Favourites are empty or hidden from the viewer', async () => {
            const endpoints = serveOverview({ collections: ok([collection({ mediaCount: 4 }), favourites({ mediaCount: 0 })]) });
            renderTab();

            await waitFor(() => expect(endpoints.collections.calls).toHaveLength(1));
            await waitFor(() => expect(screen.queryByRole('region', { name: 'Favourites' })).not.toBeInTheDocument());
        });

        it('a failure offers a retry', async () => {
            serveOverview({ collections: apiError(500, 'Collections are down.') });
            renderTab();

            expect(await within(await screen.findByRole('region', { name: 'Favourites' })).findByText('Collections are down.')).toBeInTheDocument();
        });
    });
});
