import { Box, SxProps, Theme } from '@mui/material';
import MovieOutlinedIcon from '@mui/icons-material/MovieOutlined';
import LiveTvOutlinedIcon from '@mui/icons-material/LiveTvOutlined';
import MusicNoteOutlinedIcon from '@mui/icons-material/MusicNoteOutlined';
import { useEffect, useState } from 'preact/hooks';

type PosterProps = {
    /** The image URL; missing for titles the source has no artwork for. */
    src?: string | null;
    /** The title, the image's alternative text. */
    alt: string;
    /** 0 = movie, 1 = series, 2 = music: picks the placeholder's icon. */
    mediaType: number;
    /** Size and shape (width, height or aspect ratio, radius), applied to the image and the placeholder alike. */
    sx?: SxProps<Theme>;
    onClick?: () => void;
};

const ICONS = [MovieOutlinedIcon, LiveTvOutlinedIcon, MusicNoteOutlinedIcon];

/**
 * A title's poster or album cover. Without artwork, or when the image fails to load, it shows a placeholder in
 * the theme's surface tone with an icon of the media type instead of an external placeholder image, so nothing
 * is requested from a third party and the placeholder matches both themes. The placeholder keeps the `img` role
 * and the title as its name.
 */
export function Poster({ src, alt, mediaType, sx, onClick }: PosterProps) {
    const [failed, setFailed] = useState(false);

    // A new URL deserves a new attempt
    useEffect(() => setFailed(false), [src]);

    const outer = Array.isArray(sx) ? sx : [sx];
    // The placeholder tone also shows behind an image that is still loading
    const base = { display: 'block', objectFit: 'cover', bgcolor: 'surface.sand', cursor: onClick ? 'pointer' : undefined } as const;

    if (!src || failed) {
        const Icon = ICONS[mediaType] ?? MovieOutlinedIcon;
        return <Box
            role="img"
            aria-label={alt}
            onClick={onClick}
            sx={[base, { display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'text.disabled' }, ...outer]}
        >
            <Icon sx={{ fontSize: 40 }} />
        </Box>
    }

    return <Box component="img" src={src} alt={alt} draggable={false} loading="lazy" onClick={onClick} onError={() => setFailed(true)} sx={[base, ...outer]} />
}
