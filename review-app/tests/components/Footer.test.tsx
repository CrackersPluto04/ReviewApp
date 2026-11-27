import { describe, expect, it } from 'vitest';
import { screen } from '@testing-library/preact';
import { Footer } from '../../src/components/Footer';
import { renderWithApp, useFakeTimers } from '../support/render';

describe('Footer', () => {
    it('shows the current year', () => {
        useFakeTimers('2031-06-15T12:00:00Z');
        renderWithApp(<Footer />);

        expect(screen.getByText('© 2031 THE Review App. All rights reserved.')).toBeInTheDocument();
    });

    it('links the main sections', () => {
        renderWithApp(<Footer />);

        expect(screen.getByRole('link', { name: 'Movies' })).toHaveAttribute('href', '/discover?type=movie');
        expect(screen.getByRole('link', { name: 'Series' })).toHaveAttribute('href', '/discover?type=series');
        expect(screen.getByRole('link', { name: 'Music' })).toHaveAttribute('href', '/discover/music');
        expect(screen.getByRole('link', { name: 'Premium' })).toHaveAttribute('href', '/premium');
    });
});
