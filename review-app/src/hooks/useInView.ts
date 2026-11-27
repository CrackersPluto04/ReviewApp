import { useEffect, useState } from 'preact/hooks';
import { RefObject } from 'preact';

/**
 * Tells whether an element is on screen or close to it, and stays `true` once it was: used to start loading
 * the data of a card only when the user can actually see it (a home page row of 15 cards loads its scores as
 * it is scrolled). Browsers without `IntersectionObserver` (and jsdom) report `true` at once, so the content
 * still loads there, just not lazily.
 * @param ref The element to watch.
 * @param rootMargin How far outside the viewport still counts as visible; a generous margin loads the next
 * cards before they scroll into view.
 * @returns Whether the element has been visible.
 */
export function useInView(ref: RefObject<Element>, rootMargin = '200px'): boolean {
    const [inView, setInView] = useState(() => typeof IntersectionObserver === 'undefined');

    useEffect(() => {
        if (inView || !ref.current) return;

        const observer = new IntersectionObserver(entries => {
            if (entries.some(entry => entry.isIntersecting)) {
                setInView(true);
                observer.disconnect();
            }
        }, { rootMargin });

        observer.observe(ref.current);
        return () => observer.disconnect();
    }, [ref, rootMargin, inView]);

    return inView;
}
