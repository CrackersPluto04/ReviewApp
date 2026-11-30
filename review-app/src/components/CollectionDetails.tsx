import { useSensors, useSensor, PointerSensor, KeyboardSensor, DragEndEvent, closestCenter, DndContext } from "@dnd-kit/core";
import { sortableKeyboardCoordinates, arrayMove, rectSortingStrategy, SortableContext } from "@dnd-kit/sortable";
import { Alert, Box, Chip, IconButton, Skeleton, Snackbar, Stack, Tooltip, Typography } from "@mui/material";
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import LockIcon from "@mui/icons-material/Lock";
import PublicIcon from "@mui/icons-material/Public";
import GroupIcon from "@mui/icons-material/Group";
import CollectionsBookmarkOutlinedIcon from "@mui/icons-material/CollectionsBookmarkOutlined";
import { useState, useEffect } from "preact/hooks";
import { collectionService } from "../services/CollectionService";
import { CollectionWithMediasDto, CollectionMediaDto, CollectionDto } from "../types/types";
import { formatDay } from "../utils/format";
import { SortableMediaCard } from "./SortableMediaCard";
import { CreateEditCollectionDialog } from "./CreateEditCollectionDialog";
import { EmptyState, LoadError } from "./StatusStates";

const VISIBILITY = [
    { label: 'Private', icon: <LockIcon /> },
    { label: 'Public', icon: <PublicIcon /> },
    { label: 'Followers only', icon: <GroupIcon /> },
];

/**
 * Poster tiles of at least 164 px, as many as fit (a collection has no API page size to divide); two on phones,
 * where 164 px would leave a single column inside the card.
 */
const COLUMNS = { xs: 'repeat(2, minmax(0, 1fr))', sm: 'repeat(auto-fill, minmax(min(100%, 164px), 1fr))' };

type CollectionDetailsProps = {
    collectionId: number;
    /** Called after the collection was edited, so the parent's list can refresh its name and visibility. */
    onCollectionEdited: () => void;
    /** Called after the collection was deleted. */
    onCollectionDeleted: () => void;
    /** Called after a title was removed, so the parent can refresh the item counts. */
    onMediaRemoved: () => void;
}

/**
 * One collection with its titles in the saved order, as a grid of poster tiles. The owner can reorder them by
 * dragging a tile's handle (pointer or keyboard), edit and delete the collection (the default Favourites
 * collection is permanent, so it has no edit or delete buttons) and remove titles; other viewers see it
 * read-only. A drop moves the tile at once and saves the moved title's final index; if saving fails, the tiles go
 * back to the saved order and the error is shown. Drops while a move is being saved are ignored, so a failure
 * never undoes a later move. A failed action is reported in a snackbar and leaves the collection shown. The
 * pointer has to move 5 px before a drag starts.
 */
export function CollectionDetails({ collectionId, onCollectionEdited, onCollectionDeleted, onMediaRemoved }: CollectionDetailsProps) {
    const [data, setData] = useState<CollectionWithMediasDto | null>(null);
    const [mediaItems, setMediaItems] = useState<CollectionMediaDto[]>([]);

    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState('');
    const [attempt, setAttempt] = useState(0);
    const [saving, setSaving] = useState(false);
    // The message stays while the snackbar closes, so the closing toast keeps its text
    const [actionError, setActionError] = useState({ message: '', open: false });
    const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);

    const sensors = useSensors(
        useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
        useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
    );

    useEffect(() => {
        let current = true;

        const fetchDetails = async () => {
            setLoading(true);
            setLoadError('');

            const result = await collectionService.getCollectionWithMedias(collectionId);
            if (!current) return;

            if (result.success) {
                setData(result.data);
                setMediaItems(result.data.mediaItems);
            } else
                setLoadError(result.message);

            setLoading(false);
        };

        fetchDetails();
        return () => { current = false; };
    }, [collectionId, attempt]);

    const showError = (message: string) => setActionError({ message, open: true });

    const handleDragEnd = async ({ active, over }: DragEndEvent) => {
        if (saving || !over || active.id === over.id) return;

        const previous = mediaItems;
        const oldIndex = previous.findIndex(item => item.media.id === active.id);
        const newIndex = previous.findIndex(item => item.media.id === over.id);
        if (oldIndex < 0 || newIndex < 0) return;

        setMediaItems(arrayMove(previous, oldIndex, newIndex));
        setSaving(true);

        const result = await collectionService.reorderMedia(collectionId, previous[oldIndex].dbMediaID, newIndex);
        if (!result.success) {
            setMediaItems(previous);
            showError(result.message);
        }

        setSaving(false);
    };

    const handleCollectionEdited = (updatedColl: CollectionDto) => {
        setData(prevData => prevData ? { ...prevData, collection: updatedColl } : null);
        onCollectionEdited();
    }

    const handleCollectionDelete = async () => {
        if (!globalThis.confirm("Are you sure you want to delete this collection? This cannot be undone.")) return;

        const result = await collectionService.deleteCollection(collectionId);
        if (result.success)
            onCollectionDeleted();
        else
            showError(result.message);
    };

    const handleMediaRemoved = async (mediaType: number, externalApiId: string) => {
        const result = await collectionService.removeMediaFromCollection(collectionId, mediaType, externalApiId);
        if (result.success) {
            setMediaItems(prevItems => prevItems.filter(item => item.media.mediaType !== mediaType || item.media.externalApiID !== externalApiId));
            setData(prevData => prevData ? {
                ...prevData,
                collection: { ...prevData.collection, mediaCount: prevData.collection.mediaCount - 1 }
            } : null);

            onMediaRemoved();
        } else
            showError(result.message);
    }

    if (loading) {
        return <Box role="status" aria-busy="true" aria-label="Loading collection">
            <Skeleton width="40%" height={48} />
            <Skeleton width="30%" sx={{ mb: 3 }} />
            <Box sx={{ display: 'grid', gridTemplateColumns: COLUMNS, gap: 2 }}>
                {Array.from({ length: 4 }, (_, i) => <Skeleton key={i} variant="rounded" sx={{ height: 'auto', aspectRatio: '2 / 3', borderRadius: 3 }} />)}
            </Box>
        </Box>
    }

    if (loadError || !data)
        return <LoadError message={loadError} onRetry={() => setAttempt(n => n + 1)} />;

    const { collection } = data;
    const isOwner = collection.isOwner;
    const visibility = VISIBILITY[collection.visibilityLevel] ?? VISIBILITY[0];
    const count = mediaItems.length;

    return <Box>
        <Stack direction="row" spacing={2} alignItems="flex-start" justifyContent="space-between" sx={{ mb: 3 }}>
            <Box sx={{ minWidth: 0 }}>
                <Typography variant="h4" component="h2" sx={{ overflowWrap: 'anywhere' }}>
                    {collection.name}
                </Typography>

                <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap sx={{ mt: 1, color: 'text.secondary' }}>
                    <Chip size="small" variant="outlined" icon={visibility.icon} label={visibility.label} />
                    <Typography variant="body2">Created {formatDay(collection.createdAt)}</Typography>
                    <Typography variant="body2">·</Typography>
                    <Typography variant="body2">{count} {count === 1 ? 'title' : 'titles'}</Typography>
                </Stack>
            </Box>

            {/* Owner action buttons, Favourites is permanent */}
            {isOwner && !collection.isDefault && (
                <Stack direction="row" spacing={0.5} sx={{ flexShrink: 0 }}>
                    <Tooltip title="Edit collection">
                        <IconButton aria-label="Edit collection" onClick={() => setIsEditDialogOpen(true)}>
                            <EditIcon />
                        </IconButton>
                    </Tooltip>
                    <Tooltip title="Delete collection">
                        <IconButton aria-label="Delete collection" color="error" onClick={handleCollectionDelete}>
                            <DeleteIcon />
                        </IconButton>
                    </Tooltip>
                </Stack>
            )}
        </Stack>

        {count === 0 ? (
            <EmptyState
                icon={CollectionsBookmarkOutlinedIcon}
                title="This collection is empty."
                description={isOwner ? 'Search for movies or music to add them here!' : undefined}
            />
        ) : (
            <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
                <SortableContext items={mediaItems.map(m => m.media.id)} strategy={rectSortingStrategy}>
                    <Box component="ul" aria-label={`Titles in ${collection.name}`} sx={{ display: 'grid', gridTemplateColumns: COLUMNS, gap: { xs: 2, md: 2.5 }, listStyle: 'none', p: 0, m: 0 }}>
                        {mediaItems.map(item => (
                            <li key={item.media.id}>
                                <SortableMediaCard media={item.media} collectionId={collectionId} onRemove={handleMediaRemoved} isOwner={isOwner} />
                            </li>
                        ))}
                    </Box>
                </SortableContext>
            </DndContext>
        )}

        <CreateEditCollectionDialog
            open={isEditDialogOpen}
            onClose={() => setIsEditDialogOpen(false)}
            onSuccess={handleCollectionEdited}
            collection={collection}
        />

        <Snackbar open={actionError.open} autoHideDuration={5000} onClose={() => setActionError(prev => ({ ...prev, open: false }))} anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}>
            <Alert severity="error" variant="filled" onClose={() => setActionError(prev => ({ ...prev, open: false }))}>{actionError.message}</Alert>
        </Snackbar>
    </Box>
}
