import { Box, Button, Chip, List, ListItemButton, ListItemIcon, ListItemText, MenuItem, Paper, Skeleton, Stack, TextField, Typography } from "@mui/material";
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
import { STICKY_TOP, useScreenClass } from "../theme/layout";

const SORT_OPTIONS = [
    { value: 'createdAt_desc', label: 'Newest first' },
    { value: 'createdAt_asc', label: 'Oldest first' },
    { value: 'name_asc', label: 'Name (A-Z)' },
    { value: 'name_desc', label: 'Name (Z-A)' },
];

/**
 * The collections tab of a profile (`/profile/:username/collections`): the user's collections that the viewer may
 * see, with the selected collection's contents beside them on large screens; on smaller ones the collections are a
 * scrollable row of chips (name and title count) above the contents. A load keeps the selection while it is one
 * of the listed collections and otherwise selects the first one, so moving to another user's profile never shows
 * the previous user's collection. The owner gets a button to create a collection; the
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
    const compact = useScreenClass() !== 'large';

    const sortField = <TextField select size="small" label="Sort by" value={sortBy} onChange={e => setSortBy((e.target as HTMLInputElement).value)} sx={{ flexGrow: 1, minWidth: 0 }}>
        {SORT_OPTIONS.map(o => <MenuItem key={o.value} value={o.value}>{o.label}</MenuItem>)}
    </TextField>;

    const newButton = isOwner && (
        <Button fullWidth={!compact} variant="outlined" startIcon={<AddIcon />} onClick={() => setIsCreateDialogOpen(true)} sx={compact ? { flexShrink: 0 } : { mt: 1.5 }}>
            New collection
        </Button>
    );

    const status = loading ? (
        <Box role="status" aria-busy="true" aria-label="Loading collections" sx={compact ? { display: 'flex', gap: 1 } : undefined}>
            {Array.from({ length: 3 }, (_, i) => compact
                ? <Skeleton key={i} variant="rounded" width={140} height={40} sx={{ borderRadius: 999 }} />
                : <Skeleton key={i} variant="rounded" height={52} sx={{ mb: 1, borderRadius: '8px' }} />)}
        </Box>
    ) : errorMessage ? (
        <LoadError message={errorMessage} onRetry={() => { setLoading(true); fetchCollections(); }} />
    ) : collections.length === 0 ? (
        <Typography textAlign="center" color="text.secondary" sx={{ py: 2 }}>No collections yet.</Typography>
    ) : null;

    const icon = (col: CollectionDto) => col.isDefault ? <FavoriteIcon fontSize="small" /> : <FolderOutlinedIcon fontSize="small" />;
    const titles = (col: CollectionDto) => `${col.mediaCount} ${col.mediaCount === 1 ? 'title' : 'titles'}`;

    return <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', lg: '280px minmax(0, 1fr)' }, gap: 3, alignItems: 'start' }}>
        {compact ? (
            // Medium and small screens: the sort, New and a scrollable row of chips above the selected collection
            <Box sx={{ minWidth: 0 }}>
                <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1.5, maxWidth: 520 }}>
                    {sortField}
                    {newButton}
                </Stack>
                {status ?? (
                    <Box role="group" aria-label="Collections" sx={{ display: 'flex', gap: 1, overflowX: 'auto', scrollbarWidth: 'none', py: 0.5, mx: -0.5, px: 0.5, '&::-webkit-scrollbar': { display: 'none' } }}>
                        {collections.map(col => {
                            const selected = selectedCollectionId === col.id;
                            return <Chip
                                key={col.id}
                                clickable
                                aria-pressed={selected}
                                icon={icon(col)}
                                label={<>{col.name} · {titles(col)}{col.visibilityLevel === 0 && <LockIcon aria-label="Private" sx={{ fontSize: 16, ml: 0.75, verticalAlign: 'text-bottom' }} />}</>}
                                color={selected ? 'primary' : 'default'}
                                variant={selected ? 'filled' : 'outlined'}
                                onClick={() => setSelectedCollectionId(col.id)}
                                sx={{ flexShrink: 0, height: 40, maxWidth: 260, '& .MuiChip-icon': { color: col.isDefault && !selected ? 'error.main' : 'inherit' } }}
                            />
                        })}
                    </Box>
                )}
            </Box>
        ) : (
            <Paper variant="outlined" sx={{ p: 2, bgcolor: 'surface.sunken', position: 'sticky', top: STICKY_TOP }}>
                <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1.5 }}>
                    {sortField}
                </Stack>

                {status ?? (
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
                                    {icon(col)}
                                </ListItemIcon>
                                <ListItemText
                                    primary={col.name}
                                    secondary={titles(col)}
                                    slotProps={{ primary: { fontWeight: selected ? 700 : 500, noWrap: true } }}
                                />
                                {col.visibilityLevel === 0 && <LockIcon fontSize="small" aria-label="Private" sx={{ color: 'text.disabled', ml: 1 }} />}
                            </ListItemButton>
                        })}
                    </List>
                )}

                {newButton}
            </Paper>
        )}

        <Paper variant="outlined" sx={{ p: { xs: 2, md: 3 }, minHeight: { lg: 480 } }}>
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
