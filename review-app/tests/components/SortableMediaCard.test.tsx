import { describe, expect, it, vi } from 'vitest';
import { screen } from '@testing-library/preact';
import { DndContext } from '@dnd-kit/core';
import { SortableContext } from '@dnd-kit/sortable';
import { SortableMediaCard } from '../../src/components/SortableMediaCard';
import { authUser, movie } from '../support/builders';
import { renderWithApp } from '../support/render';
import { serveStats } from '../support/handlers';

describe('SortableMediaCard', () => {
    function renderSortable(isOwner: boolean) {
        serveStats();
        const arrival = movie({ id: 'm1', title: 'Arrival' });
        renderWithApp(
            <DndContext>
                <SortableContext items={['m1']}>
                    <SortableMediaCard media={arrival} collectionId={5} isOwner={isOwner} onRemove={vi.fn()} />
                </SortableContext>
            </DndContext>,
            { user: authUser() },
        );
    }

    it('gives the owner a grabbable, keyboard-reachable drag handle', async () => {
        renderSortable(true);

        const handle = screen.getByRole('button', { name: 'Drag to reorder Arrival' });
        expect(handle).toHaveStyle({ cursor: 'grab' });
        expect(handle).toHaveAttribute('aria-roledescription', 'sortable');
        expect(handle).toHaveAttribute('tabindex', '0');
        // The tile itself stays a link to the title
        expect(screen.getByRole('link', { name: /Arrival/ })).toHaveAttribute('href', expect.stringMatching(/^\/media\/0\//));
        await screen.findByRole('button', { name: 'Remove from Collection' });
    });

    it('has no handle for a visitor', async () => {
        renderSortable(false);

        expect(screen.queryByRole('button', { name: /Drag to reorder/ })).not.toBeInTheDocument();
        await screen.findByRole('button', { name: 'Add to Collection' });
    });
});
