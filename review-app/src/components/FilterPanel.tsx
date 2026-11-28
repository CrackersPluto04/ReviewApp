import { Box, Button, MenuItem, TextField, Typography } from '@mui/material';
import TuneIcon from '@mui/icons-material/Tune';
import { ComponentChildren } from 'preact';
import { Option } from '../utils/discoverOptions';

type FilterPanelProps = {
    /** Turns the drafts into the applied filters; also runs on Enter in any field. */
    onApply: () => void;
    /** Resets the filters to their defaults. */
    onClear: () => void;
    /** The fields, laid out in an even grid. */
    children: ComponentChildren;
};

/**
 * The filter area of the discover pages: the fields in a grid on a recessed surface with Apply and Clear. It is a
 * form, so Enter in a field applies, like the Apply button.
 */
export function FilterPanel({ onApply, onClear, children }: FilterPanelProps) {
    const submit = (e: Event) => {
        e.preventDefault();
        onApply();
    };

    return <Box
        component="form"
        aria-label="Filters"
        onSubmit={submit}
        sx={{ p: { xs: 2, md: 2.5 }, mb: 3, borderRadius: 3, bgcolor: 'surface.sunken', border: 1, borderColor: 'surface.border' }}
    >
        <Typography variant="overline" color="text.secondary" sx={{ display: 'flex', alignItems: 'center', gap: 0.75, mb: 1.5, lineHeight: 1 }}>
            <TuneIcon fontSize="small" /> Filters
        </Typography>

        <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 170px), 1fr))', gap: 2, alignItems: 'start' }}>
            {children}
        </Box>

        <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 1.5, mt: 2 }}>
            <Button variant="text" onClick={onClear}>Clear</Button>
            <Button type="submit" variant="contained">Apply</Button>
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
