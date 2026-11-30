import { useState } from "preact/hooks";
import { Alert, Button, IconButton, Stack } from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";
import { useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { securityService } from "../services/SecurityService";

const DISMISSED_KEY = 'emailVerificationBannerDismissed';

// sessionStorage can throw (private windows, blocked site data): the banner then just comes back
function readDismissed(): boolean {
    try {
        return sessionStorage.getItem(DISMISSED_KEY) === 'true';
    } catch {
        return false;
    }
}

/**
 * Non-blocking reminder for logged-in users with an unverified email (it blocks nothing except 2FA and email
 * changes). Offers a resend, and stays hidden for the rest of the browser session once closed. Not shown on the
 * verification page itself. Mounted by `PageContainer`; call `refreshUser` after anything that verifies the email.
 * MUI's `Alert` drops its own close button when it has an action, so the close button is part of the action.
 */
export function EmailVerificationBanner() {
    const { user } = useAuth();
    const location = useLocation();
    const [dismissed, setDismissed] = useState(readDismissed);
    const [sending, setSending] = useState(false);
    const [result, setResult] = useState<{ success: boolean, message: string }>();

    if (!user || user.isEmailConfirmed || dismissed || location.pathname === '/verify-email')
        return null;

    const handleDismiss = () => {
        setDismissed(true);
        try {
            sessionStorage.setItem(DISMISSED_KEY, 'true');
        } catch {
            // Storage can be unavailable (private mode), the banner just comes back on reload
        }
    };

    const handleResend = async () => {
        setSending(true);
        const response = await securityService.resendVerification();
        setResult({ success: response.success, message: response.message ?? '' });
        setSending(false);
    };

    const closeButton = <IconButton aria-label="Close" color="inherit" size="small" onClick={handleDismiss}>
        <CloseIcon fontSize="small" />
    </IconButton>;

    if (result)
        return <Alert severity={result.success ? 'success' : 'error'} action={closeButton} sx={{ mb: 3, alignItems: 'center' }}>
            {result.message}{result.success && " Don't forget to check your spam folder."}
        </Alert>;

    return <Alert
        severity="info"
        // Phones: the buttons wrap below the text instead of squeezing it
        sx={{ mb: 3, alignItems: 'center', flexWrap: { xs: 'wrap', sm: 'nowrap' }, '& .MuiAlert-action': { pl: { xs: 0, sm: 2 } } }}
        action={
            <Stack direction="row" spacing={0.5} alignItems="center">
                <Button color="inherit" size="small" onClick={handleResend} disabled={sending} sx={{ whiteSpace: 'nowrap' }}>
                    Resend email
                </Button>
                {closeButton}
            </Stack>
        }
    >
        Please verify your email address. We sent you a link when you registered (check your spam folder too).
    </Alert>
}
