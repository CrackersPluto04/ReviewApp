import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/preact';
import { countReviewFilters, ReviewFilter } from '../../src/components/ReviewFilter';
import { setupUser } from '../support/render';

const defaults = { sortBy: 'created_desc', scoreRange: [1, 10], hasWrittenText: false };

const sortSelect = () => screen.getByRole('combobox', { name: /^Sort by/ });

function renderFilter(props: Partial<Parameters<typeof ReviewFilter>[0]> = {}) {
    const handlers = { handleApply: vi.fn(), handleClear: vi.fn() };
    const result = render(<ReviewFilter filters={defaults} {...handlers} {...props} />);
    return { ...handlers, ...result, user: setupUser() };
}

describe('ReviewFilter', () => {
    it('starts from the given filters', () => {
        renderFilter({ filters: { sortBy: 'score_asc', scoreRange: [2.5, 8], hasWrittenText: true } });

        expect(sortSelect()).toHaveTextContent('Lowest score');
        expect(screen.getByText('Score range: 2.5 - 8')).toBeInTheDocument();
        expect(screen.getByRole('switch', { name: 'Only written reviews' })).toBeChecked();
    });

    it('applies the drafted filters only on Apply', async () => {
        const { user, handleApply } = renderFilter();

        await user.click(sortSelect());
        await user.click(screen.getByRole('option', { name: 'Recently updated' }));
        screen.getByRole('slider', { name: 'Highest score' }).focus();
        await user.keyboard('{ArrowLeft}');
        await user.click(screen.getByRole('switch', { name: 'Only written reviews' }));
        expect(handleApply).not.toHaveBeenCalled();

        await user.click(screen.getByRole('button', { name: 'Apply' }));

        expect(handleApply).toHaveBeenCalledWith({ sortBy: 'updated_desc', scoreRange: [1, 9.5], hasWrittenText: true });
    });

    it('offers every sort', async () => {
        const { user } = renderFilter();

        await user.click(sortSelect());

        expect(screen.getAllByRole('option').map(o => o.textContent)).toEqual([
            'Newest first', 'Oldest first', 'Recently updated', 'Least recently updated', 'Highest score', 'Lowest score',
        ]);
    });

    it('clears back to the defaults', async () => {
        const { user, handleClear } = renderFilter({ filters: { sortBy: 'score_asc', scoreRange: [3, 7], hasWrittenText: true } });

        await user.click(screen.getByRole('button', { name: 'Clear' }));

        expect(handleClear).toHaveBeenCalled();
        expect(screen.getByText('Score range: 1 - 10')).toBeInTheDocument();
        expect(screen.getByRole('switch', { name: 'Only written reviews' })).not.toBeChecked();
        expect(sortSelect()).toHaveTextContent('Newest first');
    });

    it('follows new applied filters, replacing the draft', async () => {
        const { user, rerender, handleApply, handleClear } = renderFilter();
        await user.click(screen.getByRole('switch', { name: 'Only written reviews' }));

        rerender(<ReviewFilter filters={{ sortBy: 'score_desc', scoreRange: [5, 10], hasWrittenText: false }} handleApply={handleApply} handleClear={handleClear} />);

        expect(await screen.findByText('Score range: 5 - 10')).toBeInTheDocument();
        expect(screen.getByRole('switch', { name: 'Only written reviews' })).not.toBeChecked();
        expect(sortSelect()).toHaveTextContent('Highest score');
    });

    it('disables both buttons when told to', () => {
        renderFilter({ disabled: true });

        expect(screen.getByRole('button', { name: 'Apply' })).toBeDisabled();
        expect(screen.getByRole('button', { name: 'Clear' })).toBeDisabled();
    });

    it.each([
        ['nothing for the defaults', defaults, 0],
        ['another sort order', { ...defaults, sortBy: 'score_desc' }, 1],
        ['a narrowed score range once, whichever end moved', { ...defaults, scoreRange: [3, 8.5] }, 1],
        ['everything', { sortBy: 'created_asc', scoreRange: [1, 9], hasWrittenText: true }, 3],
    ])('counts %s as active filters', (_, filters, count) => {
        expect(countReviewFilters(filters)).toBe(count);
    });
});
