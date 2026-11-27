import { describe, expect, it, vi } from 'vitest';
import { fireEvent, screen } from '@testing-library/preact';
import { Poster } from '../../src/components/Poster';
import { renderWithApp } from '../support/render';

describe('Poster', () => {
    it('shows the artwork with the title as its text', () => {
        renderWithApp(<Poster src="https://img.example/arrival.jpg" alt="Arrival" mediaType={0} />);

        expect(screen.getByRole('img', { name: 'Arrival' })).toHaveAttribute('src', 'https://img.example/arrival.jpg');
    });

    it.each([
        [0, 'MovieOutlinedIcon'],
        [1, 'LiveTvOutlinedIcon'],
        [2, 'MusicNoteOutlinedIcon'],
    ])('shows a placeholder with the icon of media type %s when there is no artwork', (mediaType, icon) => {
        renderWithApp(<Poster src={null} alt="Untitled" mediaType={mediaType} />);

        expect(screen.getByRole('img', { name: 'Untitled' })).not.toHaveAttribute('src');
        expect(screen.getByTestId(icon)).toBeInTheDocument();
    });

    it('falls back to the placeholder when the image fails to load', () => {
        renderWithApp(<Poster src="https://img.example/broken.jpg" alt="Arrival" mediaType={0} />);

        fireEvent.error(screen.getByRole('img', { name: 'Arrival' }));

        expect(screen.getByRole('img', { name: 'Arrival' })).not.toHaveAttribute('src');
        expect(screen.getByTestId('MovieOutlinedIcon')).toBeInTheDocument();
    });

    it('reports clicks on the image and on the placeholder', () => {
        const onClick = vi.fn();
        const { rerender } = renderWithApp(<Poster src="https://img.example/arrival.jpg" alt="Arrival" mediaType={0} onClick={onClick} />);
        fireEvent.click(screen.getByRole('img', { name: 'Arrival' }));

        rerender(<Poster alt="Arrival" mediaType={0} onClick={onClick} />);
        fireEvent.click(screen.getByRole('img', { name: 'Arrival' }));

        expect(onClick).toHaveBeenCalledTimes(2);
    });
});
