import { useEffect, useState } from "preact/hooks";
import { collectionService } from "../services/CollectionService";
import { Alert, Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, TextField, ToggleButton, ToggleButtonGroup, Typography } from "@mui/material";
import LockIcon from "@mui/icons-material/Lock";
import PublicIcon from "@mui/icons-material/Public";
import GroupIcon from "@mui/icons-material/Group";
import { CollectionDto } from "../types/types";

const MAX_NAME = 50;

/** The visibility levels as the API numbers them, with what each one means for the reader. */
const VISIBILITY = [
    { value: 0, label: 'Private', icon: <LockIcon fontSize="small" />, hint: 'Only you can see it.' },
    { value: 1, label: 'Public', icon: <PublicIcon fontSize="small" />, hint: 'Anyone can see it on your profile.' },
    { value: 2, label: 'Followers only', icon: <GroupIcon fontSize="small" />, hint: 'Only the people who follow you can see it.' },
];

type CreateEditCollectionDialogProps = {
    open: boolean;
    onClose: () => void;
    /** Called after the API accepted the change: with the new collection's ID when creating, with the updated collection when editing. */
    onSuccess: ((newCollectionId: number) => void) | ((updatedColl: CollectionDto) => void);
    /** The collection to edit; omit to create a new one. */
    collection?: CollectionDto | null;
}

/**
 * Creates a collection or edits one's name and visibility, depending on whether `collection` is given. Names are
 * limited to 50 characters like in the API, and unique per user (the API rejects a taken name and its message is
 * shown). New collections default to private. It is a form, so Enter submits; the dialog cannot be dismissed
 * while a request is running.
 */
export function CreateEditCollectionDialog({ open, onClose, onSuccess, collection = null }: CreateEditCollectionDialogProps) {
    const [name, setName] = useState('');
    const [visibilityLevel, setVisibilityLevel] = useState(0);
    const [loading, setLoading] = useState(false);
    const [errorMessage, setErrorMessage] = useState<string>('');

    const isEditing = !!collection;
    const isNameOver = name.length > MAX_NAME;

    useEffect(() => {
        if (open) {
            setName(collection?.name ?? '');
            setVisibilityLevel(collection?.visibilityLevel ?? 0);
            setErrorMessage('');
        }
    }, [open, collection])

    const handleSubmit = async (event: Event) => {
        event.preventDefault();
        if (loading || isNameOver) return;
        if (!name.trim()) {
            setErrorMessage("Collection name cannot be empty.");
            return;
        }

        setLoading(true);
        setErrorMessage('');

        const result = isEditing
            ? await collectionService.updateCollection(collection.id, name.trim(), visibilityLevel)
            : await collectionService.createCollection(name.trim(), visibilityLevel);

        if (result.success) {
            isEditing ? onSuccess(result.data) : onSuccess(result.data.id);
            onClose();
        } else {
            setErrorMessage(result.message || `Failed to ${isEditing ? 'edit' : 'create'} collection.`);
        }

        setLoading(false);
    };

    const selected = VISIBILITY.find(v => v.value === visibilityLevel) ?? VISIBILITY[0];

    return <Dialog open={open} onClose={loading ? undefined : onClose} fullWidth maxWidth="sm">
        <Box component="form" onSubmit={handleSubmit}>
            <DialogTitle>{isEditing ? 'Edit Collection' : 'Create New Collection'}</DialogTitle>

            <DialogContent>
                {errorMessage && <Alert severity="error" sx={{ mb: 2 }}>{errorMessage}</Alert>}

                <TextField
                    autoFocus
                    fullWidth
                    label="Collection Name"
                    value={name}
                    onChange={(e) => setName(e.currentTarget.value)}
                    disabled={loading}
                    sx={{ mt: 1 }}
                    error={isNameOver}
                    helperText={<Box component="span" sx={{ display: 'block', textAlign: 'right' }}>{name.length} / {MAX_NAME}</Box>}
                />

                <Typography id="collection-visibility-label" variant="subtitle2" sx={{ mt: 2, mb: 1 }}>Who can see it</Typography>
                <ToggleButtonGroup
                    exclusive
                    color="primary"
                    value={visibilityLevel}
                    onChange={(_: Event, value: number | null) => value !== null && setVisibilityLevel(value)}
                    aria-labelledby="collection-visibility-label"
                    disabled={loading}
                    sx={{ flexWrap: 'wrap' }}
                >
                    {VISIBILITY.map(v => (
                        <ToggleButton key={v.value} value={v.value} sx={{ gap: 0.75, px: 2 }}>{v.icon}{v.label}</ToggleButton>
                    ))}
                </ToggleButtonGroup>
                <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>{selected.hint}</Typography>
            </DialogContent>

            <DialogActions sx={{ px: 3, pb: 2.5 }}>
                <Button onClick={onClose} color="inherit" disabled={loading}>
                    Cancel
                </Button>

                <Button type="submit" variant="contained" disabled={loading || !name.trim() || isNameOver}>
                    {loading ? (isEditing ? 'Saving...' : 'Creating...') : (isEditing ? 'Save Changes' : 'Create')}
                </Button>
            </DialogActions>
        </Box>
    </Dialog>
}
