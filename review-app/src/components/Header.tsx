import { AppBar, Toolbar, Button, IconButton, Box, Container, Avatar, Badge, Divider, Menu, MenuItem, CircularProgress, ListItemIcon, ListItemText, Tooltip } from '@mui/material';
import LightModeOutlinedIcon from '@mui/icons-material/LightModeOutlined';
import DarkModeOutlinedIcon from '@mui/icons-material/DarkModeOutlined';
import SettingsBrightnessOutlinedIcon from '@mui/icons-material/SettingsBrightnessOutlined';
import CheckIcon from '@mui/icons-material/Check';
import WorkspacePremiumIcon from '@mui/icons-material/WorkspacePremium';
import CameraAltOutlinedIcon from '@mui/icons-material/CameraAltOutlined';
import { Link as RouterLink, useLocation, useNavigate } from 'react-router-dom';
import { useState } from 'preact/hooks';
import { useAuth } from '../context/AuthContext';
import { UserSearchBar } from './UserSearchBar';
import { NotificationBell } from './NotificationBell';
import { Logo } from './Logo';
import { ThemePreference, useThemeControls } from '../theme/ThemeModeContext';

/** The main destinations; `active` decides which one is highlighted for the current URL. */
const NAV_LINKS: { label: string; to: string; active: (pathname: string, search: URLSearchParams) => boolean }[] = [
    { label: 'Home', to: '/home', active: p => p === '/home' },
    { label: 'Movies', to: '/discover?type=movie', active: (p, s) => p === '/discover' && (s.get('type') ?? 'movie') === 'movie' },
    { label: 'Series', to: '/discover?type=series', active: (p, s) => p === '/discover' && s.get('type') === 'series' },
    { label: 'Music', to: '/discover/music', active: p => p === '/discover/music' },
];

const THEME_OPTIONS: { value: ThemePreference; label: string; icon: preact.ComponentChildren }[] = [
    { value: 'system', label: 'System', icon: <SettingsBrightnessOutlinedIcon fontSize="small" /> },
    { value: 'light', label: 'Light', icon: <LightModeOutlinedIcon fontSize="small" /> },
    { value: 'dark', label: 'Dark', icon: <DarkModeOutlinedIcon fontSize="small" /> },
];

/** A navigation link styled as a pill, filled while its page is open. */
function NavLink({ to, active, children, startIcon }: { to: string; active: boolean; children: preact.ComponentChildren; startIcon?: preact.ComponentChildren }) {
    return <Button
        component={RouterLink}
        to={to}
        color="inherit"
        startIcon={startIcon}
        aria-current={active ? 'page' : undefined}
        sx={{
            px: 1.75,
            color: active ? 'primary.main' : 'text.primary',
            bgcolor: active ? 'action.selected' : 'transparent',
            '&:hover': { bgcolor: active ? 'action.selected' : 'action.hover' },
        }}
    >
        {children}
    </Button>
}

/**
 * The sticky top bar: the logo, the main navigation (home, movies, series, music, with the current page
 * highlighted), camera recognition for logged-in users, Premium, the user search, the theme menu
 * (System / Light / Dark) and the notification bell, then the login button or the account menu. Subscribers get
 * a gold ring and badge on their avatar. Login sends the current location along as `returnTo`, so the user lands
 * back where they were.
 */
export function Header() {
    const navigate = useNavigate();
    const location = useLocation();
    const { user, isLoggedIn, logout, isLoading } = useAuth();
    const { mode, preference, setPreference } = useThemeControls();
    const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
    const [themeAnchor, setThemeAnchor] = useState<null | HTMLElement>(null);
    const search = new URLSearchParams(location.search);

    const handleMenuClose = () => {
        setAnchorEl(null);
    };

    // A full page load, not a state change, so nothing of the old session stays in memory
    const handleLogout = async () => {
        handleMenuClose();
        await logout();
        globalThis.location.href = '/';
    };

    const handleLogin = () => {
        navigate('/login', { state: { returnTo: location } });
    }

    const handleNavigate = (path: string) => {
        handleMenuClose();
        navigate(path);
    };

    const chooseTheme = (value: ThemePreference) => {
        setPreference(value);
        setThemeAnchor(null);
    };

    const profilePath = `/profile/${encodeURIComponent(user?.username ?? '')}`;
    const ThemeIcon = preference === 'system' ? SettingsBrightnessOutlinedIcon : mode === 'dark' ? DarkModeOutlinedIcon : LightModeOutlinedIcon;

    return <AppBar position="sticky">
        <Container disableGutters maxWidth="xl" sx={{ pr: 12, pl: 12 }}>
            <Toolbar disableGutters sx={{ gap: 2, minHeight: { xs: 68 } }}>
                <Box component={RouterLink} to="/home" aria-label="THE Review App, home" sx={{ color: 'text.primary', textDecoration: 'none', mr: 2, display: 'flex' }}>
                    <Logo />
                </Box>

                <Box component="nav" aria-label="Main" sx={{ display: 'flex', gap: 0.5 }}>
                    {NAV_LINKS.map(link => (
                        <NavLink key={link.to} to={link.to} active={link.active(location.pathname, search)}>{link.label}</NavLink>
                    ))}
                    {/* Camera recognition (Premium): the page itself shows the upsell or the "unavailable" state */}
                    {isLoggedIn && <NavLink to="/recognize" active={location.pathname === '/recognize'} startIcon={<CameraAltOutlinedIcon />}>Recognize</NavLink>}
                    <NavLink to="/premium" active={location.pathname === '/premium'} startIcon={<WorkspacePremiumIcon sx={{ color: 'premium.main' }} />}>Premium</NavLink>
                </Box>

                <Box sx={{ flexGrow: 1 }} />

                <UserSearchBar />

                <Box sx={{ display: 'flex', gap: 0.5, alignItems: 'center' }}>
                    <Tooltip title="Theme">
                        <IconButton aria-label="Theme" aria-haspopup="menu" onClick={e => setThemeAnchor(e.currentTarget as HTMLElement)}>
                            <ThemeIcon />
                        </IconButton>
                    </Tooltip>

                    <Menu
                        anchorEl={themeAnchor}
                        open={Boolean(themeAnchor)}
                        onClose={() => setThemeAnchor(null)}
                        transformOrigin={{ horizontal: 'right', vertical: 'top' }}
                        anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}
                    >
                        {THEME_OPTIONS.map(option => (
                            <MenuItem key={option.value} role="menuitemradio" aria-checked={preference === option.value} selected={preference === option.value} onClick={() => chooseTheme(option.value)}>
                                <ListItemIcon>{option.icon}</ListItemIcon>
                                <ListItemText>{option.label}</ListItemText>
                                {preference === option.value && <CheckIcon fontSize="small" sx={{ ml: 2, color: 'primary.main' }} />}
                            </MenuItem>
                        ))}
                    </Menu>

                    {isLoading ? (
                        <Box px={2} display="flex" justifyContent="center"><CircularProgress size={28} /></Box>
                    ) : isLoggedIn ? (
                        <>
                            <NotificationBell />

                            <IconButton onClick={e => setAnchorEl(e.currentTarget as HTMLElement)} sx={{ p: 0.5, ml: 1 }} aria-label={user?.isPremium ? 'Account menu (Premium)' : 'Account menu'}>
                                {/* Small gold ring + badge for subscribers */}
                                <Badge
                                    overlap="circular"
                                    anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
                                    invisible={!user?.isPremium}
                                    badgeContent={<WorkspacePremiumIcon sx={{ fontSize: 16, color: 'premium.main', bgcolor: 'background.paper', borderRadius: '50%' }} />}
                                >
                                    <Avatar
                                        alt="Profile Picture"
                                        src={user?.profilePictureUrl}
                                        sx={user?.isPremium ? { outline: '2px solid', outlineColor: 'premium.main' } : undefined}
                                    />
                                </Badge>
                            </IconButton>

                            <Menu
                                anchorEl={anchorEl}
                                open={Boolean(anchorEl)}
                                onClose={handleMenuClose}
                                transformOrigin={{ horizontal: 'right', vertical: 'top' }}
                                anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}
                            >
                                <MenuItem onClick={() => handleNavigate(`${profilePath}/overview`)}>My Profile</MenuItem>

                                <Divider />

                                <MenuItem onClick={() => handleNavigate(`${profilePath}/reviews`)}>Reviews</MenuItem>
                                <MenuItem onClick={() => handleNavigate(`${profilePath}/collections`)}>Collections</MenuItem>
                                <MenuItem onClick={() => handleNavigate(`${profilePath}/achievements`)}>Achievements</MenuItem>

                                <Divider />

                                <MenuItem onClick={() => handleNavigate('/premium')}>
                                    {user?.isPremium ? 'Manage subscription' : 'Get Premium'}
                                </MenuItem>

                                <Divider />

                                <MenuItem onClick={handleLogout} sx={{ color: 'error.main' }}>Logout</MenuItem>
                            </Menu>
                        </>
                    ) : (
                        <Button variant="contained" sx={{ ml: 1 }} onClick={handleLogin}>
                            Log in
                        </Button>
                    )}
                </Box>
            </Toolbar>
        </Container>
    </AppBar>
}
