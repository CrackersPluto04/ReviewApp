import { describe, expect, it, vi } from 'vitest';
import { screen } from '@testing-library/preact';
import { FormDialog } from '../../src/components/FormDialog';
import { renderWithApp } from '../support/render';
import { stubScreen } from '../support/browser';

function renderForm(props: Partial<Parameters<typeof FormDialog>[0]> = {}) {
    const handlers = { onClose: vi.fn(), onSubmit: vi.fn() };
    const result = renderWithApp(<FormDialog open title="Rename" submitLabel="Save" {...handlers} {...props}><input aria-label="Name" /></FormDialog>);
    return { ...result, ...handlers };
}

const isFullScreen = () => document.querySelector('.MuiDialog-paperFullScreen') !== null;

describe('FormDialog', () => {
    it('submits with Enter and cancels with its button', async () => {
        const { user, onSubmit, onClose } = renderForm();

        await user.type(screen.getByRole('textbox', { name: 'Name' }), 'x{Enter}');
        expect(onSubmit).toHaveBeenCalledTimes(1);

        await user.click(screen.getByRole('button', { name: 'Cancel' }));
        expect(onClose).toHaveBeenCalledTimes(1);
        expect(isFullScreen()).toBe(false);
    });

    it('stays a centred dialog on small screens unless asked otherwise', () => {
        stubScreen('small');
        renderForm();

        expect(isFullScreen()).toBe(false);
        expect(screen.queryByRole('button', { name: 'Close' })).not.toBeInTheDocument();
    });

    it('fills a small screen when asked to, with a close button in its title', async () => {
        stubScreen('small');
        const { user, onClose } = renderForm({ fullScreenOnSmall: true });

        expect(isFullScreen()).toBe(true);
        await user.click(screen.getByRole('button', { name: 'Close' }));
        expect(onClose).toHaveBeenCalledTimes(1);
    });

    it('is not full screen on medium screens', () => {
        stubScreen('medium');
        renderForm({ fullScreenOnSmall: true });

        expect(isFullScreen()).toBe(false);
    });

    it('can\'t be closed from its title while busy', () => {
        stubScreen('small');
        renderForm({ fullScreenOnSmall: true, busy: true });

        expect(screen.getByRole('button', { name: 'Close' })).toBeDisabled();
    });
});
