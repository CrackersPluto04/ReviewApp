import { Button } from "@mui/material";
import { useLocation } from "react-router-dom";
import { MediaDto } from "../types/types";
import { reviewService } from "../services/ReviewService";
import { ReviewList } from "./ReviewList";

type MediaReviewsProps = {
    media: MediaDto;
    /** Offered from the empty list ("Rate & review"): the media page switches to its review tab. */
    onReview?: () => void;
};

/**
 * The public reviews of a title on its media page, a {@link ReviewList} with the author leading each card. Clear
 * goes back to the Reviews tab, and the router state that carries the title is passed along on every URL change,
 * otherwise the media page would have to fetch the title again.
 */
export function MediaReviews({ media, onReview }: MediaReviewsProps) {
    const location = useLocation();

    return <ReviewList
        mode="media"
        scope={`${media.mediaType}|${media.externalApiID}`}
        load={params => reviewService.getMediaReviews({ ...params, mediaType: media.mediaType, externalApiId: media.externalApiID })}
        clearParams={{ tab: 'details' }}
        routerState={location.state}
        empty={{
            title: 'No reviews yet',
            description: 'Be the first to share what you think.',
            action: onReview && <Button variant="contained" onClick={onReview}>Rate & review</Button>,
        }}
    />
}
