import { Box, Button, Chip, MenuItem, TextField, Typography } from "@mui/material";
import { AchievementSort, AchievementStatus, CATEGORY_OPTIONS, SORT_OPTIONS, STATUS_OPTIONS } from "../utils/achievements";
import { STICKY_TOP } from "../theme/layout";
import { useFilterContainer } from "./CollapsibleFilters";

type AchievementFilterBarProps = {
    /** The selected status filters; the filter state is owned by the parent (the URL). */
    statuses: AchievementStatus[];
    /** The selected category filters. */
    categories: string[];
    sort: AchievementSort;
    onToggleStatus: (status: AchievementStatus) => void;
    onToggleCategory: (category: string) => void;
    onSortChange: (sort: AchievementSort) => void;
    /** Clears every filter and the sort. */
    onReset: () => void;
};

type ToggleChipProps = {
    label: string;
    selected: boolean;
    onClick: () => void;
};

function ToggleChip({ label, selected, onClick }: ToggleChipProps) {
    return <Chip
        label={label}
        clickable
        onClick={onClick}
        aria-pressed={selected}
        color={selected ? 'primary' : 'default'}
        variant={selected ? 'filled' : 'outlined'}
        size="small"
    />
}

/**
 * The status and category chips and the sort select of the achievements tab. Filters apply instantly (no Apply
 * button) and every chip is a repeatable toggle: statuses are OR-ed, categories are OR-ed and the two groups
 * AND-ed (see `filterAndSortAchievements`). Sticky below the header on large screens; inside `CollapsibleFilters`
 * (smaller screens) it is a plain block, and in the bottom sheet a Done button closes it.
 */
export function AchievementFilterBar({ statuses, categories, sort, onToggleStatus, onToggleCategory, onSortChange, onReset }: AchievementFilterBarProps) {
    const hasActiveFilter = statuses.length > 0 || categories.length > 0 || sort !== 'default';
    const { placement, close } = useFilterContainer();
    const inSheet = placement === 'sheet';

    return <Box
        // Only sticky as a bar of its own (large screens): wrapped onto several lines it would cover a small screen
        sx={inSheet
            ? { pt: 1 }
            : { p: 2, mb: placement === 'inline' ? 3 : 0, borderRadius: 3, border: 1, borderColor: 'surface.border', position: placement === 'inline' ? 'sticky' : 'static', top: STICKY_TOP, zIndex: 2, bgcolor: 'surface.sunken' }}
    >
        <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 2 }}>
            <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1 }}>
                <Typography variant="body2" fontWeight="bold" color="text.secondary">Status:</Typography>
                {STATUS_OPTIONS.map(o => (
                    <ToggleChip key={o.value} label={o.label} selected={statuses.includes(o.value)} onClick={() => onToggleStatus(o.value)} />
                ))}
            </Box>

            <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1 }}>
                <Typography variant="body2" fontWeight="bold" color="text.secondary">Category:</Typography>
                {CATEGORY_OPTIONS.map(c => (
                    <ToggleChip key={c} label={c} selected={categories.includes(c)} onClick={() => onToggleCategory(c)} />
                ))}
            </Box>

            <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1, ml: { md: 'auto' } }}>
                <TextField
                    select
                    size="small"
                    label="Sort by"
                    value={sort}
                    onChange={(e) => onSortChange((e.target as HTMLInputElement).value as AchievementSort)}
                    sx={{ minWidth: 170 }}
                >
                    {SORT_OPTIONS.map(o => <MenuItem key={o.value} value={o.value}>{o.label}</MenuItem>)}
                </TextField>

                <Button size="small" onClick={onReset} disabled={!hasActiveFilter}>
                    Reset
                </Button>
            </Box>
        </Box>

        {/* The filters apply at once, so the sheet only needs a way back to the results */}
        {inSheet && <Button fullWidth variant="contained" onClick={close} sx={{ mt: 3 }}>Done</Button>}
    </Box>
}
