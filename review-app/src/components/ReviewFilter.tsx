import { Box, FormControlLabel, Slider, Switch, Typography } from "@mui/material";
import { useEffect, useState } from "preact/hooks";
import { FilterPanel, SelectField } from "./FilterPanel";

/** The filters of a review list. */
export type ReviewFilters = {
    sortBy: string;
    /** `[min, max]` of the score, 1 to 10. */
    scoreRange: number[];
    hasWrittenText: boolean;
};

/** No filter: every score, newest first. */
export const DEFAULT_REVIEW_FILTERS: ReviewFilters = { sortBy: 'created_desc', scoreRange: [1, 10], hasWrittenText: false };

/**
 * How many review filters differ from {@link DEFAULT_REVIEW_FILTERS}, for the "Filters" button of smaller
 * screens: another sort order, a narrowed score range (one filter, whichever end moved) and written reviews only.
 * @param filters The applied filters.
 * @returns The count of active filters.
 */
export function countReviewFilters(filters: ReviewFilters): number {
    const [min, max] = filters.scoreRange;
    return (filters.sortBy !== DEFAULT_REVIEW_FILTERS.sortBy ? 1 : 0)
        + (min > 1 || max < 10 ? 1 : 0)
        + (filters.hasWrittenText ? 1 : 0);
}

/** The sort keys the review list endpoints accept. */
const SORT_OPTIONS = [
    { value: 'created_desc', label: 'Newest first' },
    { value: 'created_asc', label: 'Oldest first' },
    { value: 'updated_desc', label: 'Recently updated' },
    { value: 'updated_asc', label: 'Least recently updated' },
    { value: 'score_desc', label: 'Highest score' },
    { value: 'score_asc', label: 'Lowest score' },
];

const SCORE_MARKS = Array.from({ length: 10 }, (_, i) => ({ value: i + 1 }));

type ReviewFilterProps = {
    /** The applied filters. The form starts from them and follows later changes (e.g. the browser's Back button). */
    filters: ReviewFilters;
    /** Receives the edited filters when Apply is pressed (or Enter). */
    handleApply: (filters: ReviewFilters) => void;
    /** Called after the form reset itself, so the parent can drop the filters from its state or URL. */
    handleClear: () => void;
    /** Disables Apply and Clear. */
    disabled?: boolean;
};

/**
 * The sort and filter panel of a review list (sort order, score range, written reviews only); `ReviewList`
 * keeps it sticky beside the list on large screens and collapses it above the list on smaller ones. Edits stay in a
 * draft until Apply, so every slider move doesn't refetch; a change of the applied filters replaces the draft.
 */
export function ReviewFilter({ filters, handleApply, handleClear, disabled = false }: ReviewFilterProps) {
    const [draft, setDraft] = useState<ReviewFilters>(filters);
    const appliedKey = JSON.stringify(filters);

    useEffect(() => setDraft(filters), [appliedKey]);

    const update = <K extends keyof ReviewFilters>(key: K, value: ReviewFilters[K]) =>
        setDraft(prev => ({ ...prev, [key]: value }));

    const handleClearClick = () => {
        setDraft(DEFAULT_REVIEW_FILTERS);
        handleClear();
    };

    return <FilterPanel stacked title="Sort & filter" onApply={() => handleApply(draft)} onClear={handleClearClick} disabled={disabled}>
        <SelectField label="Sort by" value={draft.sortBy} onChange={value => update('sortBy', value)} options={SORT_OPTIONS} />

        <Box sx={{ px: 1 }}>
            <Typography variant="body2" fontWeight={600} gutterBottom>
                Score range: {draft.scoreRange[0]} - {draft.scoreRange[1]}
            </Typography>
            <Slider
                value={draft.scoreRange}
                onChange={(_e, value) => update('scoreRange', value as number[])}
                step={0.5} min={1} max={10} marks={SCORE_MARKS}
                valueLabelDisplay="auto"
                getAriaLabel={index => index === 0 ? 'Lowest score' : 'Highest score'}
            />
        </Box>

        <FormControlLabel
            control={<Switch checked={draft.hasWrittenText} onChange={e => update('hasWrittenText', e.currentTarget.checked)} />}
            label="Only written reviews"
        />
    </FilterPanel>
}
