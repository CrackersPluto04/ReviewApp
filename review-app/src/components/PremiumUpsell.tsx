import { Box, Button, Typography } from "@mui/material";
import { alpha } from "@mui/material/styles";
import WorkspacePremiumIcon from "@mui/icons-material/WorkspacePremium";
import { Link as RouterLink } from "react-router-dom";

type PremiumUpsellProps = {
    /** The headline; defaults to "This is a Premium feature". */
    title?: string;
    /** The explanation under it; defaults to a generic subscribe text. */
    message?: string;
};

/**
 * Inline prompt for a locked Premium feature, linking to the plans page: a gold-tinted panel with the Premium
 * icon. Show it in place of the feature rather than hiding the feature, so users can discover what Premium
 * offers. The dialog variant is `PremiumUpsellProvider`, which opens by itself on any 402 from the API.
 */
export function PremiumUpsell({
    title = 'This is a Premium feature',
    message = 'Subscribe to Premium to unlock it, along with every other Premium feature.'
}: PremiumUpsellProps) {
    return <Box sx={theme => ({
        p: { xs: 2, md: 2.5 }, borderRadius: 3, display: 'flex', gap: 2, alignItems: 'center', flexWrap: 'wrap',
        border: 1.5, borderColor: 'premium.main', bgcolor: alpha(theme.palette.premium.main, theme.palette.mode === 'dark' ? 0.1 : 0.08),
    })}>
        <WorkspacePremiumIcon sx={{ color: 'premium.main', fontSize: 40 }} />
        <Box sx={{ flex: 1, minWidth: 200 }}>
            <Typography variant="subtitle1" fontWeight={700}>{title}</Typography>
            <Typography variant="body2" color="text.secondary">{message}</Typography>
        </Box>
        <Button variant="contained" component={RouterLink} to="/premium">
            See Premium
        </Button>
    </Box>
}
