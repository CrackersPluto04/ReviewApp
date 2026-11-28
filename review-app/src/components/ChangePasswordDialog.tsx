import { TextField } from "@mui/material";
import { useEffect, useState } from "preact/hooks";
import { MAX_PASSWORD_LENGTH, MIN_PASSWORD_LENGTH } from "../utils/validation";
import { FormDialog } from "./FormDialog";

type ChangePasswordDialogProps = {
    open: boolean;
    onClose: () => void;
    /** Performs the change. The caller closes the dialog on success; a failure's message is shown here. */
    onSave: (currentPassword: string, newPassword: string) => Promise<{ success: boolean, message?: string }>;
};

/**
 * Asks for the current password and the new one (twice). The length limits come from `utils/validation`. The
 * other devices are logged out by the API, this one stays logged in. All fields are cleared whenever the dialog
 * opens or closes, and the current password after a failed attempt.
 */
export function ChangePasswordDialog({ open, onClose, onSave }: ChangePasswordDialogProps) {
    const [currentPassword, setCurrentPassword] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [error, setError] = useState('');
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        setCurrentPassword('');
        setNewPassword('');
        setConfirmPassword('');
        setError('');
        setSaving(false);
    }, [open]);

    const isNewLengthInvalid = newPassword.length < MIN_PASSWORD_LENGTH || newPassword.length > MAX_PASSWORD_LENGTH;
    const isSameAsCurrent = newPassword.length > 0 && newPassword === currentPassword;
    const isConfirmMismatch = newPassword !== confirmPassword;
    const canSave = currentPassword.length > 0 && !isNewLengthInvalid && !isSameAsCurrent && !isConfirmMismatch;

    const newPasswordHelper = () => {
        if (newPassword.length === 0) return `${MIN_PASSWORD_LENGTH} to ${MAX_PASSWORD_LENGTH} characters.`;
        if (isNewLengthInvalid) return `Must be between ${MIN_PASSWORD_LENGTH} and ${MAX_PASSWORD_LENGTH} characters.`;
        if (isSameAsCurrent) return 'Must be different from the current password.';
        return ' ';
    };

    const handleSave = async () => {
        setSaving(true);
        setError('');

        const result = await onSave(currentPassword, newPassword);
        if (!result.success) {
            setError(result.message || 'Failed to change password.');
            setCurrentPassword('');
            setSaving(false);
        }
    };

    return <FormDialog
        open={open}
        onClose={onClose}
        title="Change password"
        description="You will stay logged in on this device. Any other device will be logged out."
        error={error}
        onSubmit={handleSave}
        submitLabel="Save"
        submitDisabled={!canSave}
        busy={saving}
    >
        <TextField
            fullWidth autoFocus
            type="password"
            label="Current password"
            margin="dense"
            autoComplete="current-password"
            value={currentPassword}
            onChange={(e: any) => { setCurrentPassword(e.target.value); setError(''); }}
            helperText=" "
        />
        <TextField
            fullWidth
            type="password"
            label="New password"
            margin="dense"
            autoComplete="new-password"
            value={newPassword}
            slotProps={{ htmlInput: { maxLength: MAX_PASSWORD_LENGTH } }}
            onChange={(e: any) => { setNewPassword(e.target.value); setError(''); }}
            error={newPassword.length > 0 && (isNewLengthInvalid || isSameAsCurrent)}
            helperText={newPasswordHelper()}
        />
        <TextField
            fullWidth
            type="password"
            label="Confirm new password"
            margin="dense"
            autoComplete="new-password"
            value={confirmPassword}
            slotProps={{ htmlInput: { maxLength: MAX_PASSWORD_LENGTH } }}
            onChange={(e: any) => { setConfirmPassword(e.target.value); setError(''); }}
            error={confirmPassword.length > 0 && isConfirmMismatch}
            helperText={confirmPassword.length > 0 && isConfirmMismatch ? 'Passwords do not match.' : ' '}
        />
    </FormDialog>
}
