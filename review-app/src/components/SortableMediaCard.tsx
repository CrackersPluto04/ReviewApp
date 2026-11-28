import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Box, IconButton } from "@mui/material";
import { alpha } from "@mui/material/styles";
import DragIndicatorIcon from "@mui/icons-material/DragIndicator";
import { MediaDto } from "../types/types";
import { MediaCard } from "./MediaCard";

type SortableMediaCardProps = {
    media: MediaDto;
    collectionId?: number;
    onRemove?: (mediaType: number, externalApiId: string) => void;
    /** Only the owner gets the drag handle and the remove button. */
    isOwner: boolean;
}

/**
 * A collection's poster tile that the owner can move (dnd-kit). The drag starts only from the handle in the
 * tile's corner (pointer or keyboard: focus it, Space, the arrow keys, Space), so the tile itself stays a plain
 * link to the title and a click never turns into a drag. The tile being moved is lifted and faded. The sortable
 * id is the media's `id`, the key unique across media types.
 */
export function SortableMediaCard({ media, collectionId, onRemove, isOwner }: SortableMediaCardProps) {
    const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({
        id: media.id,
        disabled: !isOwner
    });

    return <Box
        ref={setNodeRef}
        style={{ transform: CSS.Transform.toString(transform), transition }}
        sx={{ position: 'relative', height: '100%', zIndex: isDragging ? 2 : 'auto', opacity: isDragging ? 0.55 : 1, '& .MuiCard-root': isDragging ? { boxShadow: 12 } : {} }}
    >
        <MediaCard media={media} collectionId={collectionId} onRemove={onRemove} isOwner={isOwner} variant="poster" />

        {isOwner && (
            <IconButton
                ref={setActivatorNodeRef}
                {...(attributes as any)}
                {...(listeners as any)}
                aria-label={`Drag to reorder ${media.title}`}
                size="small"
                sx={theme => ({
                    position: 'absolute', top: 8, left: 8,
                    cursor: isDragging ? 'grabbing' : 'grab', touchAction: 'none',
                    bgcolor: alpha(theme.palette.surface.paper, 0.85), backdropFilter: 'blur(4px)',
                    '&:hover': { bgcolor: theme.palette.surface.paper },
                })}
            >
                <DragIndicatorIcon fontSize="small" />
            </IconButton>
        )}
    </Box>
}
