import { describe, expect, it } from 'vitest';
import { screen, waitFor } from '@testing-library/preact';
import { useNavigate } from 'react-router-dom';
import { MediaReviewPage } from '../../src/pages/MediaReviewPage';
import { server } from '../support/server';
import { apiError, capture } from '../support/api';
import { movie, review } from '../support/builders';
import { currentLocation, renderWithApp } from '../support/render';
import { serveMediaReviews, serveStats } from '../support/handlers';
import { stubScreen } from '../support/browser';

const PATH = '/media/:mediaType/:externalApiId';

const arrival = movie({ externalApiID: 'tmdb-1', title: 'Arrival', overview: 'Aliens arrive.' });

const sortSelect = () => screen.getByRole('combobox', { name: /^Sort by/ });
const writtenOnly = () => screen.getByRole('switch', { name: 'Only written reviews' });

describe('MediaReviews', () => {
    function renderReviews(search = '', media = arrival) {
        serveStats();
        return renderWithApp(<MediaReviewPage />, { path: PATH, route: { pathname: `/media/${media.mediaType}/${media.externalApiID}`, search, state: { media } } as any });
    }

    it('shows the public reviews of the media', async () => {
        const reviews = serveMediaReviews([review({ username: 'bob', reviewText: 'Loved it.', score: 9 })], { totalCount: 1 });
        renderReviews();

        expect(await screen.findByText('Loved it.')).toBeInTheDocument();
        expect(screen.getByRole('heading', { name: 'Reviews (1)' })).toBeInTheDocument();
        expect(Object.fromEntries(reviews.last.url.searchParams)).toEqual({ page: '1', sortBy: 'created_desc', minScore: '1', maxScore: '10' });
        expect(reviews.last.url.pathname).toBe('/api/Review/media/0/tmdb-1');
    });

    it('shows loading placeholders until the reviews arrive', async () => {
        serveMediaReviews([review()]);
        renderReviews();

        expect(screen.getByRole('status', { name: 'Loading reviews' })).toBeInTheDocument();
        expect(await screen.findByText('Really good.')).toBeInTheDocument();
        expect(screen.queryByRole('status', { name: 'Loading reviews' })).not.toBeInTheDocument();
    });

    it('invites the first review when there is none', async () => {
        serveMediaReviews([]);
        const { user } = renderReviews();

        expect(await screen.findByText('No reviews yet')).toBeInTheDocument();
        await user.click(screen.getAllByRole('button', { name: 'Rate & review' }).slice(-1)[0]);

        expect(currentLocation()).toBe('/media/0/tmdb-1?tab=review');
    });

    it('reads the filters and page from the URL', async () => {
        const reviews = serveMediaReviews([review()], { totalPages: 3 });
        renderReviews('?page=2&sortBy=score_desc&minScore=4.5&maxScore=9&hasWrittenText=true');

        await screen.findByText('Really good.');
        expect(Object.fromEntries(reviews.last.url.searchParams)).toEqual({
            page: '2', sortBy: 'score_desc', minScore: '4.5', maxScore: '9', hasWrittenText: 'true',
        });
        expect(screen.getByText('Score range: 4.5 - 9')).toBeInTheDocument();
        expect(writtenOnly()).toBeChecked();
    });

    it('applies the filters from page 1, keeping the media in the router state', async () => {
        const reviews = serveMediaReviews([review()], { totalPages: 2 });
        const { user } = renderReviews('?tab=details&page=2');
        await screen.findByText('Really good.');

        await user.click(sortSelect());
        await user.click(screen.getByRole('option', { name: 'Lowest score' }));
        await user.click(writtenOnly());
        await user.click(screen.getByRole('button', { name: 'Apply' }));

        expect(currentLocation()).toBe('/media/0/tmdb-1?sortBy=score_asc&minScore=1&maxScore=10&hasWrittenText=true&page=1');
        await waitFor(() => expect(reviews.last.url.searchParams.get('sortBy')).toBe('score_asc'));
        // Still rendered from the state, not refetched
        expect(screen.getByRole('heading', { name: 'Arrival' })).toBeInTheDocument();
    });

    it('moves the score range with the keyboard', async () => {
        serveMediaReviews([review()]);
        const { user } = renderReviews();
        await screen.findByText('Really good.');

        screen.getByRole('slider', { name: 'Lowest score' }).focus();
        await user.keyboard('{ArrowRight}{ArrowRight}');
        await user.click(screen.getByRole('button', { name: 'Apply' }));

        expect(screen.getByText('Score range: 2 - 10')).toBeInTheDocument();
        expect(currentLocation()).toContain('minScore=2&maxScore=10');
    });

    it('clears the filters back to the reviews tab', async () => {
        serveMediaReviews([review()]);
        const { user } = renderReviews('?sortBy=score_desc&minScore=5&hasWrittenText=true');
        await screen.findByText('Really good.');

        await user.click(screen.getByRole('button', { name: 'Clear' }));

        expect(currentLocation()).toBe('/media/0/tmdb-1?tab=details');
        expect(screen.getByText('Score range: 1 - 10')).toBeInTheDocument();
        expect(writtenOnly()).not.toBeChecked();
    });

    it('pages through the reviews, back to the section heading', async () => {
        serveMediaReviews([review()], { totalPages: 3 });
        const { user } = renderReviews();
        await screen.findByText('Really good.');

        await user.click(screen.getByRole('button', { name: 'Go to page 2' }));

        expect(currentLocation()).toBe('/media/0/tmdb-1?page=2');
        expect(Element.prototype.scrollIntoView).toHaveBeenCalled();
    });

    it('shows the error of the review list, with a retry', async () => {
        let fail = true;
        server.use(capture('get', 'Review/media/:t/:id', () => fail ? apiError(500, 'Reviews are down.') : Response.json({ items: [review()], totalCount: 1, totalPages: 1 })).handler);
        const { user } = renderReviews();

        expect(await screen.findByText('Reviews are down.')).toBeInTheDocument();
        fail = false;
        await user.click(screen.getByRole('button', { name: 'Retry' }));
        expect(await screen.findByText('Really good.')).toBeInTheDocument();
    });

    it('a filter that matches nothing can still be changed or cleared', async () => {
        serveMediaReviews([]);
        const { user } = renderReviews('?minScore=9.5');

        expect(await screen.findByText('No reviews match these filters')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Clear' })).toBeEnabled();
        expect(screen.getByRole('button', { name: 'Apply' })).toBeEnabled();

        await user.click(screen.getByRole('button', { name: 'Clear filters' }));
        expect(currentLocation()).toBe('/media/0/tmdb-1?tab=details');
    });

    it('the filter panel follows the URL (e.g. the browser\'s Back button)', async () => {
        function Back() {
            const navigate = useNavigate();
            return <button onClick={() => navigate(-1)}>back</button>;
        }
        serveStats();
        serveMediaReviews([review()]);
        const { user } = renderWithApp(<><MediaReviewPage /><Back /></>, {
            path: PATH, route: { pathname: '/media/0/tmdb-1', state: { media: arrival } },
        });
        await screen.findByText('Really good.');
        await user.click(writtenOnly());
        await user.click(screen.getByRole('button', { name: 'Apply' }));
        await waitFor(() => expect(currentLocation()).toContain('hasWrittenText=true'));

        await user.click(screen.getByRole('button', { name: 'back' }));

        await waitFor(() => expect(currentLocation()).toBe('/media/0/tmdb-1'));
        await waitFor(() => expect(writtenOnly()).not.toBeChecked());
    });

    it('shows the reviews with their author, dates and verdict', async () => {
        serveMediaReviews([review({ username: 'bob', score: 3.5, createdAt: '2026-03-10T12:00:00Z', updatedAt: '2026-04-02T08:00:00Z', pros: 'Music', cons: null, reviewText: null })]);
        const { user } = renderReviews();

        expect(await screen.findByText('Mar 10, 2026 · edited Apr 2, 2026')).toBeInTheDocument();
        expect(screen.getByText('3.5/10')).toBeInTheDocument();
        expect(screen.getByText('Poor')).toBeInTheDocument();
        expect(screen.getByText('No written review.')).toBeInTheDocument();
        expect(screen.getByText('Music')).toBeInTheDocument();

        await user.click(screen.getByRole('link', { name: 'bob' }));
        expect(currentLocation()).toBe('/profile/bob');
    });

    describe('on smaller screens', () => {
        it('collapses the filters above the list on tablets, open while a filter is set', async () => {
            stubScreen('medium');
            serveMediaReviews([review()]);
            renderReviews('?sortBy=score_desc&minScore=1&maxScore=10');

            expect(await screen.findByText('Really good.')).toBeInTheDocument();
            expect(screen.getByRole('button', { name: 'Sort & filter, 1 active' })).toHaveAttribute('aria-expanded', 'true');
            expect(sortSelect()).toHaveTextContent('Highest score');
        });

        it('filters from a sheet on phones', async () => {
            stubScreen('small');
            const reviews = serveMediaReviews([review()]);
            const { user } = renderReviews();
            expect(await screen.findByText('Really good.')).toBeInTheDocument();
            expect(screen.queryByRole('switch', { name: 'Only written reviews' })).not.toBeInTheDocument();

            await user.click(screen.getByRole('button', { name: 'Sort & filter' }));
            await user.click(writtenOnly());
            await user.click(screen.getByRole('button', { name: 'Apply' }));

            await waitFor(() => expect(reviews.last.url.searchParams.get('hasWrittenText')).toBe('true'));
            await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Sort & filter' })).not.toBeInTheDocument());
            expect(screen.getByRole('button', { name: 'Sort & filter, 1 active' })).toBeInTheDocument();
        });
    });
});
