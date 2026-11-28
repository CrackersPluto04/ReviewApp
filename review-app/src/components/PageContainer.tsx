import { Box, Container } from '@mui/material';
import { Header } from './Header';
import { Footer } from './Footer';
import { EmailVerificationBanner } from './EmailVerificationBanner';
import { ReactNode } from 'preact/compat';

type PageContainerProps = {
    children: ReactNode;
}

/**
 * The shared page chrome: header, the email verification banner above the page content, and the footer. Most
 * top-level routes are wrapped in it (see `AppRoutes`).
 */
export function PageContainer({ children }: PageContainerProps) {
    return <Box sx={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
        <Header />

        <Box component="main" sx={{ flexGrow: 1, py: 4 }}>
            <Container disableGutters maxWidth="xl" sx={{ pr: 12, pl: 12 }}>
                <EmailVerificationBanner />
                {children}
            </Container>
        </Box>

        <Footer />
    </Box>
}
