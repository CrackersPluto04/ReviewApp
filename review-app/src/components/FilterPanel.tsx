import { Box, Button, MenuItem, TextField, Typography } from '@mui/material';
import TuneIcon from '@mui/icons-material/Tune';
import { ComponentChildren } from 'preact';
import { Option } from '../utils/discoverOptions';
import { useFilterContainer } from './CollapsibleFilters';

type FilterPanelProps = {
    /** Turns the drafts into the applied filters; also runs on Enter in any field. */
    onApply: () => void;
    /** Resets the filters to their defaults. */
    onClear: () => void;
    /** The fields, laid out in an even grid, or one below the other with `stacked`. */
    children: ComponentChildren;
    /** One field per row, for a panel in a narrow side column. */
    stacked?: boolean;
    /** The panel's heading and accessible name; "Filters" by default. */
    title?: string;
    /** Disables Apply and Clear. */
    disabled?: boolean;
};

/**
 * The filter area of the discover pages and review lists: the fields on a recessed surface with Apply and Clear.
 * It is a form, so Enter in a field applies, like the Apply button.
 *
 * Inside {@link CollapsibleFilters} it fits its container: no heading of its own (the toggle or the sheet names
 * it), in the bottom sheet no surface of its own and full-width buttons, and applying or clearing closes the sheet.
 */
export function FilterPanel({ onApply, onClear, children, title = 'Filters', disabled = false, stacked = false }: FilterPanelProps) {
    const { placement, close } = useFilterContainer();
    const inSheet = placement === 'sheet';

    const submit = (e: Event) => {
        e.preventDefault();
        onApply();
        close();
    };

    const clear = () => {
        onClear();
        close();
    };

    return <Box
        component="form"
        aria-label={title}
        onSubmit={submit}
        sx={inSheet
            ? { pt: 1 }
            : { p: { xs: 2, md: 2.5 }, mb: placement === 'inline' ? 3 : 0, borderRadius: 3, bgcolor: 'surface.sunken', border: 1, borderColor: 'surface.border' }}
    >
        {placement === 'inline' && (
            <Typography variant="overline" color="text.secondary" sx={{ display: 'flex', alignItems: 'center', gap: 0.75, mb: 1.5, lineHeight: 1 }}>
                <TuneIcon fontSize="small" /> {title}
            </Typography>
        )}

        {/* `stacked` is for a side column; collapsed above a list (medium screens) the fields share the width */}
        <Box sx={{ display: 'grid', gridTemplateColumns: (stacked && placement === 'inline') || inSheet ? 'minmax(0, 1fr)' : 'repeat(auto-fill, minmax(min(100%, 170px), 1fr))', gap: 2, alignItems: 'start' }}>
            {children}
        </Box>

        <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 1.5, mt: inSheet ? 3 : 2, '& > *': inSheet ? { flex: 1 } : {} }}>
            <Button variant={inSheet ? 'outlined' : 'text'} onClick={clear} disabled={disabled}>Clear</Button>
            <Button type="submit" variant="contained" disabled={disabled}>Apply</Button>
        </Box>
    </Box>
}

type SelectFieldProps = {
    label: string;
    value: string;
    onChange: (value: string) => void;
    options: Option[];
    /** The label of an extra "no filter" choice with the value `''` (e.g. "Any genre"); none without it. */
    emptyLabel?: string;
};

/**
 * A labelled select of a filter panel. Being a `TextField` it ties the label to the field, so the combobox is
 * named by its label (followed by the shown value, as MUI's select announces both).
 */
export function SelectField({ label, value, onChange, options, emptyLabel }: SelectFieldProps) {
    return <TextField
        select
        size="small"
        label={label}
        value={value}
        onChange={e => onChange((e.target as HTMLInputElement).value)}
        // The "no filter" choice has an empty value: without these the label would sit on top of its text
        slotProps={emptyLabel !== undefined ? { select: { displayEmpty: true }, inputLabel: { shrink: true } } : undefined}
    >
        {emptyLabel !== undefined && <MenuItem value=""><em>{emptyLabel}</em></MenuItem>}
        {options.map(o => <MenuItem key={o.value} value={o.value}>{o.label}</MenuItem>)}
    </TextField>
}

type NumberFieldProps = {
    label: string;
    value: string;
    onChange: (value: string) => void;
    min?: number;
    max?: number;
};

/** A labelled whole-number field of a filter panel; the value stays a string, empty meaning "no filter". */
export function NumberField({ label, value, onChange, min = 0, max }: NumberFieldProps) {
    return <TextField
        size="small"
        type="number"
        label={label}
        value={value}
        onChange={e => onChange(e.currentTarget.value)}
        slotProps={{ htmlInput: { min, max, inputMode: 'numeric' } }}
    />
}
