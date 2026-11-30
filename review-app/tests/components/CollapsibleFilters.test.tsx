import { describe, expect, it, vi } from 'vitest';
import { screen, waitFor } from '@testing-library/preact';
import { CollapsibleFilters } from '../../src/components/CollapsibleFilters';
import { FilterPanel, NumberField } from '../../src/components/FilterPanel';
import { renderWithApp } from '../support/render';
import { stubScreen } from '../support/browser';

function renderFilters(activeCount = 0) {
    const handlers = { onApply: vi.fn(), onClear: vi.fn() };
    const result = renderWithApp(
        <CollapsibleFilters activeCount={activeCount}>
            <FilterPanel {...handlers}>
                <NumberField label="Year" value="" onChange={() => {}} />
            </FilterPanel>
        </CollapsibleFilters>,
    );
    return { ...result, ...handlers };
}

describe('CollapsibleFilters', () => {
    it('shows the panel as it is on large screens', () => {
        renderFilters(2);

        expect(screen.getByRole('form', { name: 'Filters' })).toBeVisible();
        expect(screen.getByLabelText('Year')).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: /^Filters/ })).not.toBeInTheDocument();
    });

    describe('on medium screens', () => {
        it('hides the filters behind a toggle while none is active', async () => {
            stubScreen('medium');
            const { user } = renderFilters();

            const toggle = screen.getByRole('button', { name: 'Filters' });
            expect(toggle).toHaveAttribute('aria-expanded', 'false');

            await user.click(toggle);

            expect(toggle).toHaveAttribute('aria-expanded', 'true');
            expect(screen.getByLabelText('Year')).toBeVisible();
        });

        it('starts open with the active count when a filter is set', () => {
            stubScreen('medium');
            renderFilters(3);

            expect(screen.getByRole('button', { name: 'Filters, 3 active' })).toHaveAttribute('aria-expanded', 'true');
        });
    });

    describe('on small screens', () => {
        it('opens the filters in a sheet and closes it after applying', async () => {
            stubScreen('small');
            const { user, onApply } = renderFilters(1);
            expect(screen.queryByLabelText('Year')).not.toBeInTheDocument();

            await user.click(screen.getByRole('button', { name: 'Filters, 1 active' }));
            expect(screen.getByRole('dialog', { name: 'Filters' })).toBeInTheDocument();

            await user.type(screen.getByLabelText('Year'), '{Enter}');

            expect(onApply).toHaveBeenCalledTimes(1);
            await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Filters' })).not.toBeInTheDocument());
        });

        it('closes the sheet after clearing', async () => {
            stubScreen('small');
            const { user, onClear } = renderFilters();

            await user.click(screen.getByRole('button', { name: 'Filters' }));
            await user.click(screen.getByRole('button', { name: 'Clear' }));

            expect(onClear).toHaveBeenCalledTimes(1);
            await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
        });

        it('closes the sheet with its close button, applying nothing', async () => {
            stubScreen('small');
            const { user, onApply, onClear } = renderFilters();

            await user.click(screen.getByRole('button', { name: 'Filters' }));
            await user.click(screen.getByRole('button', { name: 'Close filters' }));

            await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
            expect(onApply).not.toHaveBeenCalled();
            expect(onClear).not.toHaveBeenCalled();
        });
    });
});
