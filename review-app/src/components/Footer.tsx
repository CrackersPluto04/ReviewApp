import { Box, Typography, Container, Stack, Link } from '@mui/material';
import { Link as RouterLink } from 'react-router-dom';
import { Logo } from './Logo';
import { PAGE_GUTTER } from '../theme/layout';

const LINKS = [
    { label: 'Movies', to: '/discover?type=movie' },
    { label: 'Series', to: '/discover?type=series' },
    { label: 'Music', to: '/discover/music' },
    { label: 'Premium', to: '/premium' },
];

/** The page footer: the logo, the copyright line and links to the main sections. */
export function Footer() {
    return <Box component="footer" sx={{ bgcolor: 'surface.sunken', py: 4, mt: 'auto', borderTop: 1, borderColor: 'divider' }}>
        <Container disableGutters maxWidth="xl" sx={{ px: PAGE_GUTTER }}>
            <Stack direction={{ xs: 'column', md: 'row' }} spacing={3} justifyContent="space-between" alignItems="center">
                <Stack spacing={1} alignItems={{ xs: 'center', md: 'flex-start' }}>
                    <Logo scale={1.1} />
                    <Typography variant="body2" color="text.secondary">
                        © {new Date().getFullYear()} THE Review App. All rights reserved.
                    </Typography>
                </Stack>

                <Stack component="nav" aria-label="Footer" direction="row" spacing={3} useFlexGap flexWrap="wrap" justifyContent="center">
                    {LINKS.map(link => (
                        <Link key={link.to} component={RouterLink} to={link.to} color="text.secondary" variant="body2">
                            {link.label}
                        </Link>
                    ))}
                </Stack>
            </Stack>
        </Container>
    </Box>
}
