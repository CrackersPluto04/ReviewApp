import { Alert, Box, Button, Skeleton, Snackbar, Typography } from "@mui/material";
import FilterAltOffOutlinedIcon from "@mui/icons-material/FilterAltOffOutlined";
import RateReviewOutlinedIcon from "@mui/icons-material/RateReviewOutlined";
import { ComponentChildren } from "preact";
import { useRef, useState } from "preact/hooks";
import { useSearchParams } from "react-router-dom";
import { ReviewFilterParams } from "../types/types";
import { reviewService } from "../services/ReviewService";
import { PagedResult, usePagedList } from "../hooks/usePagedList";
import { ReviewCard } from "./ReviewCard";
import { MyPagination } from "./MyPagination";
import { countReviewFilters, DEFAULT_REVIEW_FILTERS, ReviewFilter, ReviewFilters } from "./ReviewFilter";
import { CollapsibleFilters } from "./CollapsibleFilters";
import { EmptyState, LoadError } from "./StatusStates";
import { STICKY_TOP } from "../theme/layout";

type ReviewListProps = {
    /** Loads one page with the applied page, sort and filters (`{ success, data | message }`). */
    load: (params: ReviewFilterParams) => Promise<PagedResult<any>>;
    /** Whose or which reviews (e.g. the username); a change loads again. */
    scope: string;
    /** How the cards look, see `ReviewCard`. */
    mode: 'media' | 'profile';
    /** The empty state while no filter is set; with filters set the list offers to clear them instead. */
    empty: { title: string; description?: string; action?: ComponentChildren };
    /** The URL parameters Clear leaves (e.g. the media page's tab); none by default. */
    clearParams?: Record<string, string>;
    /** Passed along with every URL change (the media page keeps its title in the router state). */
    routerState?: unknown;
    /** Lets the owner delete a review from the list (after a confirmation); it is then dropped without a reload. */
    canDelete?: boolean;
};

/**
 * A paged list of reviews with the sort and filter panel beside it on large screens (collapsed above it on smaller
 * ones, `CollapsibleFilters`, with the active filter count), shared by a title's reviews and a profile's Reviews tab. The applied sort, score range, written-only switch and page live in the URL, so a filtered view
 * can be linked and survives a reload; the panel follows the URL (Back and Forward included) and stays usable
 * when nothing matches, and the empty state then offers to clear the filters. Loading shows placeholder cards,
 * a failure its message with Retry, and paging scrolls back to the list's heading.
 */
export function ReviewList({ load, scope, mode, empty, clearParams = {}, routerState, canDelete = false }: ReviewListProps) {
    const [searchParams, setSearchParams] = useSearchParams();
    const headingRef = useRef<HTMLHeadingElement>(null);
    // The message stays while the snackbar closes, so the closing toast keeps its text
    const [deleteError, setDeleteError] = useState({ message: '', open: false });

    const page = Number.parseInt(searchParams.get('page') || '1', 10);
    const sortBy = searchParams.get('sortBy') || DEFAULT_REVIEW_FILTERS.sortBy;
    const minScore = searchParams.get('minScore') ? Number.parseFloat(searchParams.get('minScore')!) : 1;
    const maxScore = searchParams.get('maxScore') ? Number.parseFloat(searchParams.get('maxScore')!) : 10;
    const hasWrittenText = searchParams.get('hasWrittenText') === 'true';

    const applied: ReviewFilters = { sortBy, scoreRange: [minScore, maxScore], hasWrittenText };
    const filtered = minScore > 1 || maxScore < 10 || hasWrittenText;

    const reviews = usePagedList<any>(
        () => load({ page, sortBy, minScore, maxScore, hasWrittenText }),
        `${scope}|${page}|${sortBy}|${minScore}|${maxScore}|${hasWrittenText}`,
    );

    const navigateOptions = { state: routerState };

    const handlePageChange = (_event: unknown, newPage: number) => {
        setSearchParams(prev => {
            const next = new URLSearchParams(prev);
            next.set('page', newPage.toString());
            return next;
        }, navigateOptions);
        headingRef.current?.scrollIntoView({ block: 'start' });
    };

    const handleApply = (filters: ReviewFilters) => {
        const next = new URLSearchParams();
        next.set('sortBy', filters.sortBy);
        next.set('minScore', filters.scoreRange[0].toString());
        next.set('maxScore', filters.scoreRange[1].toString());
        if (filters.hasWrittenText) next.set('hasWrittenText', 'true');
        next.set('page', '1');
        setSearchParams(next, navigateOptions);
    };

    const handleClear = () => setSearchParams(clearParams, navigateOptions);

    const handleDelete = async (reviewId: number) => {
        if (!globalThis.confirm("Are you sure you want to delete this review? This cannot be undone!")) return;

        const result = await reviewService.deleteReview(reviewId);
        if (result.success)
            reviews.mutate(list => ({ ...list, items: list.items.filter(r => r.id !== reviewId), totalCount: list.totalCount - 1 }));
        else
            setDeleteError({ message: result.message || "Failed to delete review.", open: true });
    };

    const closeError = () => setDeleteError(prev => ({ ...prev, open: false }));

    const list = reviews.loading ? (
        <Box role="status" aria-busy="true" aria-label="Loading reviews">
            {Array.from({ length: 3 }, (_, i) => <Skeleton key={i} variant="rounded" height={170} sx={{ mb: 2.5, borderRadius: '14px' }} />)}
        </Box>
    ) : reviews.error ? (
        <LoadError message={reviews.error} onRetry={reviews.retry} />
    ) : reviews.items.length === 0 ? (
        filtered ? (
            <EmptyState
                icon={FilterAltOffOutlinedIcon}
                title="No reviews match these filters"
                description="Try a wider score range or include reviews without text."
                action={<Button variant="outlined" onClick={handleClear}>Clear filters</Button>}
            />
        ) : (
            <EmptyState icon={RateReviewOutlinedIcon} title={empty.title} description={empty.description} action={empty.action} />
        )
    ) : <>
        {reviews.items.map(rev => <ReviewCard key={rev.id} rev={rev} mode={mode} onDelete={canDelete ? handleDelete : undefined} />)}
        {reviews.totalPages > 1 && <MyPagination page={page} totalPages={reviews.totalPages} onPageChange={handlePageChange} size="large" />}
    </>;

    return <Box component="section">
        <Typography ref={headingRef} variant="h4" component="h2" sx={{ mb: 2.5, scrollMarginTop: STICKY_TOP }}>
            {reviews.loading || reviews.error ? 'Reviews' : `Reviews (${reviews.totalCount})`}
        </Typography>

        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', lg: 'minmax(0, 1fr) 320px' }, gap: { xs: 0, lg: 4 }, alignItems: 'start' }}>
            {/* Large screens: a sticky side column. The grid item itself is sticky: the grid aligns items to the
                start, so a sticky box inside it would have no room to move. Smaller screens: collapsed above the list */}
            <Box sx={{ order: { xs: 0, lg: 1 }, position: { lg: 'sticky' }, top: { lg: STICKY_TOP } }}>
                <CollapsibleFilters title="Sort & filter" activeCount={countReviewFilters(applied)}>
                    <ReviewFilter filters={applied} handleApply={handleApply} handleClear={handleClear} />
                </CollapsibleFilters>
            </Box>
            <Box sx={{ order: { xs: 1, lg: 0 }, minWidth: 0 }}>{list}</Box>
        </Box>

        <Snackbar open={deleteError.open} autoHideDuration={5000} onClose={closeError} anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}>
            <Alert severity="error" variant="filled" onClose={closeError}>{deleteError.message}</Alert>
        </Snackbar>
    </Box>
}
