import { Box, IconButton } from '@mui/material';
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import { ComponentChildren, toChildArray } from 'preact';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';

/** A pointer that moved at most this many pixels was a click, not a drag. */
const DRAG_THRESHOLD = 6;

export type SlidingRowProps = {
    /** What the row lists, e.g. "Popular movies": the region's name and part of the buttons' names. */
    label: string;
    /** The width of each item, any `sx` width value (responsive objects too). */
    itemWidth: string | number | Record<string, string | number>;
    children: ComponentChildren;
};

type Edges = { overflows: boolean; canPrev: boolean; canNext: boolean };

const prefersReducedMotion = () =>
    typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * A horizontal row of items that can be dragged with a mouse, swiped on touch screens, scrolled with a trackpad
 * or Shift + wheel, and stepped with previous / next buttons. It is native horizontal scrolling with snap
 * points, so touch, trackpad and keyboard focus (which scrolls the focused item into view) need no code; only
 * dragging with a mouse is added on top.
 *
 * A drag never opens an item: once the pointer moved past a few pixels, the click that ends the drag is
 * swallowed before it reaches the item. A plain vertical wheel is left alone, so the page still scrolls. The
 * buttons and the edge fades appear only when the items overflow, a button is disabled at its end, and
 * touch-first devices (a coarse pointer) hide the buttons. Under `prefers-reduced-motion` the buttons jump instead of animating.
 */
export function SlidingRow({ label, itemWidth, children }: SlidingRowProps) {
    const scroller = useRef<HTMLDivElement>(null);
    const [edges, setEdges] = useState<Edges>({ overflows: false, canPrev: false, canNext: false });
    const drag = useRef({ moved: false, startX: 0, startScroll: 0 });

    const measure = useCallback(() => {
        const el = scroller.current;
        if (!el) return;
        // One pixel of slack: scroll positions are fractional on zoomed or high-DPI screens
        const next: Edges = {
            overflows: el.scrollWidth > el.clientWidth + 1,
            canPrev: el.scrollLeft > 1,
            canNext: el.scrollLeft + el.clientWidth < el.scrollWidth - 1,
        };
        setEdges(prev => prev.overflows === next.overflows && prev.canPrev === next.canPrev && prev.canNext === next.canNext ? prev : next);
    }, []);

    // The items can change (loading, a retry), so the edges are measured after every render
    useLayoutEffect(measure);

    useEffect(() => {
        const el = scroller.current;
        if (!el || typeof ResizeObserver === 'undefined') return;
        const observer = new ResizeObserver(measure);
        observer.observe(el);
        return () => observer.disconnect();
    }, [measure]);

    const step = (direction: 1 | -1) => {
        const el = scroller.current;
        if (!el) return;
        el.scrollBy({ left: direction * el.clientWidth * 0.9, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
    };

    const onPointerDown = (e: PointerEvent) => {
        const el = scroller.current;
        // Touch and pen already scroll natively; only the mouse gets dragging
        if (!el || e.pointerType !== 'mouse' || e.button !== 0) return;

        drag.current = { moved: false, startX: e.clientX, startScroll: el.scrollLeft };

        const onMove = (move: PointerEvent) => {
            const state = drag.current;
            const dx = move.clientX - state.startX;
            if (!state.moved && Math.abs(dx) <= DRAG_THRESHOLD) return;
            if (!state.moved) {
                state.moved = true;
                // Snapping would fight every scrollLeft change of the drag; it is restored on release
                el.style.scrollSnapType = 'none';
                el.style.cursor = 'grabbing';
            }
            el.scrollLeft = state.startScroll - dx;
        };

        const onUp = () => {
            window.removeEventListener('pointermove', onMove);
            window.removeEventListener('pointerup', onUp);
            el.style.scrollSnapType = '';
            el.style.cursor = '';
            // The click that ends a drag arrives right after this; a drag released outside the row gets none,
            // so the flag must not outlive this event and swallow the next real click
            if (drag.current.moved) setTimeout(() => { drag.current.moved = false; }, 0);
        };

        window.addEventListener('pointermove', onMove);
        window.addEventListener('pointerup', onUp);
    };

    // Capture phase, so the item under the pointer never sees the click that ends a drag
    const onClickCapture = (e: MouseEvent) => {
        if (!drag.current.moved) return;
        drag.current.moved = false;
        e.preventDefault();
        e.stopPropagation();
    };

    // Each edge fades out only while there is more to scroll to on that side
    const mask = edges.overflows
        ? `linear-gradient(to right, ${edges.canPrev ? 'transparent' : 'black'}, black 48px, black calc(100% - 48px), ${edges.canNext ? 'transparent' : 'black'})`
        : undefined;

    const navButton = {
        display: edges.overflows ? 'inline-flex' : 'none',
        // Touch-first screens swipe; the buttons would only cover the cards there (mouse users keep them everywhere)
        '@media (pointer: coarse)': { display: 'none' },
        position: 'absolute', top: '40%', transform: 'translateY(-50%)', zIndex: 1,
        bgcolor: 'background.paper', boxShadow: 2,
        '&:hover': { bgcolor: 'background.paper' },
        '&.Mui-disabled': { opacity: 0, bgcolor: 'background.paper' },
    } as const;

    return <Box component="section" aria-label={label} sx={{ position: 'relative' }}>
        <Box
            ref={scroller}
            data-testid="sliding-row"
            onScroll={measure}
            onPointerDown={onPointerDown}
            onClickCapture={onClickCapture}
            // Images and links would otherwise start the browser's own drag and drop
            onDragStart={(e: DragEvent) => e.preventDefault()}
            sx={{
                display: 'flex', gap: 2, overflowX: 'auto', overflowY: 'hidden',
                py: 1.5, px: 0.5,
                scrollSnapType: 'x mandatory', scrollPaddingInline: '4px',
                // A sideways trackpad swipe at the end of the row must not become the browser's back gesture
                overscrollBehaviorX: 'contain',
                scrollbarWidth: 'none', '&::-webkit-scrollbar': { display: 'none' },
                cursor: edges.overflows ? 'grab' : 'auto',
                maskImage: mask, WebkitMaskImage: mask,
            }}
        >
            {toChildArray(children).map((child, i) => (
                <Box key={(child as any)?.key ?? i} sx={{ flex: '0 0 auto', width: itemWidth, scrollSnapAlign: 'start' }}>
                    {child}
                </Box>
            ))}
        </Box>

        <IconButton aria-label={`Scroll ${label} back`} disabled={!edges.canPrev} onClick={() => step(-1)} sx={{ ...navButton, left: -20 }}>
            <ChevronLeftIcon />
        </IconButton>

        <IconButton aria-label={`Scroll ${label} forward`} disabled={!edges.canNext} onClick={() => step(1)} sx={{ ...navButton, right: -20 }}>
            <ChevronRightIcon />
        </IconButton>
    </Box>
}
