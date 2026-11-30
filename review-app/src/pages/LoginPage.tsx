import { Alert, Box, Button, Link, Paper, Stack, TextField, Typography } from "@mui/material";
import LoginIcon from '@mui/icons-material/Login';
import HowToRegIcon from '@mui/icons-material/HowToReg';
import { ComponentChildren } from "preact";
import { useEffect, useState } from "preact/hooks";
import { authService } from "../services/AuthService";
import { useLocation, useNavigate } from "react-router-dom";
import { AuthUser, useAuth } from "../context/AuthContext";
import { LogoMark } from "../components/Logo";

const RESEND_COOLDOWN_SECONDS = 60;

type AuthCardProps = { title: string; subtitle: string; onSubmit: (e: Event) => void; children: ComponentChildren };

/** The centred card both login steps share: the logo, a title, a line under it and the form. */
function AuthCard({ title, subtitle, onSubmit, children }: AuthCardProps) {
    return <Paper variant="outlined" sx={{ maxWidth: 440, mx: 'auto', mt: { md: 4 }, p: { xs: 3, sm: 4.5 }, borderRadius: '20px' }}>
        <Stack component="form" onSubmit={onSubmit} spacing={2.25}>
            <Box sx={{ textAlign: 'center' }}>
                <LogoMark size={44} />
                <Typography variant="h4" component="h1" sx={{ mt: 1.5 }}>{title}</Typography>
                <Typography color="text.secondary" sx={{ mt: 0.5 }}>{subtitle}</Typography>
            </Box>
            {children}
        </Stack>
    </Paper>
}

/**
 * Login and registration in one card (`/login`), switched by the link under it. Registering does not log in.
 * A login of an account with two-factor authentication is two steps: after the password the page swaps to a
 * code form, driven by the `challengeToken` the API returns instead of a session. Other pages send the user here
 * with `location.state.returnTo`, and a successful login goes back there (or to `/home`). Both requests disable
 * the submit button while they run, so a double click sends one.
 */
export function LoginPage() {
    const navigate = useNavigate();
    const location = useLocation();
    const { setUser } = useAuth();

    const [username, setUsername] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');

    const [register, setRegister] = useState(false);
    const [message, setMessage] = useState('');
    const [success, setSuccess] = useState(true);

    // Second step of a 2FA login: set when the password was right but an emailed code is needed too
    const [challengeToken, setChallengeToken] = useState('');
    const [code, setCode] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [resendCooldown, setResendCooldown] = useState(0);

    useEffect(() => {
        if (resendCooldown <= 0) return;
        const timer = setTimeout(() => setResendCooldown(prev => prev - 1), 1000);
        return () => clearTimeout(timer);
    }, [resendCooldown]);

    const finishLogin = (loggedInUser: AuthUser) => {
        setUser(loggedInUser);

        const returnTo = location.state?.returnTo;
        if (returnTo) {
            const fullReturnPath = returnTo.pathname + (returnTo.search || '');
            navigate(fullReturnPath, { state: returnTo.state });
        } else {
            navigate('/home');
        }
    };

    const handleAuth = async (e: Event) => {
        e.preventDefault();
        if (submitting) return;
        setSubmitting(true);

        if (register) {
            const result = await authService.register(username, email, password, confirmPassword);
            setSubmitting(false);

            setSuccess(result.success);
            setMessage(result.message || '');
        } else {
            const result = await authService.login(email, password);
            setSubmitting(false);

            setSuccess(result.success);
            setMessage(result.message || '');

            if (result.success && result.data.twoFactorRequired) {
                setChallengeToken(result.data.challengeToken);
                setPassword('');
                setCode('');
                setMessage(result.data.message);
                setResendCooldown(RESEND_COOLDOWN_SECONDS);
            } else if (result.success) {
                finishLogin(result.data.user);
            }
        }
    }

    const handleVerifyCode = async (e: Event) => {
        e.preventDefault();
        if (!/^\d{6}$/.test(code.trim())) {
            setSuccess(false);
            setMessage('Please enter the 6-digit code from the email.');
            return;
        }

        setSubmitting(true);
        const result = await authService.loginTwoFactor(challengeToken, code);
        setSubmitting(false);

        if (result.success) {
            finishLogin(result.data.user);
        } else {
            setSuccess(false);
            setMessage(result.message || '');
            setCode('');
        }
    };

    const handleResendCode = async () => {
        const result = await authService.resendTwoFactorCode(challengeToken);
        setSuccess(result.success);
        setMessage(result.message || '');
        if (result.success) setResendCooldown(RESEND_COOLDOWN_SECONDS);
    };

    const handleBackToLogin = () => {
        setChallengeToken('');
        setCode('');
        setMessage('');
        setSuccess(true);
    };

    if (challengeToken)
        return <AuthCard
            title="Two-factor authentication"
            subtitle="Enter the 6-digit code we sent to your email address. It expires in 10 minutes; check your spam folder if you can't find it."
            onSubmit={handleVerifyCode}
        >
            {message && <Alert severity={success ? "info" : "error"}>{message}</Alert>}

            <TextField required autoFocus fullWidth label="Code"
                value={code}
                onChange={(e) => setCode(e.currentTarget.value.replace(/\D/g, '').slice(0, 6))}
                slotProps={{ htmlInput: { inputMode: 'numeric', autoComplete: 'one-time-code', maxLength: 6, style: { letterSpacing: 8, textAlign: 'center', fontSize: '1.4rem' } } }}
            />

            <Button type="submit" variant="contained" size="large" fullWidth startIcon={<LoginIcon />} disabled={submitting || code.length !== 6}>
                Verify and log in
            </Button>

            <Stack direction="row" spacing={1} justifyContent="center" flexWrap="wrap" useFlexGap>
                <Button type="button" onClick={handleResendCode} disabled={resendCooldown > 0}>
                    {resendCooldown > 0 ? `Resend code (${resendCooldown}s)` : 'Resend code'}
                </Button>
                <Button type="button" color="inherit" onClick={handleBackToLogin}>
                    Back to login
                </Button>
            </Stack>
        </AuthCard>;

    return <AuthCard
        title={register ? "Create an account" : "Log in to your account"}
        subtitle={register ? "Join the community and start reviewing." : "Welcome back! Your reviews are waiting."}
        onSubmit={handleAuth}
    >
        {message && <Alert severity={success ? "success" : "error"}>{message}</Alert>}

        {register &&
            <TextField required fullWidth label="Username" autoComplete="username"
                value={username} onChange={(e) => setUsername(e.currentTarget.value)}
            />}

        <TextField required fullWidth type='email' label="Email" autoComplete="email"
            value={email} onChange={(e) => setEmail(e.currentTarget.value)}
        />

        <TextField required fullWidth type='password' label="Password" autoComplete={register ? 'new-password' : 'current-password'}
            value={password} onChange={(e) => setPassword(e.currentTarget.value)}
        />

        {register &&
            <TextField required fullWidth type='password' label="Confirm password" autoComplete="new-password"
                value={confirmPassword} onChange={(e) => setConfirmPassword(e.currentTarget.value)}
                error={confirmPassword !== '' && confirmPassword !== password}
                helperText={confirmPassword !== '' && confirmPassword !== password ? "Passwords do not match." : ''}
            />}

        <Button type="submit" variant="contained" size="large" fullWidth startIcon={register ? <HowToRegIcon /> : <LoginIcon />} disabled={submitting}>
            {register ? "Register" : "Log in"}
        </Button>

        <Typography textAlign="center" color="text.secondary">
            {register ? "Already have an account? " : "Don't have an account? "}
            <Link component="button" type="button" onClick={() => { setRegister(!register); setMessage(''); setConfirmPassword(''); }} sx={{ verticalAlign: 'baseline' }}>
                {register ? "Log in here" : "Register here"}
            </Link>
        </Typography>
    </AuthCard>
}
