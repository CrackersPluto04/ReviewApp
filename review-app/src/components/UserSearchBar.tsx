import { useEffect, useRef, useState } from "preact/hooks";
import { useNavigate } from "react-router-dom";
import { UserCompactDto } from "../types/types";
import { userService } from "../services/UserService";
import { Autocomplete, Box, Avatar, Typography, TextField, InputAdornment, CircularProgress } from "@mui/material";
import SearchIcon from '@mui/icons-material/Search';

type UserSearchBarProps = {
    /** Takes the whole width of its container instead of a fixed 250 px (the expanded header search). */
    fullWidth?: boolean;
    /** Focuses the field on mount, for a search that the user has just opened. */
    autoFocus?: boolean;
    /** Called after a user was chosen and their profile opened, e.g. to close the expanded search. */
    onDone?: () => void;
};

/**
 * The header's "Find users" box: an autocomplete that lists users by username as the user types, and opens the
 * chosen one's profile. Requests are debounced, so the API is only asked once typing pauses. On large screens it
 * sits in the header row; on smaller ones the header opens it full width behind a search button.
 * @param props See {@link UserSearchBarProps}; all optional.
 */
export function UserSearchBar({ fullWidth = false, autoFocus = false, onDone }: UserSearchBarProps = {}) {
    const navigate = useNavigate();

    const [open, setOpen] = useState(false);
    const [options, setOptions] = useState<UserCompactDto[]>([]);
    const [loading, setLoading] = useState(false);
    const [inputValue, setInputValue] = useState('');

    // Waits for 300 ms without typing before asking the API
    useEffect(() => {
        const delayDebounceFn = setTimeout(async () => {
            if (inputValue.trim()) {
                setLoading(true);

                const result = await userService.searchUsers(inputValue);
                setOptions(result.success ? result.data : []);

                setLoading(false);
            } else {
                setOptions([]);
            }
        }, 300);

        return () => clearTimeout(delayDebounceFn);
    }, [inputValue]);

    // Preact only sets the `autofocus` attribute, which browsers ignore after the page has loaded
    const rootRef = useRef<HTMLDivElement>(null);
    useEffect(() => {
        if (autoFocus) rootRef.current?.querySelector('input')?.focus();
    }, [autoFocus]);

    return <Autocomplete
        ref={rootRef}
        sx={{ width: fullWidth ? '100%' : 250 }} size="small" open={open}

        onOpen={() => setOpen(true)}
        onClose={() => setOpen(false)}
        inputValue={inputValue}
        onInputChange={(_, newInputValue) => setInputValue(newInputValue)}
        options={options}
        loading={loading}

        getOptionLabel={(option) => option.username}
        // The API already filtered the list, so Autocomplete's own filtering is switched off
        filterOptions={(x) => x}

        onChange={(_, selectedUser) => {
            if (selectedUser) {
                navigate(`/profile/${encodeURIComponent(selectedUser.username)}/overview`);
                setInputValue('');
                setOpen(false);
                onDone?.();
            }
        }}

        renderOption={(props, option) => (
            <Box component="li" {...props as any} sx={{ display: 'flex', gap: 2, alignItems: 'center' }}>
                <Avatar src={option.profilePictureUrl} sx={{ width: 28, height: 28 }}>
                    {option.username.charAt(0).toUpperCase()}
                </Avatar>
                <Typography variant="body2" fontWeight="bold">
                    {option.username}
                </Typography>
            </Box>
        )}

        renderInput={(params) => (
            <TextField
                {...params as any}
                placeholder="Find users..."
                sx={{ bgcolor: 'background.paper', borderRadius: 1 }}
                slotProps={{
                    input: {
                        ...params.InputProps,
                        startAdornment: (
                            <InputAdornment position="start">
                                <SearchIcon fontSize="small" />
                            </InputAdornment>
                        ),
                        endAdornment: (
                            <>
                                {loading ? <CircularProgress color="inherit" size={20} /> : null}
                                {params.InputProps.endAdornment}
                            </>
                        ),
                    }
                }}
            />
        )}
    />
}