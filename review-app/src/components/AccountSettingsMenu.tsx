import { Alert, Divider, IconButton, ListItemIcon, ListItemText, Menu, MenuItem, Snackbar, Tooltip } from "@mui/material";
import ManageAccountsIcon from '@mui/icons-material/ManageAccounts';
import BadgeOutlinedIcon from '@mui/icons-material/BadgeOutlined';
import AlternateEmailIcon from '@mui/icons-material/AlternateEmail';
import KeyOutlinedIcon from '@mui/icons-material/KeyOutlined';
import ShieldOutlinedIcon from '@mui/icons-material/ShieldOutlined';
import WorkspacePremiumOutlinedIcon from '@mui/icons-material/WorkspacePremiumOutlined';
import LogoutIcon from '@mui/icons-material/Logout';
import { ComponentChildren } from "preact";
import { useState } from "preact/hooks";
import { userService } from "../services/UserService";
import { authService } from "../services/AuthService";
import { ChangeUsernameDialog } from "./ChangeUsernameDialog";
import { ChangeEmailDialog } from "./ChangeEmailDialog";
import { ChangePasswordDialog } from "./ChangePasswordDialog";
import { LogoutAllDialog } from "./LogoutAllDialog";
import { SecurityDialog } from "./SecurityDialog";
import { SubscriptionDialog } from "./SubscriptionDialog";

type AccountSettingsMenuProps = {
    /** The owner's current username, shown in the rename dialog. */
    username: string;
    /**
     * Performs the rename. Owned by the profile page because a rename also moves the page to the new URL and
     * updates the logged-in user. The dialog closes when it resolves with `success`.
     */
    onChangeUsername: (newUsername: string) => Promise<{ success: boolean, message?: string }>;
};

type AccountDialog = 'username' | 'email' | 'password' | 'security' | 'subscription' | 'logoutAll' | null;

/**
 * The owner-only account settings button on the profile header. Its menu opens one dialog at a time (username,
 * email, password, security, subscription, log out of all devices). The dialogs that need a password report
 * failures back through their `onSave` result and are closed here on success, so each dialog stays a plain form.
 */
export function AccountSettingsMenu({ username, onChangeUsername }: AccountSettingsMenuProps) {
    const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
    const [openDialog, setOpenDialog] = useState<AccountDialog>(null);
    // The message stays while the snackbar closes, so the closing toast keeps its text
    const [toast, setToast] = useState({ message: '', open: false });

    const handleOpenDialog = (dialog: AccountDialog) => {
        setAnchorEl(null);
        setOpenDialog(dialog);
    };

    const showToast = (message: string) => setToast({ message, open: true });

    const handleChangeUsername = async (newUsername: string) => {
        const result = await onChangeUsername(newUsername);
        if (result.success)
            setOpenDialog(null);

        return result;
    };

    const handleChangeEmail = async (newEmail: string, currentPassword: string) => {
        const result = await userService.changeEmail(newEmail, currentPassword);
        if (result.success) {
            setOpenDialog(null);
            // The email only changes once the link sent to the new address is opened
            showToast(result.message || 'Check your new inbox to confirm the change.');
        }

        return result;
    };

    const handleChangePassword = async (currentPassword: string, newPassword: string) => {
        const result = await userService.changePassword(currentPassword, newPassword);
        if (result.success) {
            setOpenDialog(null);
            showToast('Password changed successfully.');
        }

        return result;
    };

    const handleLogoutAll = async () => {
        const result = await authService.logoutAll();
        // A full page load, not a state change: nothing of the revoked session may stay in memory
        if (result.success)
            globalThis.location.href = '/';

        return result;
    };

    const item = (dialog: AccountDialog, icon: ComponentChildren, label: string, danger = false) =>
        <MenuItem onClick={() => handleOpenDialog(dialog)} sx={danger ? { color: 'error.main' } : undefined}>
            <ListItemIcon sx={danger ? { color: 'error.main' } : undefined}>{icon}</ListItemIcon>
            <ListItemText>{label}</ListItemText>
        </MenuItem>;

    return <>
        <Tooltip title="Account settings">
            <IconButton size="small" aria-label="Account settings" onClick={(e: any) => setAnchorEl(e.currentTarget)}>
                <ManageAccountsIcon fontSize="small" />
            </IconButton>
        </Tooltip>

        <Menu anchorEl={anchorEl} open={Boolean(anchorEl)} onClose={() => setAnchorEl(null)}>
            {item('username', <BadgeOutlinedIcon fontSize="small" />, 'Change username')}
            {item('email', <AlternateEmailIcon fontSize="small" />, 'Change email')}
            {item('password', <KeyOutlinedIcon fontSize="small" />, 'Change password')}
            {item('security', <ShieldOutlinedIcon fontSize="small" />, 'Security')}
            {item('subscription', <WorkspacePremiumOutlinedIcon fontSize="small" />, 'Subscription')}
            <Divider />
            {item('logoutAll', <LogoutIcon fontSize="small" />, 'Log out of all devices', true)}
        </Menu>

        <ChangeUsernameDialog
            open={openDialog === 'username'}
            onClose={() => setOpenDialog(null)}
            currentUsername={username}
            onSave={handleChangeUsername}
        />

        <ChangeEmailDialog
            open={openDialog === 'email'}
            onClose={() => setOpenDialog(null)}
            onSave={handleChangeEmail}
        />

        <ChangePasswordDialog
            open={openDialog === 'password'}
            onClose={() => setOpenDialog(null)}
            onSave={handleChangePassword}
        />

        <SecurityDialog
            open={openDialog === 'security'}
            onClose={() => setOpenDialog(null)}
        />

        <SubscriptionDialog
            open={openDialog === 'subscription'}
            onClose={() => setOpenDialog(null)}
        />

        <LogoutAllDialog
            open={openDialog === 'logoutAll'}
            onClose={() => setOpenDialog(null)}
            onConfirm={handleLogoutAll}
        />

        <Snackbar open={toast.open} autoHideDuration={4000} onClose={() => setToast(prev => ({ ...prev, open: false }))} anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}>
            <Alert severity="success" variant="filled" sx={{ width: '100%' }}>
                {toast.message}
            </Alert>
        </Snackbar>
    </>
}
