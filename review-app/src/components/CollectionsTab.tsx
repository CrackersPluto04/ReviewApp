import { Box, Button, List, ListItemButton, ListItemIcon, ListItemText, MenuItem, Paper, Skeleton, Stack, TextField, Typography } from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import FavoriteIcon from "@mui/icons-material/Favorite";
import FolderOutlinedIcon from "@mui/icons-material/FolderOutlined";
import LockIcon from "@mui/icons-material/Lock";
import { useState, useEffect, useRef } from "preact/hooks";
import { useParams } from "react-router-dom";
import { userService } from "../services/UserService";
import { CollectionDto } from "../types/types";
import { CreateEditCollectionDialog } from "./CreateEditCollectionDialog";
import { CollectionDetails } from "./CollectionDetails";
import { LoadError } from "./StatusStates";
import { STICKY_TOP } from "../theme/layout";

const SORT_OPTIONS = [
    { value: 'createdAt_desc', label: 'Newest first' },
    { value: 'createdAt_asc', label: 'Oldest first' },
    { value: 'name_asc', label: 'Name (A-Z)' },
    { value: 'name_desc', label: 'Name (Z-A)' },
];

/**
 * The collections tab of a profile (`/profile/:username/collections`): the user's collections that the viewer may
 * see, with the selected collection's contents beside them (below them on narrow screens). A load keeps the
 * selection while it is one of the listed collections and otherwise selects the first one, so moving to another
 * user's profile never shows the previous user's collection. The owner gets a button to create a collection; the
 * list is reloaded after an edit, a delete or a removed title, so the names and counts stay right.
 */
export function CollectionsTab() {
    const { username } = useParams();

    const [collections, setCollections] = useState<CollectionDto[]>([]);
    const [selectedCollectionId, setSelectedCollectionId] = useState<number | null>(null);
    const [sortBy, setSortBy] = useState("createdAt_asc");

    const [loading, setLoading] = useState(true);
    const [errorMessage, setErrorMessage] = useState<string>('');
    const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
    // Numbers the loads, so the answer of a load that a newer one replaced (another profile, sort) is dropped
    const lastRequest = useRef(0);

    const fetchCollections = async () => {
        if (!username) return;

        const request = ++lastRequest.current;
        setErrorMessage('');

        const result = await userService.getUserCollections(username, sortBy);
        if (request !== lastRequest.current) return;

        if (result.success) {
            setCollections(result.data);
            setSelectedCollectionId(prev => result.data.some((c: CollectionDto) => c.id === prev) ? prev : result.data[0]?.id ?? null);
        } else {
            setCollections([]);
            setSelectedCollectionId(null);
            setErrorMessage(result.message);
        }

        setLoading(false);
    };

    useEffect(() => {
        setLoading(true);
        fetchCollections();
    }, [username, sortBy]);

    const handleCollectionCreated = async (newId: number) => {
        await fetchCollections();
        setSelectedCollectionId(newId);
    };

    const handleCollectionDeleted = async () => {
        setSelectedCollectionId(null);
        await fetchCollections();
    };

    const isOwner = collections[0]?.isOwner;

    return <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: '280px minmax(0, 1fr)' }, gap: 3, alignItems: 'start' }}>
        <Paper variant="outlined" sx={{ p: 2, bgcolor: 'surface.sunken', position: { md: 'sticky' }, top: { md: STICKY_TOP } }}>
            <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1.5 }}>
                <TextField select size="small" label="Sort by" value={sortBy} onChange={e => setSortBy((e.target as HTMLInputElement).value)} sx={{ flexGrow: 1 }}>
                    {SORT_OPTIONS.map(o => <MenuItem key={o.value} value={o.value}>{o.label}</MenuItem>)}
                </TextField>
            </Stack>

            {loading ? (
                <Box role="status" aria-busy="true" aria-label="Loading collections">
                    {Array.from({ length: 3 }, (_, i) => <Skeleton key={i} variant="rounded" height={52} sx={{ mb: 1, borderRadius: '8px' }} />)}
                </Box>
            ) : errorMessage ? (
                <LoadError message={errorMessage} onRetry={() => { setLoading(true); fetchCollections(); }} />
            ) : collections.length === 0 ? (
                <Typography textAlign="center" color="text.secondary" sx={{ py: 2 }}>No collections yet.</Typography>
            ) : (
                <List disablePadding aria-label="Collections">
                    {collections.map(col => {
                        const selected = selectedCollectionId === col.id;
                        return <ListItemButton
                            key={col.id}
                            selected={selected}
                            onClick={() => setSelectedCollectionId(col.id)}
                            sx={{ borderRadius: '10px', mb: 0.5 }}
                        >
                            <ListItemIcon sx={{ minWidth: 36, color: col.isDefault ? 'error.main' : selected ? 'primary.main' : 'text.secondary' }}>
                                {col.isDefault ? <FavoriteIcon fontSize="small" /> : <FolderOutlinedIcon fontSize="small" />}
                            </ListItemIcon>
                            <ListItemText
                                primary={col.name}
                                secondary={`${col.mediaCount} ${col.mediaCount === 1 ? 'title' : 'titles'}`}
                                slotProps={{ primary: { fontWeight: selected ? 700 : 500, noWrap: true } }}
                            />
                            {col.visibilityLevel === 0 && <LockIcon fontSize="small" aria-label="Private" sx={{ color: 'text.disabled', ml: 1 }} />}
                        </ListItemButton>
                    })}
                </List>
            )}

            {isOwner && (
                <Button fullWidth variant="outlined" startIcon={<AddIcon />} onClick={() => setIsCreateDialogOpen(true)} sx={{ mt: 1.5 }}>
                    New collection
                </Button>
            )}
        </Paper>

        <Paper variant="outlined" sx={{ p: { xs: 2, md: 3 }, minHeight: { md: 480 } }}>
            {selectedCollectionId ? (
                <CollectionDetails
                    key={selectedCollectionId}
                    collectionId={selectedCollectionId}
                    onCollectionEdited={fetchCollections}
                    onCollectionDeleted={handleCollectionDeleted}
                    onMediaRemoved={fetchCollections}
                />
            ) : (
                <Box sx={{ display: 'flex', minHeight: 240, justifyContent: 'center', alignItems: 'center', color: 'text.secondary' }}>
                    <Typography>Select a collection to view its contents.</Typography>
                </Box>
            )}
        </Paper>

        <CreateEditCollectionDialog
            open={isCreateDialogOpen}
            onClose={() => setIsCreateDialogOpen(false)}
            onSuccess={handleCollectionCreated}
        />
    </Box>
}
