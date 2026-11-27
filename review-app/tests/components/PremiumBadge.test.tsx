import { describe, expect, it } from 'vitest';
import { screen } from '@testing-library/preact';
import { PremiumBadge } from '../../src/components/PremiumBadge';
import { renderWithApp } from '../support/render';

describe('PremiumBadge', () => {
    it('is a labelled Premium chip', () => {
        renderWithApp(<PremiumBadge />);
        expect(screen.getByLabelText('Premium member')).toHaveTextContent('Premium');
    });
});
