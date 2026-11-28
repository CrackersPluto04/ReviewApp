import { Alert, Box, Button, SvgIconProps, Typography } from '@mui/material';
import { ComponentChildren, ComponentType } from 'preact';

type LoadErrorProps = {
    /** The service's failure message. */
    message: string;
    /** Repeats the failed request; without it there is no Retry button. */
    onRetry?: () => void;
};

/** A failed load: the message and a Retry button, the same on every page and section. */
export function LoadError({ message, onRetry }: LoadErrorProps) {
    return <Alert severity="error" action={onRetry && <Button color="inherit" size="small" onClick={onRetry}>Retry</Button>}>
        {message}
    </Alert>
}

type EmptyStateProps = {
    /** A large, muted icon above the title. */
    icon?: ComponentType<SvgIconProps>;
    title: string;
    /** A hint on what to do next. */
    description?: ComponentChildren;
    /** A button or link that leads out of the empty state (e.g. clearing the filters). */
    action?: ComponentChildren;
};

/** An empty list or a page without input yet: an icon, a short title, a hint and an optional way forward. */
export function EmptyState({ icon: Icon, title, description, action }: EmptyStateProps) {
    return <Box sx={{ textAlign: 'center', py: { xs: 5, md: 8 }, px: 2, color: 'text.secondary' }}>
        {Icon && <Icon sx={{ fontSize: 56, color: 'text.disabled', mb: 1.5 }} />}
        <Typography variant="h6" component="p" color="text.primary">{title}</Typography>
        {description && <Typography sx={{ mt: 0.75, maxWidth: 460, mx: 'auto' }}>{description}</Typography>}
        {action && <Box sx={{ mt: 2.5 }}>{action}</Box>}
    </Box>
}
