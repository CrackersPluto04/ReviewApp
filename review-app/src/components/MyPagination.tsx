import { Box, Pagination } from "@mui/material";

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

/** The pager used by every paged list, with first / last buttons and the current page in the accent color. */
export function MyPagination({ page, totalPages, onPageChange, size, mt = 4, mb = 4 }: MyPaginationProps) {
    return <Box sx={{ display: 'flex', justifyContent: 'center', mt, mb }}>
        <Pagination
            count={Math.min(totalPages, MAX_PAGES)}
            page={page}
            onChange={onPageChange}
            size={size}
            color="primary"
            showFirstButton
            showLastButton
        />
    </Box>
}
