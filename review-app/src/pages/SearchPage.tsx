import { useSearchParams } from 'react-router-dom';
import { Box, Button, Stack, Tab, Tabs, Typography } from '@mui/material';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import SearchIcon from '@mui/icons-material/Search';
import SearchOffIcon from '@mui/icons-material/SearchOff';
import { SearchBar } from '../components/SearchBar';
import { MediaGrid } from '../components/MediaGrid';
import { PageHeader } from '../components/PageHeader';
import { EmptyState, LoadError } from '../components/StatusStates';
import { MAX_PAGES, MyPagination } from '../components/MyPagination';
import { mediaService } from '../services/MediaService';
import { usePagedList } from '../hooks/usePagedList';
import { MediaDto } from '../types/types';

type SearchType = 'all' | 'movie' | 'series' | 'music';

const SEARCH_TYPES: SearchType[] = ['all', 'movie', 'series', 'music'];

/** The mixed search's groups, in the order the API returns them (up to 5 of each). */
const GROUPS: { mediaType: number; title: string; type: SearchType }[] = [
    { mediaType: 0, title: 'Movies', type: 'movie' },
    { mediaType: 1, title: 'Series', type: 'series' },
    { mediaType: 2, title: 'Music', type: 'music' },
];

function search(query: string, type: SearchType, page: number) {
    switch (type) {
        case 'movie': return mediaService.searchMovies(query, page);
        case 'series': return mediaService.searchSeries(query, page);
        case 'music': return mediaService.searchMusic(query, page);
        default: return mediaService.searchAll(query);
    }
}

/**
 * Media search results (`/search`) with a tab per type. The query, type and page live in the URL (`q`, `type` of
 * `all`, `movie`, `series` or `music`, `page`), so a search can be linked and the back button works.
 *
 * The "All" search is the API's single page of up to 5 titles per type, shown grouped by type with a link to each
 * type's full results; it has no pager (the API ignores `page` there). The typed searches are paged grids. The
 * music tab shows no result count in its label, because its page count is an estimate (see
 * `MediaService.searchMusic`). Loading, failure and stale answers are handled by {@link usePagedList}.
 */
export function SearchPage() {
    const [searchParams, setSearchParams] = useSearchParams();

    const query = searchParams.get('q') || '';
    const rawType = searchParams.get('type') as SearchType;
    const type: SearchType = SEARCH_TYPES.includes(rawType) ? rawType : 'all';
    const page = type === 'all' ? 1 : Number.parseInt(searchParams.get('page') || '1', 10);

    const results = usePagedList<MediaDto>(() => search(query, type, page), `${query}|${type}|${page}`, query !== '');

    const go = (nextType: SearchType, nextPage = 1) =>
        setSearchParams({ q: query, type: nextType, page: nextPage.toString() });

    const handlePageChange = (_event: unknown, newPage: number) => {
        go(type, newPage);
        window.scrollTo({ top: 0 });
    };

    const count = (tab: SearchType) => tab === type && !results.loading && !results.error ? ` (${results.totalCount})` : '';

    return <Box>
        <PageHeader title={query ? `Results for “${query}”` : 'Search'} />

        <Box sx={{ mb: 3, maxWidth: 760 }}>
            {/* Remounted per query, so going back to an earlier search shows its text */}
            <SearchBar key={query} defaultType={type} defaultQuery={query} placeholder="Search movies, series and music..." />
        </Box>

        {query && (
            <Tabs value={type} onChange={(_: Event, next: SearchType) => go(next)} variant="scrollable" allowScrollButtonsMobile sx={{ mb: 3, borderBottom: 1, borderColor: 'divider' }}>
                <Tab label={`All${count('all')}`} value="all" />
                <Tab label={`Movies${count('movie')}`} value="movie" />
                <Tab label={`Series${count('series')}`} value="series" />
                <Tab label="Music" value="music" />
            </Tabs>
        )}

        {!query ? (
            <EmptyState icon={SearchIcon} title="Search movies, series and music" description="Type a title above to start." />
        ) : results.loading ? (
            <MediaGrid items={[]} loading label="Search results" skeletonCount={type === 'all' ? 6 : 12} square={type === 'music'} />
        ) : results.error ? (
            <LoadError message={results.error} onRetry={results.retry} />
        ) : results.items.length === 0 ? (
            <EmptyState icon={SearchOffIcon} title="No results found" description="Check the spelling or try another title." />
        ) : type === 'all' ? (
            <GroupedResults items={results.items} onSeeAll={go} />
        ) : <>
            {results.totalPages > 1 && (
                <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
                    Page {page} of {Math.min(results.totalPages, MAX_PAGES)}
                </Typography>
            )}
            <MediaGrid items={results.items} label="Search results" />
            {results.totalPages > 1 && <MyPagination page={page} totalPages={results.totalPages} onPageChange={handlePageChange} size="large" />}
        </>}
    </Box>
}

type GroupedResultsProps = {
    items: MediaDto[];
    /** Opens a type's own, paged results. */
    onSeeAll: (type: SearchType) => void;
};

/** The mixed search's titles in one section per media type that has any, each with a "See all" button. */
function GroupedResults({ items, onSeeAll }: GroupedResultsProps) {
    return <Stack spacing={5}>
        {GROUPS.map(group => {
            const groupItems = items.filter(m => m.mediaType === group.mediaType);
            if (groupItems.length === 0) return null;

            const headingId = `search-group-${group.type}`;
            return <Box component="section" key={group.type} aria-labelledby={headingId}>
                <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 1.5 }}>
                    <Typography id={headingId} variant="h5" component="h2">{group.title}</Typography>
                    <Button endIcon={<ArrowForwardIcon />} onClick={() => onSeeAll(group.type)}>
                        See all {group.title.toLowerCase()}
                    </Button>
                </Stack>
                <MediaGrid items={groupItems} label={group.title} />
            </Box>
        })}
    </Stack>
}
