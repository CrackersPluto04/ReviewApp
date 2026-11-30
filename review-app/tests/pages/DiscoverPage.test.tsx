import { describe, expect, it } from 'vitest';
import { screen, waitFor, within } from '@testing-library/preact';
import { HttpResponse } from 'msw';
import { useNavigate } from 'react-router-dom';
import { DiscoverPage } from '../../src/pages/DiscoverPage';
import { server } from '../support/server';
import { apiError, capture, deferred } from '../support/api';
import { movie, paged, series } from '../support/builders';
import { currentLocation, renderWithApp } from '../support/render';
import { serveStats } from '../support/handlers';
import { stubScreen } from '../support/browser';

function serve(what: 'movie' | 'series' | 'music', respond: (req: { url: URL }) => Response | Promise<Response>) {
    const endpoint = capture('get', `Media/discover/${what}`, respond);
    server.use(endpoint.handler);
    return endpoint;
}

// MUI names a select by its label followed by the value it shows
const select = (label: string) => screen.getByRole('combobox', { name: new RegExp(`^${label}`) });

describe('DiscoverPage', () => {
    it('discovers popular movies by default, as a grid of poster tiles', async () => {
        serveStats();
        const discover = serve('movie', () => HttpResponse.json(paged([movie({ title: 'Arrival' })])));
        renderWithApp(<DiscoverPage />, { route: '/discover' });

        expect(screen.getByRole('heading', { name: 'Discover Movies' })).toBeInTheDocument();
        const grid = await screen.findByRole('list', { name: 'Movies' });
        expect(within(grid).getByRole('link', { name: /Arrival/ })).toHaveAttribute('href', expect.stringMatching(/^\/media\/0\//));
        expect(Object.fromEntries(discover.last.url.searchParams)).toEqual({ page: '1', sortBy: 'popularity.desc' });
        expect(screen.getByRole('button', { name: 'Movies' })).toHaveAttribute('aria-pressed', 'true');
    });

    it('reads every filter from the URL', async () => {
        serveStats();
        const discover = serve('series', () => HttpResponse.json(paged([series({ title: 'Lost' })])));
        renderWithApp(<DiscoverPage />, { route: '/discover?type=series&page=2&sortBy=name.asc&year=2004&withGenres=18&minRuntime=30&maxRuntime=60' });

        expect(await screen.findByText('Lost')).toBeInTheDocument();
        expect(screen.getByRole('heading', { name: 'Discover Series' })).toBeInTheDocument();
        expect(Object.fromEntries(discover.last.url.searchParams)).toEqual({
            page: '2', sortBy: 'name.asc', year: '2004', withGenres: '18', minRuntime: '30', maxRuntime: '60',
        });
        expect(screen.getByLabelText('Year')).toHaveValue(2004);
        expect(screen.getByLabelText('Min runtime (min)')).toHaveValue(30);
        expect(select('Sort by')).toHaveTextContent('A-Z');
        expect(select('Genre')).toHaveTextContent('Drama');
    });

    it('applies the chosen filters from page 1', async () => {
        serveStats();
        const discover = serve('movie', () => HttpResponse.json(paged([])));
        const { user } = renderWithApp(<DiscoverPage />, { route: '/discover?page=4' });
        await screen.findByText('Nothing matches these filters');

        await user.click(select('Sort by'));
        await user.click(screen.getByRole('option', { name: 'Newest releases' }));
        await user.click(select('Genre'));
        await user.click(screen.getByRole('option', { name: 'Sci-Fi' }));
        await user.type(screen.getByLabelText('Year'), '1999');
        await user.type(screen.getByLabelText('Min runtime (min)'), '90');
        // Nothing is fetched before Apply
        expect(discover.calls).toHaveLength(1);
        await user.click(screen.getByRole('button', { name: 'Apply' }));

        expect(currentLocation()).toBe('/discover?type=movie&sortBy=primary_release_date.desc&year=1999&withGenres=878&minRuntime=90&page=1');
        await waitFor(() => expect(discover.calls).toHaveLength(2));
    });

    it('applies with Enter in a field', async () => {
        serveStats();
        serve('movie', () => HttpResponse.json(paged([])));
        const { user } = renderWithApp(<DiscoverPage />, { route: '/discover' });
        await screen.findByText('Nothing matches these filters');

        await user.type(screen.getByLabelText('Year'), '2010{Enter}');

        expect(currentLocation()).toBe('/discover?type=movie&sortBy=popularity.desc&year=2010&page=1');
    });

    it('switches to series at once, carrying the filters over', async () => {
        serveStats();
        serve('movie', () => HttpResponse.json(paged([])));
        const seriesCall = serve('series', () => HttpResponse.json(paged([])));
        const { user } = renderWithApp(<DiscoverPage />, { route: '/discover?sortBy=title.desc&withGenres=18&year=2001' });
        await screen.findByText('Nothing matches these filters');

        await user.click(screen.getByRole('button', { name: 'Series' }));

        // Z-A uses the series key, Drama exists for series too, the year is shared
        expect(currentLocation()).toBe('/discover?type=series&sortBy=name.desc&year=2001&withGenres=18&page=1');
        expect(await screen.findByRole('heading', { name: 'Discover Series' })).toBeInTheDocument();
        await waitFor(() => expect(seriesCall.calls).toHaveLength(1));

        await user.click(select('Genre'));
        expect(screen.queryByRole('option', { name: 'Sci-Fi' })).not.toBeInTheDocument();
        await user.click(screen.getByRole('option', { name: 'Sci-Fi & Fantasy' }));
        await user.click(screen.getByRole('button', { name: 'Apply' }));

        expect(currentLocation()).toBe('/discover?type=series&sortBy=name.desc&year=2001&withGenres=10765&page=1');
    });

    it('clears the filters but keeps the type, also from the empty state', async () => {
        serveStats();
        serve('series', () => HttpResponse.json(paged([])));
        const { user } = renderWithApp(<DiscoverPage />, { route: '/discover?type=series&year=2004&withGenres=18&page=3' });
        await screen.findByText('Nothing matches these filters');

        await user.click(screen.getByRole('button', { name: 'Clear' }));

        expect(currentLocation()).toBe('/discover?type=series');
        await waitFor(() => expect(screen.getByLabelText('Year')).toHaveValue(null));

        await user.type(screen.getByLabelText('Year'), '1990{Enter}');
        await user.click(await screen.findByRole('button', { name: 'Clear filters' }));
        expect(currentLocation()).toBe('/discover?type=series');
    });

    it('pages through the results, keeping the filters', async () => {
        serveStats();
        serve('movie', req => HttpResponse.json(paged([movie({ title: `Page ${req.url.searchParams.get('page')}` })], { totalPages: 3 })));
        const { user } = renderWithApp(<DiscoverPage />, { route: '/discover?type=movie&year=1999' });
        await screen.findByText('Page 1');
        expect(screen.getByText('Page 1 of 3')).toBeInTheDocument();

        await user.click(screen.getByRole('button', { name: 'Go to page 3' }));

        expect(await screen.findByText('Page 3')).toBeInTheDocument();
        expect(currentLocation()).toBe('/discover?type=movie&year=1999&page=3');
        expect(window.scrollTo).toHaveBeenCalled();
    });

    it('shows loading tiles, then the error with a retry', async () => {
        serveStats();
        let fail = true;
        const response = deferred(() => apiError(503, 'TMDb is not available.'));
        serve('movie', () => fail ? response.promise : HttpResponse.json(paged([movie({ title: 'Arrival' })])));
        const { user } = renderWithApp(<DiscoverPage />, { route: '/discover' });

        expect(await screen.findByRole('status', { name: 'Loading movies' })).toHaveAttribute('aria-busy', 'true');
        response.release();
        expect(await screen.findByText('TMDb is not available.')).toBeInTheDocument();

        fail = false;
        await user.click(screen.getByRole('button', { name: 'Retry' }));
        expect(await screen.findByText('Arrival')).toBeInTheDocument();
        expect(screen.queryByText('TMDb is not available.')).not.toBeInTheDocument();
    });

    it('follows the URL when it changes (e.g. the header links)', async () => {
        function SeriesLink() {
            const navigate = useNavigate();
            return <button onClick={() => navigate('/discover?type=series')}>Series link</button>;
        }
        serveStats();
        serve('movie', () => HttpResponse.json(paged([])));
        serve('series', () => HttpResponse.json(paged([series({ title: 'Lost' })])));
        const { user } = renderWithApp(<><DiscoverPage /><SeriesLink /></>, { route: '/discover?type=movie' });
        await screen.findByText('Nothing matches these filters');

        // Typed, but not applied: the navigation replaces the drafts with the URL's filters
        await user.type(screen.getByLabelText('Year'), '1990');
        await user.click(screen.getByRole('button', { name: 'Series link' }));

        expect(await screen.findByText('Lost')).toBeInTheDocument();
        expect(screen.getByRole('heading', { name: 'Discover Series' })).toBeInTheDocument();
        await waitFor(() => expect(screen.getByLabelText('Year')).toHaveValue(null));
        expect(screen.getByRole('button', { name: 'Series' })).toHaveAttribute('aria-pressed', 'true');
    });

    it('on a phone, shows how many filters are set and applies them from a sheet', async () => {
        stubScreen('small');
        serveStats();
        const discover = serve('movie', () => HttpResponse.json(paged([])));
        const { user } = renderWithApp(<DiscoverPage />, { route: '/discover?type=movie&year=1999&withGenres=878' });
        await screen.findByText('Nothing matches these filters');
        expect(screen.queryByLabelText('Year')).not.toBeInTheDocument();

        await user.click(screen.getByRole('button', { name: 'Filters, 2 active' }));
        const year = screen.getByLabelText('Year');
        expect(year).toHaveValue(1999);
        await user.clear(year);
        await user.type(year, '2001{Enter}');

        await waitFor(() => expect(discover.last.url.searchParams.get('year')).toBe('2001'));
        expect(currentLocation()).toBe('/discover?type=movie&sortBy=popularity.desc&year=2001&withGenres=878&page=1');
        await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Filters' })).not.toBeInTheDocument());
    });
});
