import { AppBar, Toolbar, Button, IconButton, Box, Container, Avatar, Badge, Divider, Menu, MenuItem, CircularProgress, ListItemIcon, ListItemText, ListSubheader, Tooltip } from '@mui/material';
import LightModeOutlinedIcon from '@mui/icons-material/LightModeOutlined';
import DarkModeOutlinedIcon from '@mui/icons-material/DarkModeOutlined';
import SettingsBrightnessOutlinedIcon from '@mui/icons-material/SettingsBrightnessOutlined';
import CheckIcon from '@mui/icons-material/Check';
import WorkspacePremiumIcon from '@mui/icons-material/WorkspacePremium';
import CameraAltOutlinedIcon from '@mui/icons-material/CameraAltOutlined';
import SearchIcon from '@mui/icons-material/Search';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import { Link as RouterLink, useLocation, useNavigate } from 'react-router-dom';
import { useEffect, useState } from 'preact/hooks';
import { useAuth } from '../context/AuthContext';
import { UserSearchBar } from './UserSearchBar';
import { NotificationBell } from './NotificationBell';
import { Logo } from './Logo';
import { ThemePreference, useThemeControls } from '../theme/ThemeModeContext';
import { PAGE_GUTTER, useScreenClass } from '../theme/layout';
import { NAV_LINKS, profilePath as profileBase } from '../utils/navigation';

const THEME_OPTIONS: { value: ThemePreference; label: string; icon: preact.ComponentChildren }[] = [
    { value: 'system', label: 'System', icon: <SettingsBrightnessOutlinedIcon fontSize="small" /> },
    { value: 'light', label: 'Light', icon: <LightModeOutlinedIcon fontSize="small" /> },
    { value: 'dark', label: 'Dark', icon: <DarkModeOutlinedIcon fontSize="small" /> },
];

/**
 * A navigation link styled as a pill, filled while its page is open. `hiddenOnNarrowTablets` hides it between
 * `sm` and `md` (600 to 899 px), where the row has no room for every link.
 */
function NavLink({ to, active, children, startIcon, hiddenOnNarrowTablets = false }: { to: string; active: boolean; children: preact.ComponentChildren; startIcon?: preact.ComponentChildren; hiddenOnNarrowTablets?: boolean }) {
    return <Button
        component={RouterLink}
        to={to}
        color="inherit"
        startIcon={startIcon}
        aria-current={active ? 'page' : undefined}
        sx={{
            px: { xs: 1.25, lg: 1.75 },
            flexShrink: 0,
            display: hiddenOnNarrowTablets ? { sm: 'none', md: 'inline-flex' } : undefined,
            color: active ? 'primary.main' : 'text.primary',
            bgcolor: active ? 'action.selected' : 'transparent',
            '&:hover': { bgcolor: active ? 'action.selected' : 'action.hover' },
        }}
    >
        {children}
    </Button>
}

/** A navigation link shown as an icon only (medium screens), named by its tooltip and `aria-label`. */
function NavIconLink({ to, label, active, children }: { to: string; label: string; active: boolean; children: preact.ComponentChildren }) {
    return <Tooltip title={label}>
        <IconButton
            component={RouterLink}
            to={to}
            aria-label={label}
            aria-current={active ? 'page' : undefined}
            sx={{ color: active ? 'primary.main' : 'text.primary', bgcolor: active ? 'action.selected' : 'transparent' }}
        >
            {children}
        </IconButton>
    </Tooltip>
}

/**
 * The sticky top bar, laid out per screen class (`useScreenClass`):
 * - **large**: the logo, the main navigation (home, movies, series, music, with the current page highlighted),
 *   camera recognition for logged-in users, Premium, the user search, the theme menu (System / Light / Dark) and
 *   the notification bell, then the login button or the account menu.
 * - **medium**: the same row, tighter: Recognize and Premium as icon links, the user search behind a search button,
 *   the logo without its wordmark and no Home pill below `md` (the logo leads home), and, for logged-in users,
 *   the theme in the account menu.
 * - **small**: the logo, the search button, then the bell and the account menu, or the theme menu for visitors
 *   (Log in is in the bottom bar). The main navigation is the `BottomNav`; Recognize, Premium and the theme move
 *   into the account menu.
 *
 * The search button replaces the whole bar with a full-width user search and a back button; Escape, back or
 * choosing a user closes it, and so does moving to another page. Subscribers get a gold ring and badge on their
 * avatar. Login sends the current location along as `returnTo`, so the user lands back where they were.
 */
export function Header() {
    const navigate = useNavigate();
    const location = useLocation();
    const { user, isLoggedIn, logout, isLoading } = useAuth();
    const { mode, preference, setPreference } = useThemeControls();
    const screen = useScreenClass();
    const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
    const [themeAnchor, setThemeAnchor] = useState<null | HTMLElement>(null);
    const [searchOpen, setSearchOpen] = useState(false);
    const search = new URLSearchParams(location.search);

    // The expanded search belongs to the page it was opened on, and there is nothing to expand on large screens
    useEffect(() => setSearchOpen(false), [location.pathname, screen]);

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
        handleMenuClose();
    };

    const profilePath = profileBase(user?.username ?? '');
    const ThemeIcon = preference === 'system' ? SettingsBrightnessOutlinedIcon : mode === 'dark' ? DarkModeOutlinedIcon : LightModeOutlinedIcon;
    const large = screen === 'large';
    const small = screen === 'small';

    const themeItems = THEME_OPTIONS.map(option => (
        <MenuItem key={option.value} role="menuitemradio" aria-checked={preference === option.value} selected={preference === option.value} onClick={() => chooseTheme(option.value)}>
            <ListItemIcon>{option.icon}</ListItemIcon>
            <ListItemText>{option.label}</ListItemText>
            {preference === option.value && <CheckIcon fontSize="small" sx={{ ml: 2, color: 'primary.main' }} />}
        </MenuItem>
    ));

    // Below large screens logged-in users choose the theme in the account menu, so the bar keeps room for the essentials
    const showThemeButton = large || !isLoggedIn;

    return <AppBar position="sticky">
        <Container disableGutters maxWidth="xl" sx={{ px: PAGE_GUTTER }}>
            {/* A breakpoint value, so it comes after (and wins over) the Toolbar's own media query heights */}
            <Toolbar disableGutters sx={{ gap: { xs: 1, lg: 2 }, minHeight: { xs: 'var(--app-header-height)' } }}>
                {searchOpen ? (
                    <Box
                        role="search"
                        aria-label="Find users"
                        sx={{ display: 'flex', alignItems: 'center', gap: 1, width: '100%' }}
                        onKeyDown={(e: KeyboardEvent) => { if (e.key === 'Escape') setSearchOpen(false); }}
                    >
                        <IconButton aria-label="Close search" onClick={() => setSearchOpen(false)}>
                            <ArrowBackIcon />
                        </IconButton>
                        <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                            <UserSearchBar fullWidth autoFocus onDone={() => setSearchOpen(false)} />
                        </Box>
                    </Box>
                ) : <>
                    <Box component={RouterLink} to="/home" aria-label="THE Review App, home" sx={{ color: 'text.primary', textDecoration: 'none', mr: { xs: 0, sm: 1, lg: 2 }, display: 'flex', flexShrink: 0 }}>
                        {/* Narrow tablets: the mark alone, the navigation needs the room */}
                        <Logo scale={small ? 1.1 : 1.35} wordmarkDisplay={{ xs: 'inline', sm: 'none', md: 'inline' }} />
                    </Box>

                    {!small && (
                        <Box component="nav" aria-label="Main" sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                            {NAV_LINKS.map(link => (
                                // Narrow tablets: the logo is the way home
                                <NavLink key={link.to} to={link.to} active={link.active(location.pathname, search)} hiddenOnNarrowTablets={link.to === '/home'}>{link.label}</NavLink>
                            ))}
                            {/* Camera recognition (Premium): the page itself shows the upsell or the "unavailable" state */}
                            {large ? <>
                                {isLoggedIn && <NavLink to="/recognize" active={location.pathname === '/recognize'} startIcon={<CameraAltOutlinedIcon />}>Recognize</NavLink>}
                                <NavLink to="/premium" active={location.pathname === '/premium'} startIcon={<WorkspacePremiumIcon sx={{ color: 'premium.main' }} />}>Premium</NavLink>
                            </> : <>
                                {isLoggedIn && <NavIconLink to="/recognize" label="Recognize" active={location.pathname === '/recognize'}><CameraAltOutlinedIcon /></NavIconLink>}
                                <NavIconLink to="/premium" label="Premium" active={location.pathname === '/premium'}><WorkspacePremiumIcon sx={{ color: 'premium.main' }} /></NavIconLink>
                            </>}
                        </Box>
                    )}

                    <Box sx={{ flexGrow: 1 }} />

                    {large ? <UserSearchBar /> : (
                        <Tooltip title="Find users">
                            <IconButton aria-label="Find users" onClick={() => setSearchOpen(true)}>
                                <SearchIcon />
                            </IconButton>
                        </Tooltip>
                    )}

                    <Box sx={{ display: 'flex', gap: 0.5, alignItems: 'center', flexShrink: 0 }}>
                        {showThemeButton && <>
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
                                {themeItems}
                            </Menu>
                        </>}

                        {isLoading ? (
                            <Box px={2} display="flex" justifyContent="center"><CircularProgress size={28} /></Box>
                        ) : isLoggedIn ? (
                            <>
                                <NotificationBell />

                                <IconButton onClick={e => setAnchorEl(e.currentTarget as HTMLElement)} sx={{ p: 0.5, ml: { xs: 0.5, sm: 1 } }} aria-label={user?.isPremium ? 'Account menu (Premium)' : 'Account menu'}>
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

                                    {small && (
                                        <MenuItem onClick={() => handleNavigate('/recognize')}>
                                            <ListItemIcon><CameraAltOutlinedIcon fontSize="small" /></ListItemIcon>
                                            <ListItemText>Recognize</ListItemText>
                                        </MenuItem>
                                    )}
                                    <MenuItem onClick={() => handleNavigate('/premium')}>
                                        {small && <ListItemIcon><WorkspacePremiumIcon fontSize="small" sx={{ color: 'premium.main' }} /></ListItemIcon>}
                                        <ListItemText>{user?.isPremium ? 'Manage subscription' : 'Get Premium'}</ListItemText>
                                    </MenuItem>

                                    {!large && <Divider />}
                                    {!large && <ListSubheader sx={{ bgcolor: 'transparent', lineHeight: 2.5 }}>Theme</ListSubheader>}
                                    {!large && themeItems}

                                    <Divider />

                                    <MenuItem onClick={handleLogout} sx={{ color: 'error.main' }}>Logout</MenuItem>
                                </Menu>
                            </>
                        ) : !small && (
                            // Small screens: Log in is the bottom navigation's last item
                            <Button variant="contained" sx={{ ml: 1 }} onClick={handleLogin}>
                                Log in
                            </Button>
                        )}
                    </Box>
                </>}
            </Toolbar>
        </Container>
    </AppBar>
}
