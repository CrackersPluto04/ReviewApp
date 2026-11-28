import { Button, Typography } from '@mui/material';
import SearchOffIcon from '@mui/icons-material/SearchOff';
import { MAX_PAGES, MyPagination } from './MyPagination';
import { MediaGrid } from './MediaGrid';
import { EmptyState, LoadError } from './StatusStates';
import { MediaDto } from '../types/types';
import { usePagedList } from '../hooks/usePagedList';

type DiscoverResultsProps = {
    results: ReturnType<typeof usePagedList<MediaDto>>;
    page: number;
    /** What is listed, e.g. "Movies"; names the grid. */
    label: string;
    onPageChange: (event: unknown, page: number) => void;
    onClear: () => void;
    /** Square loading tiles, for music. */
    square?: boolean;
};

/**
 * The result area of the discover pages: skeleton tiles while loading, the error with Retry, an empty state that
 * offers to clear the filters, or the page of tiles with its position and the pager below it.
 */
export function DiscoverResults({ results, page, label, onPageChange, onClear, square }: DiscoverResultsProps) {
    if (results.loading)
        return <MediaGrid items={[]} loading label={label} square={square} />;

    if (results.error)
        return <LoadError message={results.error} onRetry={results.retry} />;

    if (results.items.length === 0) {
        return <EmptyState
            icon={SearchOffIcon}
            title="Nothing matches these filters"
            description="Try another genre, a wider year range or fewer filters."
            action={<Button variant="outlined" onClick={onClear}>Clear filters</Button>}
        />
    }

    return <>
        {results.totalPages > 1 && (
            <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
                Page {page} of {Math.min(results.totalPages, MAX_PAGES)}
            </Typography>
        )}

        <MediaGrid items={results.items} label={label} />

        {results.totalPages > 1 && <MyPagination page={page} totalPages={results.totalPages} onPageChange={onPageChange} size="large" />}
    </>
}
