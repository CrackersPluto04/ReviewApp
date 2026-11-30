import { Box, Container } from '@mui/material';
import { Header } from './Header';
import { Footer } from './Footer';
import { BottomNav } from './BottomNav';
import { EmailVerificationBanner } from './EmailVerificationBanner';
import { ReactNode } from 'preact/compat';
import { PAGE_GUTTER, useScreenClass } from '../theme/layout';

type PageContainerProps = {
    children: ReactNode;
}

/**
 * The shared page chrome: header, the email verification banner above the page content, the footer and, on small
 * screens, the bottom navigation. Most top-level routes are wrapped in it (see `AppRoutes`). The side gutters
 * follow the screen class (`PAGE_GUTTER`), and the page keeps room at its end for the fixed bottom navigation
 * (`--app-bottom-nav-height`, 0 where it isn't shown), so it never covers the footer or the last content.
 */
export function PageContainer({ children }: PageContainerProps) {
    const small = useScreenClass() === 'small';

    return <Box sx={{ display: 'flex', flexDirection: 'column', minHeight: '100vh', pb: 'calc(var(--app-bottom-nav-height) + env(safe-area-inset-bottom))' }}>
        <Header />

        <Box component="main" sx={{ flexGrow: 1, py: { xs: 3, sm: 4 } }}>
            <Container disableGutters maxWidth="xl" sx={{ px: PAGE_GUTTER }}>
                <EmailVerificationBanner />
                {children}
            </Container>
        </Box>

        <Footer />

        {small && <BottomNav />}
    </Box>
}
