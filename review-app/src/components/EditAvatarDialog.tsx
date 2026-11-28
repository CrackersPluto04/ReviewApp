import { Dialog, DialogTitle, DialogContent, Typography, TextField, Box, Avatar, DialogActions, Button } from "@mui/material";
import { useEffect, useState } from "preact/hooks";

type EditAvatarDialogProps = {
    open: boolean;
    onClose: () => void;
    /** The picture URL the field starts with each time the dialog opens. */
    currentAvatarUrl: string;
    /** Receives the URL as typed; the caller saves it and closes the dialog. */
    onSave: (newUrl: string) => void;
};

/**
 * Sets the profile picture from a pasted image URL (pictures are not uploaded), with a live preview. Every
 * opening starts from the current picture, so a cancelled edit doesn't come back. It is a form, so Enter saves.
 */
export function EditAvatarDialog({ open, onClose, currentAvatarUrl = '', onSave }: EditAvatarDialogProps) {
    const [newAvatarUrl, setNewAvatarUrl] = useState(currentAvatarUrl);

    useEffect(() => {
        if (open) setNewAvatarUrl(currentAvatarUrl);
    }, [open]);

    const submit = (e: Event) => {
        e.preventDefault();
        onSave(newAvatarUrl);
    };

    return <Dialog open={open} onClose={onClose} fullWidth maxWidth="xs">
        <Box component="form" onSubmit={submit}>
            <DialogTitle>Update Profile Picture</DialogTitle>

            <DialogContent>
                <Box sx={{ display: 'flex', justifyContent: 'center', my: 2 }}>
                    <Avatar src={newAvatarUrl || undefined} sx={{ width: 112, height: 112, border: 4, borderColor: 'surface.sand' }} />
                </Box>
                <TextField
                    fullWidth
                    autoFocus
                    label="Image URL"
                    value={newAvatarUrl}
                    onChange={(e: any) => setNewAvatarUrl(e.target.value)}
                    placeholder="https://..."
                />
                <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                    Paste a direct link to an image; the preview shows how it will look.
                </Typography>
            </DialogContent>

            <DialogActions sx={{ px: 3, pb: 2.5 }}>
                <Button onClick={onClose} color="inherit">Cancel</Button>
                <Button type="submit" variant="contained">Save</Button>
            </DialogActions>
        </Box>
    </Dialog>
}
