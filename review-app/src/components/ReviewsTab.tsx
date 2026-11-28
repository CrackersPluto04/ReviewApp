import { Button } from "@mui/material";
import { Link as RouterLink, useParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { userService } from "../services/UserService";
import { ReviewList } from "./ReviewList";

/**
 * The reviews tab of a profile (`/profile/:username/reviews`): the user's reviews that the viewer may see, a
 * {@link ReviewList} with the title leading each card. The owner sees the visibility of each review and can edit
 * or delete it; a deleted review is dropped from the list without a reload.
 */
export function ReviewsTab() {
    const { username = '' } = useParams();
    const { user } = useAuth();
    const isOwner = user?.username === username;

    return <ReviewList
        mode="profile"
        scope={username}
        load={params => userService.getUserReviews(username, params)}
        // The cards offer delete only on reviews the API marks as the viewer's own
        canDelete
        empty={isOwner ? {
            title: 'You haven\'t reviewed anything yet',
            description: 'Find a movie, series or album you have an opinion about.',
            action: <Button variant="contained" component={RouterLink} to="/discover?type=movie">Find something to review</Button>,
        } : {
            title: 'No reviews yet',
            description: `${username} hasn't shared any reviews you can see.`,
        }}
    />
}
