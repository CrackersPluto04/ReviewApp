import { Avatar, Box, TextField } from "@mui/material";
import { useEffect, useState } from "preact/hooks";
import { FormDialog } from "./FormDialog";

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
 * opening starts from the current picture, so a cancelled edit doesn't come back.
 */
export function EditAvatarDialog({ open, onClose, currentAvatarUrl = '', onSave }: EditAvatarDialogProps) {
    const [newAvatarUrl, setNewAvatarUrl] = useState(currentAvatarUrl);

    useEffect(() => {
        if (open) setNewAvatarUrl(currentAvatarUrl);
    }, [open]);

    return <FormDialog
        open={open}
        onClose={onClose}
        title="Update profile picture"
        description="Paste a direct link to an image; the preview shows how it will look."
        onSubmit={() => onSave(newAvatarUrl)}
        submitLabel="Save"
    >
        <Box sx={{ display: 'flex', justifyContent: 'center', mb: 2.5 }}>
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
    </FormDialog>
}
