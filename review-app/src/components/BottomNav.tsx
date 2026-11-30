import { BottomNavigation, BottomNavigationAction, Box } from '@mui/material';
import { alpha } from '@mui/material/styles';
import HomeOutlinedIcon from '@mui/icons-material/HomeOutlined';
import MovieOutlinedIcon from '@mui/icons-material/MovieOutlined';
import LiveTvOutlinedIcon from '@mui/icons-material/LiveTvOutlined';
import MusicNoteOutlinedIcon from '@mui/icons-material/MusicNoteOutlined';
import PersonOutlineIcon from '@mui/icons-material/PersonOutline';
import LoginOutlinedIcon from '@mui/icons-material/LoginOutlined';
import { Link as RouterLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { isOwnProfile, NAV_LINKS, profilePath } from '../utils/navigation';
import { BOTTOM_NAV_HEIGHT } from '../theme/layout';

const ICONS: Record<string, preact.ComponentChildren> = {
    Home: <HomeOutlinedIcon />,
    Movies: <MovieOutlinedIcon />,
    Series: <LiveTvOutlinedIcon />,
    Music: <MusicNoteOutlinedIcon />,
};

const PROFILE = 'Profile';

/**
 * The main navigation of small screens, fixed to the bottom like the Android app's bottom bar: Home, Movies,
 * Series, Music and the user's own profile (Log in for visitors, which comes back here afterwards through
 * `returnTo`). The open destination is selected and marked with `aria-current`; on any other page (a media page,
 * Premium, someone else's profile) none is. It keeps clear of the home indicator and rounded corners
 * (`safe-area-inset-bottom`), and `PageContainer` reserves its height, so it never covers the end of a page.
 * The header holds the rest of the navigation (search, notifications, the account menu).
 */
export function BottomNav() {
    const location = useLocation();
    const navigate = useNavigate();
    const { user, isLoggedIn, isLoading } = useAuth();
    const search = new URLSearchParams(location.search);

    const ownProfile = isLoggedIn && !!user && isOwnProfile(location.pathname, user.username);
    const active = ownProfile ? PROFILE : NAV_LINKS.find(link => link.active(location.pathname, search))?.label ?? null;

    const actionSx = { minWidth: 0, px: 0.5, '&.Mui-selected': { color: 'primary.main' } };

    return <Box
        component="nav"
        aria-label="Main"
        sx={theme => ({
            position: 'fixed',
            left: 0,
            right: 0,
            bottom: 0,
            zIndex: theme.zIndex.appBar,
            pb: 'env(safe-area-inset-bottom)',
            bgcolor: alpha(theme.palette.surface.paper, 0.92),
            backdropFilter: 'blur(12px)',
            borderTop: 1,
            borderColor: 'surface.border',
        })}
    >
        <BottomNavigation showLabels value={active} sx={{ height: BOTTOM_NAV_HEIGHT, bgcolor: 'transparent' }}>
            {NAV_LINKS.map(link => (
                <BottomNavigationAction
                    key={link.label}
                    value={link.label}
                    label={link.label}
                    icon={ICONS[link.label]}
                    component={RouterLink}
                    to={link.to}
                    aria-current={active === link.label ? 'page' : undefined}
                    sx={actionSx}
                />
            ))}
            {isLoggedIn && user ? (
                <BottomNavigationAction
                    value={PROFILE}
                    label={PROFILE}
                    icon={<PersonOutlineIcon />}
                    component={RouterLink}
                    to={`${profilePath(user.username)}/overview`}
                    aria-current={ownProfile ? 'page' : undefined}
                    sx={actionSx}
                />
            ) : (
                <BottomNavigationAction
                    value="login"
                    label="Log in"
                    icon={<LoginOutlinedIcon />}
                    disabled={isLoading}
                    onClick={() => navigate('/login', { state: { returnTo: location } })}
                    sx={actionSx}
                />
            )}
        </BottomNavigation>
    </Box>
}
