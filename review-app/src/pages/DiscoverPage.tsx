import { useEffect, useState } from 'preact/hooks';
import { useSearchParams } from 'react-router-dom';
import { Box, ToggleButton, ToggleButtonGroup } from '@mui/material';
import { mediaService } from '../services/MediaService';
import { TmdbParams } from '../types/types';
import { PageHeader } from '../components/PageHeader';
import { FilterPanel, NumberField, SelectField } from '../components/FilterPanel';
import { DiscoverResults } from '../components/DiscoverResults';
import { MediaDto } from '../types/types';
import { usePagedList } from '../hooks/usePagedList';
import { countDiscoverFilters, DEFAULT_SORT, DiscoverFilters, DiscoverType, genreOptions, sortOptions, switchDiscoverType } from '../utils/discoverOptions';
import { CollapsibleFilters } from '../components/CollapsibleFilters';

type Drafts = DiscoverFilters;

/**
 * The URL of a discover view: the type first, then the filters that are set, then the page. Empty filters are
 * left out so the URL stays short and Clear lands on `?type=...` alone.
 */
function discoverParams(type: DiscoverType, drafts: Drafts): URLSearchParams {
    const params = new URLSearchParams({ type });
    (['sortBy', 'year', 'withGenres', 'minRuntime', 'maxRuntime'] as const).forEach(key => {
        if (drafts[key]) params.set(key, drafts[key]);
    });
    params.set('page', '1');
    return params;
}

/**
 * Browse movies or series by sort order, genre, year and runtime (`/discover`, the TMDb discover endpoints), as a
 * grid of poster tiles. The applied filters live in the URL, so a filtered view can be linked and survives a
 * reload; edits stay in drafts until Apply (or Enter), so typing does not refetch. The Movies / Series switch
 * applies at once and carries the drafts over (`switchDiscoverType`: the same sort order, the genre where the
 * other type has it), because the genre IDs and the date / title sort keys differ between the two.
 *
 * URL parameters: `type` (`movie` or `series`), `page` (1-based), `sortBy` (a TMDb `sort_by` value, default
 * `popularity.desc`), `year`, `withGenres` (a TMDb genre ID), `minRuntime` and `maxRuntime` (minutes).
 *
 * On smaller screens the filters collapse (`CollapsibleFilters`), the button showing how many are active.
 */
export function DiscoverPage() {
    const [searchParams, setSearchParams] = useSearchParams();

    const type: DiscoverType = searchParams.get('type') === 'series' ? 'series' : 'movie';
    const page = Number.parseInt(searchParams.get('page') || '1', 10);
    const applied: Drafts = {
        sortBy: searchParams.get('sortBy') || DEFAULT_SORT,
        year: searchParams.get('year') || '',
        withGenres: searchParams.get('withGenres') || '',
        minRuntime: searchParams.get('minRuntime') || '',
        maxRuntime: searchParams.get('maxRuntime') || '',
    };
    const appliedKey = JSON.stringify(applied);

    const [drafts, setDrafts] = useState<Drafts>(applied);

    // Back / forward navigation, the header links and Clear change the URL: the inputs follow it (also when only
    // the type changed, which leaves the applied filters as they were but resets typed, unapplied ones)
    useEffect(() => setDrafts(applied), [type, appliedKey]);

    const results = usePagedList<MediaDto>(() => {
        const params: TmdbParams = { page, ...applied };
        return type === 'movie' ? mediaService.discoverMovies(params) : mediaService.discoverSeries(params);
    }, `${type}|${page}|${appliedKey}`);

    const update = (key: keyof Drafts) => (value: string) => setDrafts(prev => ({ ...prev, [key]: value }));

    const handleTypeChange = (_: Event, next: DiscoverType | null) => {
        if (!next || next === type) return;
        setSearchParams(discoverParams(next, { ...drafts, ...switchDiscoverType(drafts, next) }));
    };

    const handlePageChange = (_event: unknown, newPage: number) => {
        setSearchParams(prev => {
            const next = new URLSearchParams(prev);
            next.set('page', newPage.toString());
            return next;
        });
        window.scrollTo({ top: 0 });
    };

    const handleClear = () => setSearchParams({ type });

    const label = type === 'movie' ? 'Movies' : 'Series';

    return <Box>
        <PageHeader
            title={`Discover ${label}`}
            subtitle={`Browse ${label.toLowerCase()} by popularity, genre, year and runtime.`}
            actions={
                <ToggleButtonGroup exclusive size="small" color="primary" value={type} onChange={handleTypeChange} aria-label="Media type">
                    <ToggleButton value="movie" sx={{ px: 2.5 }}>Movies</ToggleButton>
                    <ToggleButton value="series" sx={{ px: 2.5 }}>Series</ToggleButton>
                </ToggleButtonGroup>
            }
        />

        <CollapsibleFilters activeCount={countDiscoverFilters(applied)}>
            <FilterPanel onApply={() => setSearchParams(discoverParams(type, drafts))} onClear={handleClear}>
                <SelectField label="Sort by" value={drafts.sortBy} onChange={update('sortBy')} options={sortOptions(type)} />
                <SelectField label="Genre" value={drafts.withGenres} onChange={update('withGenres')} options={genreOptions(type)} emptyLabel="Any genre" />
                <NumberField label="Year" value={drafts.year} onChange={update('year')} />
                <NumberField label="Min runtime (min)" value={drafts.minRuntime} onChange={update('minRuntime')} />
                <NumberField label="Max runtime (min)" value={drafts.maxRuntime} onChange={update('maxRuntime')} />
            </FilterPanel>
        </CollapsibleFilters>

        <DiscoverResults results={results} page={page} label={label} onPageChange={handlePageChange} onClear={handleClear} />
    </Box>
}
