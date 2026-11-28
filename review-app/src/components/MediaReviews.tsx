import { Box, Button, Skeleton, Typography } from "@mui/material";
import RateReviewOutlinedIcon from "@mui/icons-material/RateReviewOutlined";
import FilterAltOffOutlinedIcon from "@mui/icons-material/FilterAltOffOutlined";
import { useRef } from "preact/hooks";
import { useLocation, useSearchParams } from "react-router-dom";
import { MediaDto } from "../types/types";
import { reviewService } from "../services/ReviewService";
import { usePagedList } from "../hooks/usePagedList";
import { ReviewCard } from "./ReviewCard";
import { MyPagination } from "./MyPagination";
import { DEFAULT_REVIEW_FILTERS, ReviewFilter, ReviewFilters } from "./ReviewFilter";
import { EmptyState, LoadError } from "./StatusStates";

type MediaReviewsProps = {
    media: MediaDto;
    /** Offered from the empty list ("Rate & review"): the media page switches to its review tab. */
    onReview?: () => void;
};

/**
 * The public reviews of a title, paged, with the sort and filter panel beside them. The applied sort, score
 * range, written-only switch and page live in the URL, so a filtered view can be linked and survives a reload;
 * the panel follows the URL (Back and Forward included) and stays usable when nothing matches, offering to clear
 * the filters. The router state that carries the title is passed along on every URL change, otherwise the media
 * page would have to fetch the title again. Paging scrolls back to the section's heading.
 */
export function MediaReviews({ media, onReview }: MediaReviewsProps) {
    const [searchParams, setSearchParams] = useSearchParams();
    const location = useLocation();
    const headingRef = useRef<HTMLHeadingElement>(null);

    const page = Number.parseInt(searchParams.get('page') || '1', 10);
    const sortBy = searchParams.get('sortBy') || DEFAULT_REVIEW_FILTERS.sortBy;
    const minScore = searchParams.get('minScore') ? Number.parseFloat(searchParams.get('minScore')!) : 1;
    const maxScore = searchParams.get('maxScore') ? Number.parseFloat(searchParams.get('maxScore')!) : 10;
    const hasWrittenText = searchParams.get('hasWrittenText') === 'true';

    const applied: ReviewFilters = { sortBy, scoreRange: [minScore, maxScore], hasWrittenText };
    const filtered = minScore > 1 || maxScore < 10 || hasWrittenText;

    const reviews = usePagedList<any>(
        () => reviewService.getMediaReviews({ mediaType: media.mediaType, externalApiId: media.externalApiID, page, sortBy, minScore, maxScore, hasWrittenText }),
        `${media.mediaType}|${media.externalApiID}|${page}|${sortBy}|${minScore}|${maxScore}|${hasWrittenText}`,
    );

    const handlePageChange = (_event: unknown, newPage: number) => {
        setSearchParams(prev => {
            const next = new URLSearchParams(prev);
            next.set('page', newPage.toString());
            return next;
        }, { state: location.state });
        headingRef.current?.scrollIntoView({ block: 'start' });
    };

    const handleApply = (filters: ReviewFilters) => {
        const next = new URLSearchParams();
        next.set('sortBy', filters.sortBy);
        next.set('minScore', filters.scoreRange[0].toString());
        next.set('maxScore', filters.scoreRange[1].toString());
        if (filters.hasWrittenText) next.set('hasWrittenText', 'true');
        next.set('page', '1');
        setSearchParams(next, { state: location.state });
    };

    const handleClear = () => setSearchParams({ tab: 'details' }, { state: location.state });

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
            <EmptyState
                icon={RateReviewOutlinedIcon}
                title="No reviews yet"
                description="Be the first to share what you think."
                action={onReview && <Button variant="contained" onClick={onReview}>Rate & review</Button>}
            />
        )
    ) : <>
        {reviews.items.map(rev => <ReviewCard key={rev.id} rev={rev} />)}
        {reviews.totalPages > 1 && <MyPagination page={page} totalPages={reviews.totalPages} onPageChange={handlePageChange} size="large" />}
    </>;

    return <Box component="section" aria-labelledby="media-reviews-heading">
        <Typography ref={headingRef} id="media-reviews-heading" variant="h4" component="h2" sx={{ mb: 2.5, scrollMarginTop: 88 }}>
            {reviews.loading ? 'Reviews' : `Reviews (${reviews.totalCount})`}
        </Typography>

        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'minmax(0, 1fr) 320px' }, gap: { xs: 1, md: 4 }, alignItems: 'start' }}>
            {/* The filters come first on narrow screens, above the list they filter */}
            <Box sx={{ order: { xs: 0, md: 1 } }}>
                <ReviewFilter filters={applied} handleApply={handleApply} handleClear={handleClear} />
            </Box>
            <Box sx={{ order: { xs: 1, md: 0 }, minWidth: 0 }}>{list}</Box>
        </Box>
    </Box>
}
