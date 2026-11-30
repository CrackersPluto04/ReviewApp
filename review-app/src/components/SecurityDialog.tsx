import { useEffect, useState } from "preact/hooks";
import {
    Alert, Box, Button, Chip, Dialog, DialogActions, DialogContent, Skeleton, Stack, TextField, Typography
} from "@mui/material";
import { DialogTitleBar } from "./DialogTitleBar";
import { useFullScreenDialog } from "../theme/layout";
import { ComponentChildren } from "preact";
import MailOutlineIcon from "@mui/icons-material/MailOutline";
import VerifiedUserIcon from "@mui/icons-material/VerifiedUser";
import { SecurityStatusDto } from "../types/types";
import { securityService } from "../services/SecurityService";
import { useAuth } from "../context/AuthContext";

type SecurityDialogProps = {
    open: boolean;
    onClose: () => void;
};

// Enabling / disabling 2FA: password first (sends a code), then the code
type TwoFactorStep = 'idle' | 'password' | 'code';

type SectionProps = { icon: ComponentChildren; title: string; chip: ComponentChildren; children: ComponentChildren };

/** One topic of the dialog (email, two-factor authentication) on its own recessed panel. */
function Section({ icon, title, chip, children }: SectionProps) {
    return <Box component="section" aria-label={title} sx={{ p: 2.5, borderRadius: 3, bgcolor: 'surface.sunken', border: 1, borderColor: 'surface.border' }}>
        <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 1 }}>
            {icon}
            <Typography variant="subtitle1" fontWeight={700}>{title}</Typography>
            {chip}
        </Stack>
        {children}
    </Box>
}

/** The submit handler of a step's form, so Enter runs the step's main action like its button. */
const submitStep = (action: () => void, enabled: boolean) => (e: Event) => {
    e.preventDefault();
    if (enabled) action();
};

/**
 * Account settings > Security: the email's verification state (with a resend), a pending email change (with
 * cancel) and two-factor authentication. Enabling or disabling 2FA is two steps, the password (which emails a
 * code) and then the code, and enabling needs a verified email. The status is the only source of the email and
 * 2FA state, so it is loaded every time the dialog opens, and the user is refreshed after a 2FA change.
 * Everything typed, the password included, is cleared whenever the dialog opens or closes. The step fields have
 * fixed ids: they mount after the dialog, and Preact's `useId` would give them the dialog title's id.
 * On small screens it fills the screen and is closed from its title.
 */
export function SecurityDialog({ open, onClose }: SecurityDialogProps) {
    const { refreshUser } = useAuth();
    const fullScreen = useFullScreenDialog();

    const [status, setStatus] = useState<SecurityStatusDto>();
    const [loading, setLoading] = useState(false);
    const [feedback, setFeedback] = useState<{ success: boolean, message: string }>();
    const [busy, setBusy] = useState(false);

    const [step, setStep] = useState<TwoFactorStep>('idle');
    const [password, setPassword] = useState('');
    const [code, setCode] = useState('');

    const loadStatus = async () => {
        setLoading(true);
        const result = await securityService.getStatus();
        if (result.success)
            setStatus(result.data);
        else
            setFeedback({ success: false, message: result.message ?? 'Something went wrong.' });
        setLoading(false);
    };

    useEffect(() => {
        setFeedback(undefined);
        setStep('idle');
        setPassword('');
        setCode('');
        setBusy(false);
        if (open) loadStatus();
    }, [open]);

    const enabling = !status?.isTwoFactorEnabled;

    // Runs one request, shows its message as feedback and, on success, the follow-up; resolves to whether it succeeded
    const run = async (action: () => Promise<{ success: boolean, message?: string }>, onSuccess?: () => void | Promise<void>) => {
        setBusy(true);
        setFeedback(undefined);
        const result = await action();
        setFeedback({ success: result.success, message: result.message ?? (result.success ? 'Done.' : 'Something went wrong.') });
        if (result.success) await onSuccess?.();
        setBusy(false);
        return result.success;
    };

    const handleResendVerification = () => run(() => securityService.resendVerification());

    const handleCancelEmailChange = () => run(
        async () => {
            const result = await securityService.cancelEmailChange();
            return { ...result, message: result.success ? 'The pending email change was cancelled.' : result.message };
        },
        loadStatus
    );

    const handleRequestCode = () => run(
        () => securityService.requestTwoFactorChange(enabling, password),
        () => { setStep('code'); setCode(''); }
    );

    const handleConfirmCode = () => run(
        () => securityService.confirmTwoFactorChange(enabling, code),
        async () => {
            setStep('idle');
            setPassword('');
            setCode('');
            await loadStatus();
            await refreshUser();
        }
    );

    const handleCancelStep = () => {
        setStep('idle');
        setPassword('');
        setCode('');
        setFeedback(undefined);
    };

    return <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm" fullScreen={fullScreen}>
        <DialogTitleBar showClose={fullScreen} onClose={onClose}>Security</DialogTitleBar>

        <DialogContent>
            {feedback && (
                <Alert severity={feedback.success ? 'success' : 'error'} sx={{ mb: 2 }} onClose={() => setFeedback(undefined)}>
                    {feedback.message}
                </Alert>
            )}

            {loading && !status && (
                <Stack role="status" aria-busy="true" aria-label="Loading security settings" spacing={2}>
                    <Skeleton variant="rounded" height={110} sx={{ borderRadius: 3 }} />
                    <Skeleton variant="rounded" height={140} sx={{ borderRadius: 3 }} />
                </Stack>
            )}

            {status && <Stack spacing={2}>
                <Section
                    icon={<MailOutlineIcon fontSize="small" color="action" />}
                    title="Email address"
                    chip={<Chip size="small" color={status.isEmailConfirmed ? 'success' : 'warning'} label={status.isEmailConfirmed ? 'Verified' : 'Not verified'} />}
                >
                    <Typography variant="body2" sx={{ wordBreak: 'break-all' }}>{status.email}</Typography>

                    {!status.isEmailConfirmed && (
                        <Box sx={{ mt: 1 }}>
                            <Typography variant="body2" color="text.secondary">
                                Verify your address to enable two-factor authentication and to change your email.
                            </Typography>
                            <Button size="small" sx={{ mt: 0.5, ml: -1 }} onClick={handleResendVerification} disabled={busy}>
                                Send verification email
                            </Button>
                        </Box>
                    )}

                    {status.pendingEmail && (
                        <Alert severity="info" sx={{ mt: 1.5 }}
                            action={<Button color="inherit" size="small" onClick={handleCancelEmailChange} disabled={busy}>Cancel change</Button>}
                        >
                            Change to <strong>{status.pendingEmail}</strong> is waiting for confirmation. Open the link we sent to that address.
                        </Alert>
                    )}
                </Section>

                <Section
                    icon={<VerifiedUserIcon fontSize="small" color={status.isTwoFactorEnabled ? 'success' : 'disabled'} />}
                    title="Two-factor authentication"
                    chip={<Chip size="small" color={status.isTwoFactorEnabled ? 'success' : 'default'} label={status.isTwoFactorEnabled ? 'On' : 'Off'} />}
                >
                    <Typography variant="body2" color="text.secondary">
                        When it's on, logging in also requires a 6-digit code that we send to your email address.
                    </Typography>

                    {step === 'idle' && (
                        <Button variant={enabling ? 'contained' : 'outlined'} color={enabling ? 'primary' : 'error'} sx={{ mt: 1.5 }}
                            disabled={enabling && !status.isEmailConfirmed}
                            onClick={() => { setFeedback(undefined); setStep('password'); }}
                        >
                            {enabling ? 'Enable two-factor authentication' : 'Disable two-factor authentication'}
                        </Button>
                    )}

                    {step === 'idle' && enabling && !status.isEmailConfirmed && (
                        <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 0.5 }}>
                            Verify your email address first.
                        </Typography>
                    )}

                    {step !== 'idle' && enabling && (
                        <Alert severity="warning" sx={{ mt: 1.5 }}>
                            If you lose access to your email address, you won't be able to log in. Recovery codes aren't available yet.
                        </Alert>
                    )}

                    {step === 'password' && (
                        <Stack component="form" spacing={1} sx={{ mt: 1.5 }} onSubmit={submitStep(handleRequestCode, !!password && !busy)}>
                            <Typography variant="body2">Enter your current password, we'll email you a code.</Typography>
                            <TextField
                                id="security-current-password"
                                fullWidth autoFocus
                                type="password"
                                label="Current password"
                                autoComplete="current-password"
                                value={password}
                                onChange={(e: any) => setPassword(e.target.value)}
                            />
                            <Stack direction="row" spacing={1} justifyContent="flex-end">
                                <Button color="inherit" onClick={handleCancelStep}>Cancel</Button>
                                <Button type="submit" variant="contained" disabled={!password || busy}>Send code</Button>
                            </Stack>
                        </Stack>
                    )}

                    {step === 'code' && (
                        <Stack component="form" spacing={1} sx={{ mt: 1.5 }} onSubmit={submitStep(handleConfirmCode, code.length === 6 && !busy)}>
                            <Typography variant="body2">Enter the 6-digit code from the email. It expires in 10 minutes.</Typography>
                            <TextField
                                id="security-two-factor-code"
                                fullWidth autoFocus
                                label="Code"
                                value={code}
                                onChange={(e: any) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                                slotProps={{ htmlInput: { inputMode: 'numeric', autoComplete: 'one-time-code', maxLength: 6, style: { letterSpacing: 6 } } }}
                            />
                            <Stack direction="row" spacing={1} justifyContent="flex-end">
                                <Button color="inherit" onClick={handleCancelStep}>Cancel</Button>
                                <Button onClick={handleRequestCode} disabled={busy}>Resend code</Button>
                                <Button type="submit" variant="contained" color={enabling ? 'primary' : 'error'} disabled={code.length !== 6 || busy}>
                                    {enabling ? 'Enable' : 'Disable'}
                                </Button>
                            </Stack>
                        </Stack>
                    )}
                </Section>
            </Stack>}
        </DialogContent>

        {!fullScreen && (
            <DialogActions sx={{ px: 3, pb: 2.5 }}>
                <Button onClick={onClose}>Close</Button>
            </DialogActions>
        )}
    </Dialog>
}
