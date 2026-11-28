import { describe, expect, it } from 'vitest';
import { screen, within } from '@testing-library/preact';
import { HttpResponse } from 'msw';
import { SearchPage } from '../../src/pages/SearchPage';
import { server } from '../support/server';
import { apiError, capture, deferred } from '../support/api';
import { album, movie, paged, series } from '../support/builders';
import { currentLocation, renderWithApp } from '../support/render';
import { serveStats } from '../support/handlers';

function serve(what: string, respond: (req: { url: URL }) => Response | Promise<Response>) {
    const endpoint = capture('get', `Media/search/${what}`, respond);
    server.use(endpoint.handler);
    return endpoint;
}

const results = (titles: string[], overrides: Record<string, any> = {}) =>
    HttpResponse.json(paged(titles.map(title => movie({ title })), overrides));

describe('SearchPage', () => {
    it('asks for a query when there is none', () => {
        renderWithApp(<SearchPage />, { route: '/search' });

        expect(screen.getByRole('heading', { name: 'Search' })).toBeInTheDocument();
        expect(screen.getByText('Search movies, series and music')).toBeInTheDocument();
        expect(screen.queryByRole('tab')).not.toBeInTheDocument();
    });

    it('searches every media type for the query in the URL, grouped by type', async () => {
        serveStats();
        const all = serve('all', () => HttpResponse.json(paged(
            [movie({ title: 'Dune' }), movie({ title: 'Dune: Part Two' }), series({ title: 'Dune: Prophecy' })],
            { totalCount: 3 },
        )));
        renderWithApp(<SearchPage />, { route: '/search?q=dune&type=all&page=1' });

        expect(screen.getByRole('heading', { name: 'Results for “dune”' })).toBeInTheDocument();
        const movies = await screen.findByRole('region', { name: 'Movies' });
        expect(within(movies).getByText('Dune: Part Two')).toBeInTheDocument();
        expect(within(screen.getByRole('region', { name: 'Series' })).getByText('Dune: Prophecy')).toBeInTheDocument();
        // A type without results gets no section
        expect(screen.queryByRole('region', { name: 'Music' })).not.toBeInTheDocument();
        expect(all.last.url.searchParams.get('query')).toBe('dune');
        expect(screen.getByRole('tab', { name: 'All (3)' })).toHaveAttribute('aria-selected', 'true');
        expect(screen.getByPlaceholderText('Search movies, series and music...')).toHaveValue('dune');
    });

    it('searches one type on its page', async () => {
        serveStats();
        const movies = serve('movie', () => results(['Dune'], { totalCount: 31, totalPages: 4 }));
        renderWithApp(<SearchPage />, { route: '/search?q=dune&type=movie&page=3' });

        const grid = await screen.findByRole('list', { name: 'Search results' });
        expect(within(grid).getByText('Dune')).toBeInTheDocument();
        expect(movies.last.url.searchParams.get('page')).toBe('3');
        expect(screen.getByRole('tab', { name: 'Movies (31)' })).toHaveAttribute('aria-selected', 'true');
        expect(screen.getByText('Page 3 of 4')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'page 3' })).toHaveAttribute('aria-current', 'page');
    });

    it('switches type from the tabs, back to page 1', async () => {
        serveStats();
        serve('movie', () => results(['Dune']));
        serve('series', () => results(['Dune: Prophecy']));
        const { user } = renderWithApp(<SearchPage />, { route: '/search?q=dune&type=movie&page=2' });
        await screen.findByText('Dune');

        await user.click(screen.getByRole('tab', { name: /^Series/ }));

        expect(await screen.findByText('Dune: Prophecy')).toBeInTheDocument();
        expect(currentLocation()).toBe('/search?q=dune&type=series&page=1');
    });

    it('changes the page from the pagination', async () => {
        serveStats();
        serve('series', req => results([`Page ${req.url.searchParams.get('page')}`], { totalPages: 3 }));
        const { user } = renderWithApp(<SearchPage />, { route: '/search?q=x&type=series&page=1' });
        await screen.findByText('Page 1');

        await user.click(screen.getByRole('button', { name: 'Go to page 2' }));

        expect(await screen.findByText('Page 2')).toBeInTheDocument();
        expect(currentLocation()).toBe('/search?q=x&type=series&page=2');
    });

    it('opens a type\'s full results from its group', async () => {
        serveStats();
        serve('all', () => HttpResponse.json(paged([movie({ title: 'Dune' }), album({ title: 'Dune (Soundtrack)' })])));
        serve('music', () => HttpResponse.json({ items: [] }));
        const { user } = renderWithApp(<SearchPage />, { route: '/search?q=dune' });
        await screen.findByText('Dune');

        await user.click(screen.getByRole('button', { name: 'See all music' }));

        expect(currentLocation()).toBe('/search?q=dune&type=music&page=1');
        expect(await screen.findByText('No results found')).toBeInTheDocument();
    });

    it('shows loading tiles while searching', async () => {
        const response = deferred(() => results([]));
        serve('all', () => response.promise);
        renderWithApp(<SearchPage />, { route: '/search?q=dune' });

        expect(await screen.findByRole('status', { name: 'Loading search results' })).toBeInTheDocument();
        response.release();
        expect(await screen.findByText('No results found')).toBeInTheDocument();
    });

    it('shows the search error with a retry', async () => {
        serveStats();
        let fail = true;
        serve('all', () => fail ? HttpResponse.json({ error: 'TMDb is not available.' }, { status: 503 }) : results(['Dune']));
        const { user } = renderWithApp(<SearchPage />, { route: '/search?q=dune' });

        expect(await screen.findByText('TMDb is not available.')).toBeInTheDocument();
        fail = false;
        await user.click(screen.getByRole('button', { name: 'Retry' }));
        expect(await screen.findByText('Dune')).toBeInTheDocument();
    });

    it('a successful search after a failed one no longer shows the error', async () => {
        serveStats();
        serve('movie', () => apiError(503, 'TMDb is not available.'));
        serve('series', () => results([]));
        const { user } = renderWithApp(<SearchPage />, { route: '/search?q=dune&type=movie' });
        await screen.findByText('TMDb is not available.');

        await user.click(screen.getByRole('tab', { name: /^Series/ }));

        expect(await screen.findByText('No results found')).toBeInTheDocument();
        expect(screen.queryByText('TMDb is not available.')).not.toBeInTheDocument();
    });

    it('a failed search shows its error instead of the previous results', async () => {
        serveStats();
        serve('movie', () => results(['Old result']));
        serve('series', () => apiError(503, 'TMDb is not available.'));
        const { user } = renderWithApp(<SearchPage />, { route: '/search?q=dune&type=movie' });
        await screen.findByText('Old result');

        await user.click(screen.getByRole('tab', { name: /^Series/ }));

        expect(await screen.findByText('TMDb is not available.')).toBeInTheDocument();
        expect(screen.queryByText('Old result')).not.toBeInTheDocument();
    });

    it('the mixed search is one page without a pager', async () => {
        serveStats();
        // The API reports its item count as the page count of the mixed search
        serve('all', () => results(['Dune'], { totalPages: 15 }));
        renderWithApp(<SearchPage />, { route: '/search?q=dune&type=all&page=2' });
        await screen.findByText('Dune');

        expect(screen.queryByRole('navigation', { name: 'pagination navigation' })).not.toBeInTheDocument();
    });

    it('drops the answer of a search that a newer one replaced', async () => {
        serveStats();
        const slow = deferred(() => results(['Slow movie']));
        serve('movie', () => slow.promise);
        serve('series', () => results(['Fast series']));
        const { user } = renderWithApp(<SearchPage />, { route: '/search?q=dune&type=movie' });
        await screen.findByRole('status', { name: 'Loading search results' });

        await user.click(screen.getByRole('tab', { name: /^Series/ }));
        expect(await screen.findByText('Fast series')).toBeInTheDocument();
        slow.release();

        await new Promise(resolve => setTimeout(resolve, 50));
        expect(screen.queryByText('Slow movie')).not.toBeInTheDocument();
        expect(screen.getByText('Fast series')).toBeInTheDocument();
    });
});
