import { Chip, Tooltip } from "@mui/material";
import WorkspacePremiumIcon from "@mui/icons-material/WorkspacePremium";
import { premiumText } from "../theme/theme";

type PremiumBadgeProps = {
    size?: 'small' | 'medium';
};

/**
 * The public gold badge of subscribed users, shown in the profile header and in the subscription panel. The
 * icon and border use the gold itself, the label the gold shade that stays readable on the mode's surfaces.
 */
export function PremiumBadge({ size = 'small' }: PremiumBadgeProps) {
    return <Tooltip title="Premium member">
        <Chip
            size={size}
            icon={<WorkspacePremiumIcon />}
            label="Premium"
            aria-label="Premium member"
            variant="outlined"
            sx={theme => ({
                fontWeight: 'bold',
                color: premiumText(theme),
                borderColor: 'premium.main',
                '& .MuiChip-icon': { color: 'premium.main' }
            })}
        />
    </Tooltip>
}
