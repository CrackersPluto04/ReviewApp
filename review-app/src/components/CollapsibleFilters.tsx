import { Box, Button, Collapse, Drawer, IconButton, Typography } from '@mui/material';
import TuneIcon from '@mui/icons-material/Tune';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import CloseIcon from '@mui/icons-material/Close';
import { ComponentChildren, createContext } from 'preact';
import { useContext, useId, useState } from 'preact/hooks';
import { ScreenClass, useScreenClass } from '../theme/layout';

/** Where a filter panel is shown, so it can fit in: as it is, inside a collapsible section, or in a bottom sheet. */
export type FilterPlacement = 'inline' | 'collapsible' | 'sheet';

type FilterContainer = {
    placement: FilterPlacement;
    /** Closes the sheet; nothing elsewhere. Panels call it after Apply / Clear, so the results come into view. */
    close: () => void;
};

const FilterContainerContext = createContext<FilterContainer>({ placement: 'inline', close: () => {} });

/**
 * The placement of the filter panel being rendered and a way to close its sheet, for panels that adapt to
 * {@link CollapsibleFilters} (no heading of their own inside it, no recessed surface inside the sheet).
 * Outside of one it is `inline` with a no-op `close`.
 * @returns The placement and the close callback.
 */
export function useFilterContainer(): FilterContainer {
    return useContext(FilterContainerContext);
}

const PLACEMENT: Record<ScreenClass, FilterPlacement> = { large: 'inline', medium: 'collapsible', small: 'sheet' };

type CollapsibleFiltersProps = {
    /** The filter panel (e.g. a `FilterPanel`). */
    children: ComponentChildren;
    /** How many filters differ from their defaults, shown on the button so hidden filters aren't forgotten. */
    activeCount: number;
    /** The button's and the sheet's heading; "Filters" by default. */
    title?: string;
};

/**
 * Puts a filter panel where it fits the screen class: as it is on large screens; behind a "Filters" toggle on
 * medium ones (open at first only when a filter is active, so the results come first); in a bottom sheet opened by
 * a "Filters" button on small ones. The buttons show the active filter count. The panel is rendered once in every
 * case (the sheet's content only while it is open), so its fields and buttons exist only once on the page.
 * Panels close the sheet after applying through {@link useFilterContainer}.
 */
export function CollapsibleFilters({ children, activeCount, title = 'Filters' }: CollapsibleFiltersProps) {
    const placement = PLACEMENT[useScreenClass()];
    const [expanded, setExpanded] = useState(activeCount > 0);
    const [sheetOpen, setSheetOpen] = useState(false);
    const regionId = useId();

    const label = activeCount > 0 ? `${title}, ${activeCount} active` : title;
    const count = activeCount > 0 && (
        <Box component="span" aria-hidden="true" sx={{ ml: 1, minWidth: 22, height: 22, px: 0.75, borderRadius: 11, bgcolor: 'primary.main', color: 'primary.contrastText', fontSize: '0.75rem', fontWeight: 700, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
            {activeCount}
        </Box>
    );

    if (placement === 'inline')
        return <FilterContainerContext.Provider value={{ placement, close: () => {} }}>{children}</FilterContainerContext.Provider>;

    if (placement === 'collapsible')
        return <Box sx={{ mb: 3 }}>
            <Button
                variant="outlined"
                color="inherit"
                startIcon={<TuneIcon />}
                endIcon={<ExpandMoreIcon sx={{ transition: 'transform 200ms', transform: expanded ? 'rotate(180deg)' : 'none' }} />}
                aria-expanded={expanded}
                aria-controls={regionId}
                aria-label={label}
                onClick={() => setExpanded(open => !open)}
                sx={{ borderColor: 'surface.border' }}
            >
                {title}{count}
            </Button>
            <Collapse in={expanded} id={regionId}>
                <Box sx={{ pt: 2 }}>
                    <FilterContainerContext.Provider value={{ placement, close: () => {} }}>{children}</FilterContainerContext.Provider>
                </Box>
            </Collapse>
        </Box>;

    const close = () => setSheetOpen(false);

    return <Box sx={{ mb: 3 }}>
        <Button variant="outlined" color="inherit" startIcon={<TuneIcon />} aria-haspopup="dialog" aria-label={label} onClick={() => setSheetOpen(true)} sx={{ borderColor: 'surface.border' }}>
            {title}{count}
        </Button>
        <Drawer
            anchor="bottom"
            open={sheetOpen}
            onClose={close}
            slotProps={{
                paper: {
                    role: 'dialog',
                    'aria-label': title,
                    sx: {
                        borderTopLeftRadius: 20, borderTopRightRadius: 20, maxHeight: '85vh',
                        bgcolor: 'surface.raised', px: 2, pt: 1, pb: 'calc(16px + env(safe-area-inset-bottom))',
                    },
                },
            }}
        >
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1 }}>
                <Typography variant="h6" component="h2">{title}</Typography>
                <IconButton aria-label={`Close ${title.toLowerCase()}`} onClick={close}>
                    <CloseIcon />
                </IconButton>
            </Box>
            <FilterContainerContext.Provider value={{ placement, close }}>{children}</FilterContainerContext.Provider>
        </Drawer>
    </Box>
}
