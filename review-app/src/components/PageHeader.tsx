import { Box, Typography } from '@mui/material';
import { ComponentChildren } from 'preact';

type PageHeaderProps = {
    /** The page's `h1`. */
    title: ComponentChildren;
    /** A line under the title saying what the page is for. */
    subtitle?: ComponentChildren;
    /** Controls at the title's end (e.g. a type switch); they move under it on narrow screens. */
    actions?: ComponentChildren;
};

/** The title block at the top of a page, so every page opens with the same heading style and spacing. */
export function PageHeader({ title, subtitle, actions }: PageHeaderProps) {
    return <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-end', justifyContent: 'space-between', gap: 2, mb: 3 }}>
        <Box sx={{ minWidth: 0 }}>
            <Typography variant="h3" component="h1" sx={{ overflowWrap: 'anywhere' }}>{title}</Typography>
            {subtitle && <Typography color="text.secondary" sx={{ mt: 0.75 }}>{subtitle}</Typography>}
        </Box>

        {actions && <Box sx={{ flexShrink: 0 }}>{actions}</Box>}
    </Box>
}
