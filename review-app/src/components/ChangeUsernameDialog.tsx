import { Box, TextField, Typography } from "@mui/material";
import { useEffect, useState } from "preact/hooks";
import { MAX_USERNAME_LENGTH, usernameError } from "../utils/validation";
import { FormDialog } from "./FormDialog";

type ChangeUsernameDialogProps = {
    open: boolean;
    onClose: () => void;
    currentUsername: string;
    /** Performs the rename. The caller closes the dialog on success; a failure's message is shown here. */
    onSave: (newUsername: string) => Promise<{ success: boolean, message?: string }>;
};

/**
 * Renames the account. The username is checked against the same rules as the API (`usernameError`) while typing,
 * since usernames are part of profile URLs. Saving is disabled while the name is invalid or unchanged.
 */
export function ChangeUsernameDialog({ open, onClose, currentUsername, onSave }: ChangeUsernameDialogProps) {
    const [newUsername, setNewUsername] = useState(currentUsername);
    const [error, setError] = useState('');
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        if (open) {
            setNewUsername(currentUsername);
            setError('');
            setSaving(false);
        }
    }, [open, currentUsername]);

    const trimmed = newUsername.trim();
    const ruleError = usernameError(trimmed);
    const isUnchanged = trimmed === currentUsername;

    const handleSave = async () => {
        setSaving(true);
        setError('');

        const result = await onSave(trimmed);
        if (!result.success) {
            setError(result.message || 'Failed to change username.');
            setSaving(false);
        }
    };

    return <FormDialog
        open={open}
        onClose={onClose}
        title="Change username"
        description="Your username is part of your profile's address, so old links to your profile stop working."
        onSubmit={handleSave}
        submitLabel="Save"
        submitDisabled={!!ruleError || isUnchanged}
        busy={saving}
    >
        <Typography variant="body2" color="text.secondary">Current username</Typography>
        <Typography variant="h6" sx={{ mb: 2.5, overflowWrap: 'anywhere' }}>{currentUsername}</Typography>

        <TextField
            fullWidth
            autoFocus
            label="New username"
            value={newUsername}
            onChange={(e: any) => {
                setNewUsername(e.target.value);
                setError('');
            }}
            error={!!error || (newUsername.length > 0 && !!ruleError)}
            helperText={
                <Box component="span" sx={{ display: 'flex', justifyContent: 'space-between', gap: 2 }}>
                    <span>{error || (newUsername.length > 0 ? ruleError : '')}</span>
                    <span>{trimmed.length} / {MAX_USERNAME_LENGTH}</span>
                </Box>
            }
        />
    </FormDialog>
}
