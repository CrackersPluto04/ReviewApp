import { describe, expect, it } from 'vitest';
import { screen } from '@testing-library/preact';
import { HttpResponse } from 'msw';
import { useNavigate } from 'react-router-dom';
import { MediaReviewPage } from '../../src/pages/MediaReviewPage';
import { server } from '../support/server';
import { apiError, capture, deferred, ok } from '../support/api';
import { album, authUser, movie } from '../support/builders';
import { currentLocation, renderWithApp } from '../support/render';
import { serveMediaReviews, serveStats } from '../support/handlers';

const PATH = '/media/:mediaType/:externalApiId';

const arrival = movie({ externalApiID: 'tmdb-1', title: 'Arrival', overview: 'Aliens arrive.', releaseDate: '2016-11-10' });

function serveDetails(respond: Response | (() => Response | Promise<Response>)) {
    const endpoint = capture('get', 'Media/media/:mediaType/:externalApiId', respond);
    server.use(endpoint.handler);
    return endpoint;
}

function serveNoReview() {
    server.use(capture('get', 'Review/check', ok({ hasReviewed: false, reviewData: null })).handler);
}

describe('MediaReviewPage', () => {
    it('shows the media from the router state without fetching it', async () => {
        const details = serveDetails(ok(arrival));
        serveStats();
        serveMediaReviews([]);
        renderWithApp(<MediaReviewPage />, { path: PATH, route: { pathname: '/media/0/tmdb-1', state: { media: arrival } } });

        expect(screen.getByRole('heading', { level: 1, name: 'Arrival' })).toBeInTheDocument();
        expect(screen.getByText('Movie · Nov 10, 2016')).toBeInTheDocument();
        expect(screen.getByText('Aliens arrive.')).toBeInTheDocument();
        expect(await screen.findByText('No reviews yet')).toBeInTheDocument();
        expect(details.calls).toHaveLength(0);
    });

    it('says when nobody rated the title yet', async () => {
        serveStats();
        serveMediaReviews([]);
        renderWithApp(<MediaReviewPage />, { path: PATH, route: { pathname: '/media/0/tmdb-1', state: { media: arrival } } });

        expect(await screen.findByText('Not rated yet')).toBeInTheDocument();
    });

    it('shows the community score in the hero', async () => {
        serveStats({ averageScore: 8.4, reviewCount: 12 });
        serveMediaReviews([]);
        renderWithApp(<MediaReviewPage />, { path: PATH, route: { pathname: '/media/0/tmdb-1', state: { media: arrival } } });

        expect(await screen.findByText('8.4/10')).toBeInTheDocument();
        expect(screen.getByText('average of 12 reviews')).toBeInTheDocument();
    });

    it('shows the artist of an album', async () => {
        serveStats();
        serveMediaReviews([]);
        const discovery = album({ title: 'Discovery', creator: 'Daft Punk' });
        renderWithApp(<MediaReviewPage />, { path: PATH, route: { pathname: `/media/2/${discovery.externalApiID}`, state: { media: discovery } } });

        expect(screen.getByText('Daft Punk')).toBeInTheDocument();
        await screen.findByText('No reviews yet');
    });

    it('loads the media when opened from a link', async () => {
        const response = deferred(() => HttpResponse.json(arrival));
        const details = serveDetails(() => response.promise);
        serveStats();
        serveMediaReviews([]);
        renderWithApp(<MediaReviewPage />, { path: PATH, route: '/media/movie/tmdb-1' });

        expect(screen.getByRole('status', { name: 'Loading title' })).toBeInTheDocument();
        response.release();

        expect(await screen.findByRole('heading', { name: 'Arrival' })).toBeInTheDocument();
        expect(details.last.url.pathname).toBe('/api/Media/media/movie/tmdb-1');
    });

    it('a media that can\'t be loaded shows an error instead of crashing, with a retry', async () => {
        let fail = true;
        serveDetails(() => fail ? apiError(404, 'Media not found.') : HttpResponse.json(arrival));
        serveStats();
        serveMediaReviews([]);
        const { user } = renderWithApp(<MediaReviewPage />, { path: PATH, route: '/media/movie/tmdb-1' });

        expect(await screen.findByText('Media not found.')).toBeInTheDocument();
        fail = false;
        await user.click(screen.getByRole('button', { name: 'Retry' }));

        expect(await screen.findByRole('heading', { name: 'Arrival' })).toBeInTheDocument();
    });

    it('moving to another media (router state of the first) shows the new one', async () => {
        function NextMedia() {
            const navigate = useNavigate();
            return <button onClick={() => navigate('/media/0/tmdb-2', { state: { media: arrival } })}>next</button>;
        }
        serveDetails(ok(movie({ externalApiID: 'tmdb-2', title: 'Contact' })));
        serveStats();
        serveMediaReviews([]);
        const { user } = renderWithApp(<><MediaReviewPage /><NextMedia /></>, {
            path: PATH, route: { pathname: '/media/0/tmdb-1', state: { media: arrival } },
        });
        await screen.findByRole('heading', { name: 'Arrival' });

        await user.click(screen.getByRole('button', { name: 'next' }));

        expect(await screen.findByRole('heading', { name: 'Contact' })).toBeInTheDocument();
    });

    it('opens the review tab from the hero and keeps the media in the router state', async () => {
        serveStats();
        serveMediaReviews([]);
        serveNoReview();
        const { user } = renderWithApp(<MediaReviewPage />, {
            path: PATH, user: authUser(), route: { pathname: '/media/0/tmdb-1', state: { media: arrival } },
        });

        await user.click(screen.getByRole('button', { name: 'Rate & review' }));

        expect(currentLocation()).toBe('/media/0/tmdb-1?tab=review');
        expect(screen.getByRole('tab', { name: 'Your review' })).toHaveAttribute('aria-selected', 'true');
        expect(await screen.findByRole('heading', { name: 'Write your review' })).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'Rate & review' })).not.toBeInTheDocument();
    });

    it('switches tabs from the tab bar', async () => {
        serveStats();
        serveMediaReviews([]);
        serveNoReview();
        const { user } = renderWithApp(<MediaReviewPage />, {
            path: PATH, user: authUser(), route: { pathname: '/media/0/tmdb-1', search: '?tab=review', state: { media: arrival } } as any,
        });
        await screen.findByRole('heading', { name: 'Write your review' });

        await user.click(screen.getByRole('tab', { name: 'Reviews' }));

        expect(currentLocation()).toBe('/media/0/tmdb-1?tab=details');
        expect(await screen.findByText('No reviews yet')).toBeInTheDocument();
    });

    it('asks a visitor to log in to review', async () => {
        serveStats();
        renderWithApp(<MediaReviewPage />, {
            path: PATH, user: null, route: { pathname: '/media/0/tmdb-1', search: '?tab=review', state: { media: arrival } } as any,
        });

        expect(await screen.findByText('Join the community to log your review for Arrival!')).toBeInTheDocument();
    });
});
