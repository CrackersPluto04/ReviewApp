import { useEffect, useState } from "preact/hooks";
import { Alert, Box, Button, Chip, Link, List, ListItem, ListItemIcon, ListItemText, Paper, Skeleton, Stack, Typography } from "@mui/material";
import { alpha } from "@mui/material/styles";
import WorkspacePremiumIcon from "@mui/icons-material/WorkspacePremium";
import CheckCircleOutlineIcon from "@mui/icons-material/CheckCircleOutline";
import ScheduleIcon from "@mui/icons-material/Schedule";
import CameraAltIcon from "@mui/icons-material/CameraAlt";
import CloudOffIcon from "@mui/icons-material/CloudOff";
import { ComponentChildren } from "preact";
import { Link as RouterLink, useLocation, useNavigate } from "react-router-dom";
import { PlanDto } from "../types/types";
import { subscriptionService } from "../services/SubscriptionService";
import { useAuth } from "../context/AuthContext";
import { formatPrice } from "../utils/subscription";
import { UI_LOCALE } from "../utils/format";
import { SubscriptionPanel } from "../components/SubscriptionPanel";
import { LoadError } from "../components/StatusStates";
import { STICKY_TOP } from "../theme/layout";

const FREE_FEATURES = [
    'Reviews, replies and scores',
    'Collections and favourites',
    'Followers and achievements',
    'Everything the app offers today stays free'
];

const PLAN_CARD = { p: { xs: 2.5, md: 3.5 }, borderRadius: '20px', height: '100%', display: 'flex', flexDirection: 'column' } as const;

type FeatureCardProps = { icon: ComponentChildren; title: string; children: ComponentChildren };

/** A Premium feature explained on its own card, below the plans. */
function FeatureCard({ icon, title, children }: FeatureCardProps) {
    return <Paper variant="outlined" component="section" sx={{ p: 3, borderRadius: '20px' }}>
        <Box sx={theme => ({ width: 44, height: 44, borderRadius: 2, display: 'grid', placeItems: 'center', mb: 1.5, color: 'primary.main', bgcolor: alpha(theme.palette.primary.main, 0.12) })}>
            {icon}
        </Box>
        <Typography variant="h5" component="h2">{title}</Typography>
        {children}
    </Paper>
}

/**
 * The plans page (`/premium`): Free and Premium side by side, subscribing, and the current subscription for
 * subscribers. Visible without logging in; the Subscribe button then leads to the login and back. Payment
 * happens on the provider's hosted page, which returns to `SubscriptionReturnPage`. Logged-in users also get the
 * Premium features explained on cards; the Offline mode card is text only, because that feature lives in the
 * Android app.
 */
export function PremiumPage() {
    const navigate = useNavigate();
    const location = useLocation();
    const { user, isLoggedIn } = useAuth();

    const [plan, setPlan] = useState<PlanDto>();
    const [loadError, setLoadError] = useState('');
    const [attempt, setAttempt] = useState(0);
    const [checkoutError, setCheckoutError] = useState('');
    const [redirecting, setRedirecting] = useState(false);

    useEffect(() => {
        const load = async () => {
            setLoadError('');
            const result = await subscriptionService.getPlan();
            if (result.success) setPlan(result.data);
            else setLoadError(result.message ?? 'Something went wrong.');
        };
        load();
    }, [attempt]);

    const handleSubscribe = async () => {
        if (!isLoggedIn) {
            navigate('/login', { state: { returnTo: location } });
            return;
        }

        setRedirecting(true);
        setCheckoutError('');
        const result = await subscriptionService.startCheckout();
        if (result.success && result.data?.url) {
            // Payment happens on the provider's page, which sends the user back to /subscription/return
            globalThis.location.href = result.data.url;
            return;
        }
        setCheckoutError(result.message ?? 'Something went wrong.');
        setRedirecting(false);
    };

    const isPremium = user?.isPremium ?? false;

    return <Stack spacing={5} sx={{ maxWidth: 1040, mx: 'auto' }}>
        <Box component="section" sx={{ textAlign: 'center', py: { xs: 4, md: 6 }, px: 2, borderRadius: 5, bgcolor: 'surface.sunken', border: 1, borderColor: 'surface.border' }}>
            <WorkspacePremiumIcon sx={{ fontSize: 56, color: 'premium.main' }} />
            <Typography variant="h2" component="h1" sx={{ fontSize: { xs: '2.25rem', md: '3rem' } }}>THE Review App Premium</Typography>
            <Typography variant="h6" component="p" color="text.secondary" sx={{ mt: 1, fontWeight: 400 }}>
                Support the app and unlock exclusive features. Cancel any time.
            </Typography>
        </Box>

        {loadError && <LoadError message={loadError} onRetry={() => setAttempt(n => n + 1)} />}

        {!plan && !loadError && (
            <Box role="status" aria-busy="true" aria-label="Loading plans" sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'repeat(2, minmax(0, 1fr))' }, gap: 3 }}>
                <Skeleton variant="rounded" height={380} sx={{ borderRadius: '20px' }} />
                <Skeleton variant="rounded" height={380} sx={{ borderRadius: '20px' }} />
            </Box>
        )}

        {plan && <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'repeat(2, minmax(0, 1fr))' }, gap: 3, alignItems: 'stretch' }}>
            <Paper variant="outlined" component="section" aria-label="Free plan" sx={PLAN_CARD}>
                <Typography variant="overline" color="text.secondary">Free</Typography>
                <Typography variant="h3" component="p">
                    {new Intl.NumberFormat(UI_LOCALE, { style: 'currency', currency: plan.currency, maximumFractionDigits: 0 }).format(0)}
                </Typography>
                <Typography color="text.secondary">Forever</Typography>
                <List dense sx={{ my: 1.5 }}>
                    {FREE_FEATURES.map(feature => (
                        <ListItem key={feature} disableGutters>
                            <ListItemIcon sx={{ minWidth: 36 }}><CheckCircleOutlineIcon color="success" /></ListItemIcon>
                            <ListItemText primary={feature} />
                        </ListItem>
                    ))}
                </List>
                {isLoggedIn && !isPremium && <Chip label="Your current plan" sx={{ mt: 'auto', alignSelf: 'flex-start' }} />}
            </Paper>

            <Paper
                variant="outlined"
                component="section"
                aria-label="Premium plan"
                sx={theme => ({ ...PLAN_CARD, border: 2, borderColor: 'premium.main', boxShadow: `0 12px 40px ${alpha(theme.palette.premium.main, 0.18)}` })}
            >
                <Stack direction="row" spacing={1} alignItems="center">
                    <Typography variant="overline" sx={{ color: theme => theme.palette.mode === 'dark' ? 'premium.light' : 'premium.dark' }}>Premium</Typography>
                    <WorkspacePremiumIcon fontSize="small" sx={{ color: 'premium.main' }} />
                </Stack>
                <Typography variant="h3" component="p">{formatPrice(plan)}</Typography>
                <Typography color="text.secondary">Renews every {plan.interval}</Typography>
                <List dense sx={{ my: 1.5 }}>
                    {plan.features.map(feature => (
                        <ListItem key={feature.key} disableGutters alignItems="flex-start">
                            <ListItemIcon sx={{ minWidth: 36, mt: 0.5 }}>
                                {feature.comingSoon
                                    ? <ScheduleIcon color="disabled" />
                                    : <CheckCircleOutlineIcon sx={{ color: 'premium.main' }} />}
                            </ListItemIcon>
                            <ListItemText
                                primary={<>
                                    {feature.title}
                                    {feature.comingSoon && <Chip size="small" label="Coming soon" sx={{ ml: 1 }} />}
                                </>}
                                secondary={feature.description}
                            />
                        </ListItem>
                    ))}
                </List>

                <Box sx={{ mt: 'auto' }}>
                    {checkoutError && <Alert severity="error" sx={{ mb: 1.5 }}>{checkoutError}</Alert>}

                    {isPremium
                        ? <Chip label="Your current plan" color="premium" />
                        : <Button variant="contained" size="large" fullWidth onClick={handleSubscribe} disabled={redirecting}>
                            {isLoggedIn ? `Subscribe for ${formatPrice(plan)}` : 'Log in to subscribe'}
                        </Button>}

                    <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 1.5 }}>
                        Premium renews automatically every {plan.interval} until you cancel. You can cancel any time and keep
                        Premium until the end of the period you paid for. Payments are handled securely by our payment provider.
                        By subscribing you agree to the <Link href="#terms">Terms of Service</Link>.
                    </Typography>
                </Box>
            </Paper>
        </Box>}

        {isLoggedIn && isPremium && (
            <Paper variant="outlined" component="section" sx={{ p: 3, borderRadius: '20px' }}>
                <Typography variant="h5" component="h2" sx={{ mb: 2 }}>Your subscription</Typography>
                <SubscriptionPanel />
            </Paper>
        )}

        {isLoggedIn && <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'repeat(2, minmax(0, 1fr))' }, gap: 3 }}>
            <FeatureCard icon={<CameraAltIcon />} title="Camera recognition">
                <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5, mb: 2 }}>
                    Take a photo of a figure, poster, album cover or other collectible and get the movies, series and music it relates to.
                </Typography>
                <Button variant="outlined" startIcon={<CameraAltIcon />} component={RouterLink} to="/recognize">
                    {isPremium ? 'Try camera recognition' : 'See how it works'}
                </Button>
            </FeatureCard>

            <FeatureCard icon={<CloudOffIcon />} title="Offline mode">
                <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                    Keep using the Android app on a flight or in the subway: your reviews and collections stay on your
                    phone, you can edit them without a connection, and your changes sync when you are back online.
                    {isPremium
                        ? ' Turn it on in the app under Account settings, Offline mode.'
                        : ' Included in Premium, in the Android app.'}
                </Typography>
            </FeatureCard>
        </Box>}

        <Box id="terms" sx={{ scrollMarginTop: STICKY_TOP }}>
            <Typography variant="subtitle2">Terms of Service</Typography>
            <Typography variant="caption" color="text.secondary">
                The full terms are not published yet. Premium is currently in test mode: no real payments are taken.
            </Typography>
        </Box>
    </Stack>
}
