import { Box, Pagination } from "@mui/material";
import { useScreenClass } from "../theme/layout";

/** The most pages TMDb serves for any list; later pages are refused. */
export const MAX_PAGES = 500;

type MyPaginationProps = {
    /** The current page, 1-based. */
    page: number;
    /** The page count the API reported; capped at {@link MAX_PAGES}. */
    totalPages: number;
    onPageChange: (_event: any, newPage: number) => void;
    size: "small" | "medium" | "large";
    /** Top and bottom margin in theme spacing units. */
    mt?: number;
    mb?: number;
};

/**
 * The pager used by every paged list, with first / last buttons and the current page in the accent color. On
 * small screens it is compact (the current page between the first and the last, previous / next, no first / last
 * buttons), so it fits a phone's width at full touch size.
 */
export function MyPagination({ page, totalPages, onPageChange, size, mt = 4, mb = 4 }: MyPaginationProps) {
    const compact = useScreenClass() === 'small';

    return <Box sx={{ display: 'flex', justifyContent: 'center', mt, mb }}>
        <Pagination
            count={Math.min(totalPages, MAX_PAGES)}
            page={page}
            onChange={onPageChange}
            size={compact ? 'medium' : size}
            color="primary"
            showFirstButton={!compact}
            showLastButton={!compact}
            siblingCount={compact ? 0 : 1}
            boundaryCount={1}
        />
    </Box>
}
