import { Box, Typography, Button } from '@mui/material';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import { useLocation, useNavigate } from 'react-router-dom';

type PleaseLoginProps = {
    /** What the login is needed for. */
    message?: string;
    /** A small inline variant, e.g. under a review in place of the reply form. */
    compact?: boolean;
};

/** A prompt to log in or register. The login page sends the user back to the current location afterwards. */
export function PleaseLogin({ message = "You must be logged in to view this.", compact = false }: PleaseLoginProps) {
    const navigate = useNavigate();
    const location = useLocation();

    const handleLoginClick = () => {
        navigate('/login', { state: { returnTo: location } })
    }

    if (compact) {
        return <Box sx={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 1, py: 1 }}>
            <Typography variant="body2" color="text.secondary">
                {message}
            </Typography>
            <Button size="small" onClick={handleLoginClick}>
                Log in or register
            </Button>
        </Box>
    }

    return <Box sx={{ textAlign: 'center', py: { xs: 6, md: 10 }, px: 2 }}>
        <LockOutlinedIcon sx={{ fontSize: 56, color: 'text.disabled', mb: 1.5 }} />
        <Typography variant="h5" component="h2">
            {message}
        </Typography>
        <Button variant="contained" size="large" onClick={handleLoginClick} sx={{ mt: 3 }}>
            Log in or register
        </Button>
    </Box>
}
