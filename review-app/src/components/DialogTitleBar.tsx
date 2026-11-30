import { DialogTitle, IconButton } from "@mui/material";
import CloseIcon from '@mui/icons-material/Close';
import { ComponentChildren } from "preact";

type DialogTitleBarProps = {
    /** The dialog's heading (and, through `DialogTitle`, its accessible name). */
    children: ComponentChildren;
    /** Shows the close button; leave it out when the dialog's footer already closes it and it isn't full screen. */
    showClose: boolean;
    onClose: () => void;
    /** The close button's accessible name; "Close" by default. */
    closeLabel?: string;
    /** Disables the close button, e.g. while the dialog's request runs. */
    closeDisabled?: boolean;
    id?: string;
};

/**
 * A dialog title with an optional close button at its end. Full-screen dialogs (small screens, see
 * `useFullScreenDialog`) need one, because they have no backdrop to click and the footer can be far below.
 */
export function DialogTitleBar({ children, showClose, onClose, closeLabel = 'Close', closeDisabled = false, id }: DialogTitleBarProps) {
    return <DialogTitle id={id} sx={showClose ? { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1, pr: 1.5 } : undefined}>
        {children}
        {showClose && (
            <IconButton aria-label={closeLabel} onClick={onClose} disabled={closeDisabled} sx={{ flexShrink: 0 }}>
                <CloseIcon />
            </IconButton>
        )}
    </DialogTitle>
}
