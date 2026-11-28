import { useEffect, useState } from "preact/hooks";
import { FormDialog } from "./FormDialog";

type LogoutAllDialogProps = {
    open: boolean;
    onClose: () => void;
    /** Revokes every session. On success the caller leaves the page; a failure's message is shown here. */
    onConfirm: () => Promise<{ success: boolean, message?: string }>;
};

/** Confirmation before ending the session on every device at once, this one included. */
export function LogoutAllDialog({ open, onClose, onConfirm }: LogoutAllDialogProps) {
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        setIsSubmitting(false);
        setError('');
    }, [open]);

    const handleConfirm = async () => {
        setIsSubmitting(true);
        setError('');

        const result = await onConfirm();
        if (!result.success) {
            setError(result.message || 'Something went wrong. Please try again.');
            setIsSubmitting(false);
        }
    };

    return <FormDialog
        open={open}
        onClose={onClose}
        title="Log out of all devices"
        description="Every device where you are logged in, including this one, will be logged out. Use this if you think someone else has access to your account."
        error={error}
        onSubmit={handleConfirm}
        submitLabel="Log out everywhere"
        busy={isSubmitting}
        busyLabel="Logging out..."
        danger
    />
}
