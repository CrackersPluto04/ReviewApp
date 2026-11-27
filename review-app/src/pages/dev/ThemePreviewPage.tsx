import {
    Alert, Avatar, Box, Button, Card, Chip, Dialog, DialogActions, DialogContent, DialogTitle, FormControlLabel,
    IconButton, MenuItem, Slider, Stack, Switch, Tab, Tabs, TextField, ThemeProvider,
    ToggleButton, ToggleButtonGroup, Tooltip, Typography,
} from '@mui/material';
import FavoriteBorderIcon from '@mui/icons-material/FavoriteBorder';
import PlaylistAddIcon from '@mui/icons-material/PlaylistAdd';
import WorkspacePremiumIcon from '@mui/icons-material/WorkspacePremium';
import MilitaryTechIcon from '@mui/icons-material/MilitaryTech';
import { useMemo, useState } from 'preact/hooks';
import { createAppTheme } from '../../theme/theme';
import { DARK, LIGHT, LIGHT_BUTTER, ModePalette, TIER_COLORS } from '../../theme/palette';
import { MediaCard } from '../../components/MediaCard';
import { FeedReviewCard } from '../../components/FeedReviewCard';
import { HomePage } from '../HomePage';
import { SCORE_TIER_LABELS, scoreColor, scoreTier } from '../../utils/score';

/** The palettes compared side by side: the two light candidates and the dark theme. */
const VARIANTS: { key: string; label: string; mode: 'light' | 'dark'; tones: ModePalette }[] = [
    { key: 'cream', label: 'Light: cream', mode: 'light', tones: LIGHT },
    { key: 'butter', label: 'Light: butter', mode: 'light', tones: LIGHT_BUTTER },
    { key: 'dark', label: 'Dark: warm charcoal', mode: 'dark', tones: DARK },
];

/** A real poster and a review, so the sample cards look like the app (the poster card loads its real score). */
const SAMPLE_MEDIA = {
    id: '603Movie', externalApiID: '603', mediaType: 0, title: 'The Matrix', releaseDate: '1999-03-31',
    posterUrl: 'https://image.tmdb.org/t/p/w500/dXNAPwY7VrqMAo51EKhhCJfaGb5.jpg', overview: '',
};
const SAMPLE_REVIEW = {
    id: 0, username: 'neo', profilePictureUrl: null, title: 'The Matrix', posterUrl: SAMPLE_MEDIA.posterUrl,
    mediaType: 0, externalApiID: '603', score: 8.5,
    reviewText: 'Still the blueprint for every action film since. The lobby scene alone is worth the rewatch.',
    pros: null, cons: null, createdAt: '2026-11-20', updatedAt: '2026-11-20', replyCount: 4,
};

/** A labelled color sample. */
function Swatch({ color, name, value }: { color: string; name: string; value: string }) {
    return <Stack alignItems="center" spacing={0.5} sx={{ width: 64 }}>
        <Box sx={{ width: 48, height: 48, borderRadius: 2, bgcolor: color, border: 1, borderColor: 'divider' }} />
        <Typography variant="caption" fontWeight={600} lineHeight={1.1}>{name}</Typography>
        <Typography variant="caption" color="text.secondary" lineHeight={1.1}>{value}</Typography>
    </Stack>
}

/** A titled block of the preview. */
function Block({ title, children }: { title: string; children: preact.ComponentChildren }) {
    return <Stack spacing={1.5}>
        <Typography variant="overline" color="text.secondary">{title}</Typography>
        {children}
    </Stack>
}

/** Every token and the main components of one palette, rendered in that palette's theme. */
function PreviewColumn({ label, tones }: { label: string; tones: ModePalette }) {
    const [tab, setTab] = useState(1);
    const [seen, setSeen] = useState<string[]>(['unseen']);
    const [dialogOpen, setDialogOpen] = useState(false);
    const { surface } = tones;

    return <Stack spacing={4} sx={{ p: 3, bgcolor: 'background.default', borderRadius: 5, border: 1, borderColor: 'divider', minWidth: 0 }}>
        <Typography variant="h4" component="h2">{label}</Typography>

        <Block title="Surfaces">
            <Stack direction="row" flexWrap="wrap" gap={1}>
                {(['page', 'paper', 'raised', 'sunken', 'sand', 'border'] as const).map(k => <Swatch key={k} color={surface[k]} name={k} value={surface[k]} />)}
            </Stack>
        </Block>

        <Block title="Accents">
            <Stack direction="row" flexWrap="wrap" gap={1}>
                {(['primary', 'secondary', 'success', 'warning', 'error', 'info', 'premium'] as const).map(k =>
                    <Swatch key={k} color={tones[k].main} name={k} value={tones[k].main} />)}
            </Stack>
        </Block>

        <Block title="Typography">
            <Typography variant="h3" component="p">Welcome to THE Review App!</Typography>
            <Typography variant="h5" component="p">Popular movies</Typography>
            <Typography variant="body1">Tons of reviews, different opinions. Time to make your own.</Typography>
            <Typography variant="body2" color="text.secondary">Secondary text, e.g. a date or a review count.</Typography>
        </Block>

        <Block title="Buttons">
            <Stack direction="row" flexWrap="wrap" gap={1.5}>
                <Button variant="contained">Save review</Button>
                <Button variant="contained" color="secondary">Follow</Button>
                <Button variant="outlined">Cancel</Button>
                <Button>See all</Button>
                <Button variant="contained" disabled>Disabled</Button>
                <Button variant="contained" color="premium" startIcon={<WorkspacePremiumIcon />}>Get Premium</Button>
                <Button variant="outlined" color="error">Delete</Button>
            </Stack>
            <Stack direction="row" gap={1}>
                <Tooltip title="Add to Collection"><IconButton color="primary"><PlaylistAddIcon /></IconButton></Tooltip>
                <Tooltip title="Add to Favorites"><IconButton color="error"><FavoriteBorderIcon /></IconButton></Tooltip>
            </Stack>
        </Block>

        <Block title="Chips and badges">
            <Stack direction="row" flexWrap="wrap" gap={1} alignItems="center">
                {[9, 5.5, 2].map(score => <Chip key={score} label={`${score} ${SCORE_TIER_LABELS[scoreTier(score)]}`} color={scoreColor(score)} />)}
                <Chip label="Public" variant="outlined" />
                <Chip label="Direct match" color="primary" variant="outlined" />
                <Chip icon={<WorkspacePremiumIcon />} label="Premium" color="premium" variant="outlined"
                    sx={{ color: tones === DARK ? tones.premium.light : tones.premium.dark, borderColor: 'premium.main' }} />
                {(['Bronze', 'Silver', 'Gold'] as const).map(t => <MilitaryTechIcon key={t} sx={{ fontSize: 30, color: TIER_COLORS[t] }} />)}
            </Stack>
        </Block>

        <Block title="Inputs">
            <TextField label="Username" defaultValue="neo" helperText="3-20 letters, digits, _ or -" />
            <TextField select label="Sort by" defaultValue="newest">
                <MenuItem value="newest">Newest first</MenuItem>
                <MenuItem value="score">Highest score</MenuItem>
            </TextField>
            <TextField label="Password" type="password" error helperText="The password is incorrect." defaultValue="secret" />
            <Box sx={{ px: 1 }}><Slider defaultValue={7.5} min={1} max={10} step={0.5} valueLabelDisplay="auto" /></Box>
            <FormControlLabel control={<Switch defaultChecked />} label="Two-factor authentication" />
        </Block>

        <Block title="Navigation">
            <Tabs value={tab} onChange={(_, v) => setTab(v)}>
                <Tab label="Overview" />
                <Tab label="Reviews" />
                <Tab label="Collections" />
            </Tabs>
            <ToggleButtonGroup size="small" value={seen} onChange={(_, v) => setSeen(v)}>
                <ToggleButton value="unseen">Unseen</ToggleButton>
                <ToggleButton value="seen">Seen</ToggleButton>
            </ToggleButtonGroup>
        </Block>

        <Block title="Feedback">
            <Alert severity="success">Review saved.</Alert>
            <Alert severity="info">Your email address is not verified yet.</Alert>
            <Alert severity="warning">Your payment failed. Premium stays active for 5 days.</Alert>
            <Alert severity="error">The movie service is unavailable right now.</Alert>
        </Block>

        <Block title="Cards">
            <Stack direction="row" gap={2} alignItems="flex-start">
                <Box sx={{ width: 170, flexShrink: 0 }}><MediaCard media={SAMPLE_MEDIA} variant="poster" /></Box>
                <Card sx={{ p: 2, flexGrow: 1 }}>
                    <Stack direction="row" spacing={1.5} alignItems="center">
                        <Avatar>N</Avatar>
                        <Box>
                            <Typography fontWeight={700}>neo</Typography>
                            <Typography variant="body2" color="text.secondary">42 reviews · 12 followers</Typography>
                        </Box>
                    </Stack>
                    <Box sx={{ mt: 2, p: 1.5, borderRadius: 2, bgcolor: 'surface.sunken' }}>
                        <Typography variant="body2">A sunken area inside a card.</Typography>
                    </Box>
                </Card>
            </Stack>
            <FeedReviewCard review={SAMPLE_REVIEW} />
            <Button variant="outlined" onClick={() => setDialogOpen(true)}>Open a dialog</Button>
            <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)}>
                <DialogTitle>Delete this collection?</DialogTitle>
                <DialogContent>
                    <Typography color="text.secondary">The titles in it stay in your other collections.</Typography>
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setDialogOpen(false)}>Cancel</Button>
                    <Button variant="contained" color="error" onClick={() => setDialogOpen(false)}>Delete</Button>
                </DialogActions>
            </Dialog>
        </Block>
    </Stack>
}

/**
 * The theme preview (`/dev/theme`, development builds only): every color, the type scale and the main
 * components in each palette side by side, plus the real home page in the chosen palette. Used to agree on the
 * look before it is applied to the app; each column has its own `ThemeProvider`, so it doesn't depend on the
 * app's current theme.
 */
export function ThemePreviewPage() {
    const themes = useMemo(() => Object.fromEntries(VARIANTS.map(v => [v.key, createAppTheme(v.mode, v.tones)])), []);
    const [homeVariant, setHomeVariant] = useState('cream');

    return <Stack spacing={4}>
        <Box>
            <Typography variant="h4" component="h1" fontWeight="bold">Theme preview</Typography>
            <Typography color="text.secondary">
                The new palette, type and component styles in each candidate. Nothing here is applied to the app yet.
            </Typography>
        </Box>

        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', lg: 'repeat(3, minmax(0, 1fr))' }, gap: 3 }}>
            {VARIANTS.map(v => (
                <ThemeProvider key={v.key} theme={themes[v.key]}>
                    <Box sx={{ color: 'text.primary', typography: 'body1', minWidth: 0 }}>
                        <PreviewColumn label={v.label} tones={v.tones} />
                    </Box>
                </ThemeProvider>
            ))}
        </Box>

        <Stack spacing={2}>
            <Stack direction="row" alignItems="center" justifyContent="space-between">
                <Typography variant="h4" component="h2" fontWeight="bold">Home page</Typography>
                <ToggleButtonGroup exclusive size="small" value={homeVariant} onChange={(_, v) => v && setHomeVariant(v)}>
                    {VARIANTS.map(v => <ToggleButton key={v.key} value={v.key}>{v.label}</ToggleButton>)}
                </ToggleButtonGroup>
            </Stack>
            <ThemeProvider theme={themes[homeVariant]}>
                <Box sx={{ p: { xs: 2, md: 4 }, borderRadius: 5, bgcolor: 'background.default', color: 'text.primary', typography: 'body1' }}>
                    <HomePage />
                </Box>
            </ThemeProvider>
        </Stack>
    </Stack>
}
