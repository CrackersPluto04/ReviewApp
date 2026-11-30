import { Button, Dialog, DialogActions, DialogContent } from "@mui/material";
import { useNavigate } from "react-router-dom";
import { SubscriptionPanel } from "./SubscriptionPanel";
import { DialogTitleBar } from "./DialogTitleBar";
import { useFullScreenDialog } from "../theme/layout";

type SubscriptionDialogProps = {
    open: boolean;
    onClose: () => void;
};

/**
 * Account settings > Subscription: the `SubscriptionPanel` in a dialog (full screen on small screens, closed from
 * its title there), with a shortcut to the plans page. The panel is only mounted while the dialog is open, so it
 * loads a fresh status every time.
 */
export function SubscriptionDialog({ open, onClose }: SubscriptionDialogProps) {
    const navigate = useNavigate();
    const fullScreen = useFullScreenDialog();

    return <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm" fullScreen={fullScreen}>
        <DialogTitleBar showClose={fullScreen} onClose={onClose}>Subscription</DialogTitleBar>

        <DialogContent>
            {open && <SubscriptionPanel />}
        </DialogContent>

        <DialogActions sx={{ px: 3, pb: 2.5 }}>
            <Button onClick={() => { onClose(); navigate('/premium'); }}>See plans</Button>
            {!fullScreen && <Button onClick={onClose}>Close</Button>}
        </DialogActions>
    </Dialog>
}
