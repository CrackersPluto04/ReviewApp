import { describe, expect, it } from 'vitest';
import { screen } from '@testing-library/preact';
import { PageContainer } from '../../src/components/PageContainer';
import { authUser } from '../support/builders';
import { renderWithApp } from '../support/render';
import { stubScreen } from '../support/browser';

describe('PageContainer', () => {
    it('wraps the page in the header, the verification banner and the footer', async () => {
        renderWithApp(<PageContainer><p>The page</p></PageContainer>, {
            user: authUser({ isEmailConfirmed: false }),
        });

        expect(screen.getByRole('banner')).toHaveTextContent('THE Review App');
        expect(screen.getByRole('main')).toHaveTextContent('The page');
        expect(await screen.findByText(/Please verify your email address/)).toBeInTheDocument();
        expect(screen.getByText(/All rights reserved/)).toBeInTheDocument();
    });

    it.each(['medium', 'large'] as const)('has the main navigation in the header on %s screens', screenClass => {
        stubScreen(screenClass);
        renderWithApp(<PageContainer><p>The page</p></PageContainer>, { user: null });

        const navigations = screen.getAllByRole('navigation', { name: 'Main' });
        expect(navigations).toHaveLength(1);
        expect(screen.getByRole('banner')).toContainElement(navigations[0]);
    });

    it('moves the main navigation to the bottom bar on small screens', () => {
        stubScreen('small');
        renderWithApp(<PageContainer><p>The page</p></PageContainer>, { user: null });

        const navigation = screen.getByRole('navigation', { name: 'Main' });
        expect(screen.getByRole('banner')).not.toContainElement(navigation);
        expect(navigation).toHaveTextContent('Music');
    });
});
