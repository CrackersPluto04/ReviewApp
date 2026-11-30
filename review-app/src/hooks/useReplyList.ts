import { useRef, useState } from "preact/hooks";
import { ReplyDto } from "../types/types";
import { reviewReplyService } from "../services/ReviewReplyService";

const PAGE_SIZE = 10;

const MALFORMED_PAGE = 'Something went wrong while getting the replies.';

// Keeps replies ordered oldest first (IDs grow over time) and drops duplicates (a locally added reply can come back in a later page)
function mergeReplies(current: ReplyDto[], incoming: ReplyDto[]) {
    const byId = new Map<number, ReplyDto>();
    [...current, ...incoming].forEach(r => byId.set(r.id, r));
    return [...byId.values()].sort((a, b) => a.id - b.id);
}

/** The list of one thread; `key` names the thread (review + parent reply) the rest belongs to. */
interface ListState {
    key: string;
    replies: ReplyDto[];
    cursor: number | undefined;
    hasMore: boolean;
    loaded: boolean;
    loading: boolean;
    errorMessage: string;
}

const freshState = (key: string, initial?: ReplyDto[]): ListState =>
    ({ key, replies: initial ?? [], cursor: undefined, hasMore: false, loaded: false, loading: false, errorMessage: '' });

/**
 * "Load more" list of the direct replies of a review or of a layer-2 reply. Counts and placeholders are updated
 * locally after a create or delete instead of refetching, hence the mutators.
 *
 * Paging uses the last ID received from the server, not the last ID in the list, so replies added locally
 * don't make the next page skip older ones.
 *
 * The state belongs to one thread: when `reviewId` or `parentReplyId` changes, the list starts over (seeded with
 * `initial` again) and the answer of a request made for the previous thread is dropped.
 *
 * @param reviewId The review the thread belongs to.
 * @param parentReplyId Omit for the review's direct replies (layer 2); the layer-2 reply's ID for its children (layer 3).
 * @param initial Seeds the list, e.g. a reply opened from a notification; later pages are merged around it.
 * @returns The list state and its actions:
 * - `replies`: the loaded replies, oldest first.
 * - `hasMore`: whether the server has another page; `false` until the first `loadMore` finished.
 * - `loaded`: whether at least one page was fetched. A seeded list is not "loaded", so the caller knows to fetch.
 * - `loading`, `errorMessage`: the state of the request in flight or its failure message (a response without
 *   a list of replies counts as a failure).
 * - `loadMore()`: fetches the next page; ignored while a request of the same thread is running, also when
 *   called twice before a render (e.g. a double click).
 * - `addReply(reply)`: inserts a reply the user just posted.
 * - `removeReply(id)`: drops a reply from the list.
 * - `markDeleted(id)`: turns a reply into a "deleted" placeholder, as the API shows them, so its children stay visible.
 */
export function useReplyList(reviewId: number, parentReplyId?: number, initial?: ReplyDto[]) {
    const key = `${reviewId}|${parentReplyId ?? ''}`;
    const [stored, setStored] = useState<ListState>(() => freshState(key, initial));
    // A stored state of another thread is never shown; the next update replaces it
    const state = stored.key === key ? stored : freshState(key, initial);

    // Read by the async callbacks, which may run after the thread changed
    const current = useRef({ key, initial });
    current.current = { key, initial };
    // The thread whose request is running: a ref, because a second call in the same tick sees a stale `loading`
    const inFlight = useRef<string | null>(null);

    const update = (change: (list: ListState) => Partial<ListState>) => setStored(prev => {
        const { key: currentKey, initial: currentInitial } = current.current;
        const list = prev.key === currentKey ? prev : freshState(currentKey, currentInitial);
        return { ...list, ...change(list) };
    });

    // Applies a change only while the list still shows the thread it was requested for
    const updateFor = (requestKey: string, change: (list: ListState) => Partial<ListState>) => {
        if (current.current.key === requestKey) update(change);
    };

    const loadMore = async () => {
        const requestKey = key;
        if (inFlight.current === requestKey) return;
        inFlight.current = requestKey;
        update(() => ({ loading: true, errorMessage: '' }));

        try {
            const result = await reviewReplyService.getReplies(reviewId, parentReplyId, state.cursor, PAGE_SIZE);
            const items: ReplyDto[] | undefined = result.success ? result.data?.items : undefined;

            if (!result.success)
                updateFor(requestKey, () => ({ errorMessage: result.message }));
            else if (!Array.isArray(items))
                updateFor(requestKey, () => ({ errorMessage: MALFORMED_PAGE }));
            else
                updateFor(requestKey, list => ({
                    replies: mergeReplies(list.replies, items),
                    cursor: items.length > 0 ? items[items.length - 1].id : list.cursor,
                    hasMore: !!result.data.hasMore,
                    loaded: true,
                }));
        } finally {
            if (inFlight.current === requestKey) inFlight.current = null;
            updateFor(requestKey, () => ({ loading: false }));
        }
    };

    const addReply = (reply: ReplyDto) => update(list => ({ replies: mergeReplies(list.replies, [reply]) }));

    const removeReply = (replyId: number) => update(list => ({ replies: list.replies.filter(r => r.id !== replyId) }));

    const markDeleted = (replyId: number) => update(list => ({
        replies: list.replies.map(r => r.id === replyId
            ? { ...r, isDeleted: true, isOwner: false, content: null, username: null, profilePictureUrl: null }
            : r),
    }));

    const { replies, hasMore, loaded, loading, errorMessage } = state;
    return { replies, hasMore, loaded, loading, errorMessage, loadMore, addReply, removeReply, markDeleted };
}
