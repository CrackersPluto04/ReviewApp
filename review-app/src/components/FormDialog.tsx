import { Alert, Box, Button, Dialog, DialogActions, DialogContent, Typography } from "@mui/material";
import { ComponentChildren } from "preact";
import { DialogTitleBar } from "./DialogTitleBar";
import { useFullScreenDialog } from "../theme/layout";

type FormDialogProps = {
    open: boolean;
    /** Cancel, Escape and a click outside; ignored while `busy`. */
    onClose: () => void;
    /** The dialog's heading and accessible name. */
    title: string;
    /** A short explanation under the title. */
    description?: ComponentChildren;
    /** A failure to show above the fields. */
    error?: string;
    /** The fields. */
    children?: ComponentChildren;
    /** Runs on the submit button and on Enter in a single-line field, unless the button is disabled. */
    onSubmit: () => void;
    submitLabel: string;
    /** The text of the button that closes without submitting; "Cancel" by default. */
    cancelLabel?: string;
    submitDisabled?: boolean;
    /** A request is running: the submit button shows `busyLabel` and the dialog can't be closed. */
    busy?: boolean;
    /** The submit button's text while `busy`, e.g. "Creating..."; "Saving..." by default. */
    busyLabel?: string;
    /** A destructive action (deleting, logging out everywhere): the submit button is red. */
    danger?: boolean;
    maxWidth?: 'xs' | 'sm';
    /** Takes the whole screen on small screens, for forms with several fields (the collection editor). */
    fullScreenOnSmall?: boolean;
};

/**
 * The shared shape of the app's small form dialogs (account changes, collections, the profile picture): a title, an
 * optional explanation and error, the fields, and a cancel button next to one primary (or, for destructive actions, red)
 * button. It is a real form, so Enter submits, and it can't be closed while its request runs.
 *
 * Short forms stay centred on every screen; `fullScreenOnSmall` ones fill a phone's screen, with a close button in
 * the title and the buttons kept at the bottom while the fields scroll.
 */
export function FormDialog({ open, onClose, title, description, error, children, onSubmit, submitLabel, cancelLabel = 'Cancel', submitDisabled = false, busy = false, busyLabel = 'Saving...', danger = false, maxWidth = 'xs', fullScreenOnSmall = false }: FormDialogProps) {
    const fullScreen = useFullScreenDialog() && fullScreenOnSmall;

    const submit = (e: Event) => {
        e.preventDefault();
        if (!submitDisabled && !busy) onSubmit();
    };

    return <Dialog open={open} onClose={busy ? undefined : onClose} fullWidth maxWidth={maxWidth} fullScreen={fullScreen}>
        {/* A flex column, so a full-screen form scrolls its fields and keeps the buttons in view */}
        <Box component="form" onSubmit={submit} noValidate sx={{ display: 'flex', flexDirection: 'column', minHeight: 0, flex: '1 1 auto' }}>
            <DialogTitleBar showClose={fullScreen} onClose={onClose} closeDisabled={busy}>{title}</DialogTitleBar>

            <DialogContent>
                {description && <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>{description}</Typography>}
                {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
                {children}
            </DialogContent>

            <DialogActions sx={{ px: 3, pb: 2.5 }}>
                <Button onClick={onClose} color="inherit" disabled={busy}>{cancelLabel}</Button>
                <Button type="submit" variant="contained" color={danger ? 'error' : 'primary'} disabled={submitDisabled || busy} sx={{ minWidth: 96 }}>
                    {busy ? busyLabel : submitLabel}
                </Button>
            </DialogActions>
        </Box>
    </Dialog>
}
