import { useEffect, useState } from 'preact/hooks';
import { useSearchParams } from 'react-router-dom';
import { Box } from '@mui/material';
import { mediaService } from '../services/MediaService';
import { PageHeader } from '../components/PageHeader';
import { FilterPanel, NumberField, SelectField } from '../components/FilterPanel';
import { DiscoverResults } from '../components/DiscoverResults';
import { MediaDto } from '../types/types';
import { usePagedList } from '../hooks/usePagedList';
import { countMusicFilters, DEFAULT_MARKET, DEFAULT_MUSIC_GENRE, marketName, MusicFilters, SPOTIFY_GENRES, SPOTIFY_MARKETS } from '../utils/discoverOptions';
import { CollapsibleFilters } from '../components/CollapsibleFilters';

type Drafts = MusicFilters;

const MARKET_OPTIONS = SPOTIFY_MARKETS
    .map(code => ({ value: code, label: marketName(code) }))
    .sort((a, b) => a.label.localeCompare(b.label));

/** The API's `year` filter: a range when both ends are set, else the one year given, else none. */
function yearFilter({ fromYear, toYear }: Drafts): string {
    if (fromYear && toYear) return `${fromYear}-${toYear}`;
    return fromYear || toYear;
}

/**
 * Browse music by genre, year range and market (`/discover/music`), as a grid of album tiles. Spotify has no
 * discover call, so the API turns the filters into a search. The applied filters live in the URL, so a filtered
 * view can be linked and survives a reload; edits stay in drafts until Apply (or Enter), so typing does not
 * refetch. Markets are listed by country name.
 *
 * URL parameters: `page` (1-based), `genre` (default `pop`), `year` (one year, or `from-to`), `market`
 * (default `US`).
 *
 * On smaller screens the filters collapse (`CollapsibleFilters`), the button showing how many are active.
 */
export function DiscoverMusicPage() {
    const [searchParams, setSearchParams] = useSearchParams();

    const page = Number.parseInt(searchParams.get('page') || '1', 10);
    const genre = searchParams.get('genre') || DEFAULT_MUSIC_GENRE;
    const year = searchParams.get('year') || '';
    const market = searchParams.get('market') || DEFAULT_MARKET;

    const [fromYear, toYear = ''] = year.split('-');
    const applied: Drafts = { genre, fromYear, toYear, market };

    const [drafts, setDrafts] = useState<Drafts>(applied);

    // Back / forward navigation and Clear change the URL: the inputs follow it
    useEffect(() => setDrafts(applied), [genre, year, market]);

    const results = usePagedList<MediaDto>(
        () => mediaService.discoverMusic({ page, genre, year, market }),
        `${page}|${genre}|${year}|${market}`,
    );

    const update = (key: keyof Drafts) => (value: string) => setDrafts(prev => ({ ...prev, [key]: value }));

    const handlePageChange = (_event: unknown, newPage: number) => {
        setSearchParams(prev => {
            const next = new URLSearchParams(prev);
            next.set('page', newPage.toString());
            return next;
        });
        window.scrollTo({ top: 0 });
    };

    const handleApply = () => {
        const next = new URLSearchParams();
        if (drafts.genre) next.set('genre', drafts.genre);
        const yearValue = yearFilter(drafts);
        if (yearValue) next.set('year', yearValue);
        if (drafts.market) next.set('market', drafts.market);
        next.set('page', '1');
        setSearchParams(next);
    };

    const handleClear = () => setSearchParams({});

    return <Box>
        <PageHeader title="Discover Music" subtitle="Browse albums and tracks by genre, release years and market." />

        <CollapsibleFilters activeCount={countMusicFilters(applied)}>
            <FilterPanel onApply={handleApply} onClear={handleClear}>
                <SelectField label="Genre" value={drafts.genre} onChange={update('genre')} options={SPOTIFY_GENRES} />
                <SelectField label="Market" value={drafts.market} onChange={update('market')} options={MARKET_OPTIONS} />
                <NumberField label="From year" value={drafts.fromYear} onChange={update('fromYear')} />
                <NumberField label="To year" value={drafts.toYear} onChange={update('toYear')} />
            </FilterPanel>
        </CollapsibleFilters>

        <DiscoverResults results={results} page={page} label="Music" onPageChange={handlePageChange} onClear={handleClear} square />
    </Box>
}
