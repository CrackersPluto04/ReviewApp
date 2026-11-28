import { describe, expect, it } from 'vitest';
import { screen, waitFor, within } from '@testing-library/preact';
import { HttpResponse } from 'msw';
import { DiscoverMusicPage } from '../../src/pages/DiscoverMusicPage';
import { server } from '../support/server';
import { apiError, capture } from '../support/api';
import { album, paged } from '../support/builders';
import { currentLocation, renderWithApp } from '../support/render';
import { serveStats } from '../support/handlers';

function serve(respond: (req: { url: URL }) => Response | Promise<Response>) {
    const endpoint = capture('get', 'Media/discover/music', respond);
    server.use(endpoint.handler);
    return endpoint;
}

// MUI names a select by its label followed by the value it shows
const select = (label: string) => screen.getByRole('combobox', { name: new RegExp(`^${label}`) });

describe('DiscoverMusicPage', () => {
    it('discovers pop in the US by default', async () => {
        serveStats();
        const discover = serve(() => HttpResponse.json(paged([album({ title: 'Discovery' })])));
        renderWithApp(<DiscoverMusicPage />, { route: '/discover/music' });

        expect(screen.getByRole('heading', { name: 'Discover Music' })).toBeInTheDocument();
        const grid = await screen.findByRole('list', { name: 'Music' });
        expect(within(grid).getByText('Discovery')).toBeInTheDocument();
        expect(Object.fromEntries(discover.last.url.searchParams)).toEqual({ page: '1', genre: 'pop', market: 'US' });
        expect(select('Market')).toHaveTextContent('United States');
    });

    it('splits a year range from the URL into the two fields', async () => {
        serveStats();
        const discover = serve(() => HttpResponse.json(paged([])));
        renderWithApp(<DiscoverMusicPage />, { route: '/discover/music?genre=jazz&year=1950-1969&market=HU&page=2' });

        await screen.findByText('Nothing matches these filters');
        expect(Object.fromEntries(discover.last.url.searchParams)).toEqual({ page: '2', genre: 'jazz', year: '1950-1969', market: 'HU' });
        expect(screen.getByLabelText('From year')).toHaveValue(1950);
        expect(screen.getByLabelText('To year')).toHaveValue(1969);
        expect(select('Genre')).toHaveTextContent('Jazz');
        expect(select('Market')).toHaveTextContent('Hungary');
    });

    it.each([
        ['both years', '1990', '1999', 'year=1990-1999&'],
        ['only the start', '1990', '', 'year=1990&'],
        ['only the end', '', '1999', 'year=1999&'],
        ['no year', '', '', ''],
    ])('applies %s', async (_, from, to, yearQuery) => {
        serveStats();
        serve(() => HttpResponse.json(paged([])));
        const { user } = renderWithApp(<DiscoverMusicPage />, { route: '/discover/music' });
        await screen.findByText('Nothing matches these filters');

        await user.click(select('Genre'));
        await user.click(screen.getByRole('option', { name: 'K-pop' }));
        await user.click(select('Market'));
        await user.click(within(screen.getByRole('listbox')).getByRole('option', { name: 'South Korea' }));
        if (from) await user.type(screen.getByLabelText('From year'), from);
        if (to) await user.type(screen.getByLabelText('To year'), to);
        await user.click(screen.getByRole('button', { name: 'Apply' }));

        expect(currentLocation()).toBe(`/discover/music?genre=k-pop&${yearQuery}market=KR&page=1`);
    });

    it('labels the genre seeds readably', async () => {
        serveStats();
        serve(() => HttpResponse.json(paged([])));
        const { user } = renderWithApp(<DiscoverMusicPage />, { route: '/discover/music' });
        await screen.findByText('Nothing matches these filters');

        await user.click(select('Genre'));

        expect(screen.getByRole('option', { name: 'R&B' })).toBeInTheDocument();
        expect(screen.getByRole('option', { name: 'EDM' })).toBeInTheDocument();
        expect(screen.getByRole('option', { name: 'Hip-hop' })).toBeInTheDocument();
    });

    it('clears back to the defaults', async () => {
        serveStats();
        serve(() => HttpResponse.json(paged([])));
        const { user } = renderWithApp(<DiscoverMusicPage />, { route: '/discover/music?genre=jazz&year=1950&market=HU' });
        await screen.findByText('Nothing matches these filters');

        await user.click(screen.getByRole('button', { name: 'Clear' }));

        expect(currentLocation()).toBe('/discover/music');
        // The fields follow the URL in an effect
        await waitFor(() => expect(select('Genre')).toHaveTextContent('Pop'));
        expect(screen.getByLabelText('From year')).toHaveValue(null);
    });

    it('pages through the results', async () => {
        serveStats();
        serve(req => HttpResponse.json(paged([album({ title: `Page ${req.url.searchParams.get('page')}` })], { totalPages: 2 })));
        const { user } = renderWithApp(<DiscoverMusicPage />, { route: '/discover/music?genre=rock' });
        await screen.findByText('Page 1');

        await user.click(screen.getByRole('button', { name: 'Go to page 2' }));

        expect(await screen.findByText('Page 2')).toBeInTheDocument();
        expect(currentLocation()).toBe('/discover/music?genre=rock&page=2');
    });

    it('shows the error', async () => {
        serve(() => apiError(503, 'Spotify is not available.'));
        renderWithApp(<DiscoverMusicPage />, { route: '/discover/music' });

        expect(await screen.findByText('Spotify is not available.')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Retry' })).toBeInTheDocument();
    });
});
