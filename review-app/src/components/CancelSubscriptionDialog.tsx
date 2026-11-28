import { useEffect, useState } from "preact/hooks";
import { FormDialog } from "./FormDialog";

type CancelSubscriptionDialogProps = {
    open: boolean;
    /** The already formatted date Premium runs until; empty when unknown (the text then says "the end of the period you paid for"). */
    accessEndsOn: string;
    onClose: () => void;
    /** Cancels the subscription. The caller closes the dialog on success; a failure's message is shown here. */
    onConfirm: () => Promise<{ success: boolean, message?: string }>;
};

/**
 * Confirmation before cancelling Premium. Cancelling only stops the renewal: access continues to the end of the
 * paid period and can be resumed until then, which the text says so users don't fear losing anything early.
 */
export function CancelSubscriptionDialog({ open, accessEndsOn, onClose, onConfirm }: CancelSubscriptionDialogProps) {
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
        title="Cancel Premium?"
        description={`Your subscription won't renew. You keep every Premium feature ${accessEndsOn ? `until ${accessEndsOn}` : 'until the end of the period you paid for'}, and you can resume it until then. Nothing you created is deleted.`}
        error={error}
        onSubmit={handleConfirm}
        submitLabel="Cancel subscription"
        cancelLabel="Keep Premium"
        busy={isSubmitting}
        busyLabel="Cancelling..."
        danger
    />
}
