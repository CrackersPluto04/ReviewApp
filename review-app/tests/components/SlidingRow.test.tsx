import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, screen } from '@testing-library/preact';
import { SlidingRow } from '../../src/components/SlidingRow';
import { renderWithApp } from '../support/render';

/**
 * jsdom has no layout, so the row's scroll geometry is defined by hand: `scrollWidth` wider than `clientWidth`
 * means the items overflow, and `scrollLeft` is where the row is.
 */
function layOut(el: HTMLElement, { scrollWidth, clientWidth, scrollLeft = 0 }: { scrollWidth: number; clientWidth: number; scrollLeft?: number }) {
    let left = scrollLeft;
    Object.defineProperty(el, 'scrollWidth', { configurable: true, get: () => scrollWidth });
    Object.defineProperty(el, 'clientWidth', { configurable: true, get: () => clientWidth });
    Object.defineProperty(el, 'scrollLeft', { configurable: true, get: () => left, set: (v: number) => { left = v; } });
    el.scrollBy = vi.fn() as any;
    fireEvent.scroll(el);
}

function renderRow(onOpen = vi.fn(), count = 10) {
    const result = renderWithApp(
        <SlidingRow label="Popular movies" itemWidth={160}>
            {Array.from({ length: count }, (_, i) => <button key={i} onClick={() => onOpen(i)}>Card {i}</button>)}
        </SlidingRow>
    );
    return { ...result, row: screen.getByTestId('sliding-row'), onOpen };
}

const back = () => screen.getByRole('button', { name: 'Scroll Popular movies back' });
const forward = () => screen.getByRole('button', { name: 'Scroll Popular movies forward' });

describe('SlidingRow', () => {
    afterEach(() => vi.restoreAllMocks());

    it('is a region named after its content', () => {
        renderRow();

        expect(screen.getByRole('region', { name: 'Popular movies' })).toBeInTheDocument();
        expect(screen.getAllByRole('button', { name: /Card/ })).toHaveLength(10);
    });

    it('has no buttons when everything fits', () => {
        const { row } = renderRow();
        layOut(row, { scrollWidth: 800, clientWidth: 800 });

        expect(screen.queryByRole('button', { name: /Scroll Popular movies/ })).not.toBeInTheDocument();
    });

    it('can only go forward at the start and only back at the end', () => {
        const { row } = renderRow();

        layOut(row, { scrollWidth: 2000, clientWidth: 800 });
        expect(back()).toBeDisabled();
        expect(forward()).toBeEnabled();

        layOut(row, { scrollWidth: 2000, clientWidth: 800, scrollLeft: 1200 });
        expect(back()).toBeEnabled();
        expect(forward()).toBeDisabled();
    });

    it('steps about one visible width per button press', async () => {
        const { row, user } = renderRow();
        layOut(row, { scrollWidth: 2000, clientWidth: 800, scrollLeft: 400 });

        await user.click(forward());
        expect(row.scrollBy).toHaveBeenLastCalledWith({ left: 720, behavior: 'smooth' });

        await user.click(back());
        expect(row.scrollBy).toHaveBeenLastCalledWith({ left: -720, behavior: 'smooth' });
    });

    it('jumps instead of animating under reduced motion', async () => {
        vi.stubGlobal('matchMedia', (query: string) => ({ matches: query.includes('reduce'), addEventListener() {}, removeEventListener() {} }));
        const { row, user } = renderRow();
        layOut(row, { scrollWidth: 2000, clientWidth: 800 });

        await user.click(forward());

        expect(row.scrollBy).toHaveBeenLastCalledWith({ left: 720, behavior: 'auto' });
        vi.unstubAllGlobals();
    });

    it('opens an item on a plain click', async () => {
        const { user, onOpen } = renderRow();

        await user.click(screen.getByRole('button', { name: 'Card 3' }));

        expect(onOpen).toHaveBeenCalledWith(3);
    });

    it('drags with the mouse without opening the item under the pointer', async () => {
        const { row, user, onOpen } = renderRow();
        layOut(row, { scrollWidth: 2000, clientWidth: 800, scrollLeft: 300 });
        const card = screen.getByRole('button', { name: 'Card 3' });

        await user.pointer([
            { keys: '[MouseLeft>]', target: card, coords: { clientX: 500, clientY: 50 } },
            { target: card, coords: { clientX: 450, clientY: 50 } },
            { target: card, coords: { clientX: 400, clientY: 50 } },
            { keys: '[/MouseLeft]', target: card, coords: { clientX: 400, clientY: 50 } },
        ]);

        expect(row.scrollLeft).toBe(400);
        expect(onOpen).not.toHaveBeenCalled();

        // The next real click goes through again
        await act(() => new Promise(resolve => setTimeout(resolve, 10)));
        await user.click(card);
        expect(onOpen).toHaveBeenCalledWith(3);
    });

    it('counts a tiny movement as a click', async () => {
        const { row, user, onOpen } = renderRow();
        layOut(row, { scrollWidth: 2000, clientWidth: 800 });
        const card = screen.getByRole('button', { name: 'Card 1' });

        await user.pointer([
            { keys: '[MouseLeft>]', target: card, coords: { clientX: 500, clientY: 50 } },
            { target: card, coords: { clientX: 503, clientY: 50 } },
            { keys: '[/MouseLeft]', target: card, coords: { clientX: 503, clientY: 50 } },
        ]);

        expect(onOpen).toHaveBeenCalledWith(1);
    });
});
