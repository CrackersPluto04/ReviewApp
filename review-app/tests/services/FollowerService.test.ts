import { describe, expect, it } from 'vitest';
import { followerService } from '../../src/services/FollowerService';
import { server } from '../support/server';
import { capture, networkError, ok } from '../support/api';
import { muteConsoleError } from '../support/browser';
import { describeEndpoint } from './endpoint';

describe('FollowerService', () => {
    describeEndpoint({
        name: 'follow',
        method: 'post',
        path: 'Follower/12/follow',
        call: () => followerService.follow(12),
        response: ok({ message: 'You now follow bob.' }),
        result: { success: true, message: 'You now follow bob.' },
        fallback: 'Something went wrong while trying to follow.',
        network: 'Network error while trying to follow.',
    });

    describeEndpoint({
        name: 'unfollow',
        method: 'delete',
        path: 'Follower/12/unfollow',
        call: () => followerService.unfollow(12),
        response: ok({ message: 'Unfollowed.' }),
        result: { success: true, message: 'Unfollowed.' },
        fallback: 'Something went wrong while trying to unfollow.',
        network: 'Network error while trying to unfollow.',
    });

    describeEndpoint({
        name: 'remove',
        method: 'delete',
        path: 'Follower/12/remove',
        call: () => followerService.remove(12),
        response: ok({ message: 'Removed.' }),
        result: { success: true, message: 'Removed.' },
        fallback: 'Something went wrong while trying to remove follower.',
        network: 'Network error while trying to remove follower.',
    });

    it('the network messages read as a sentence', async () => {
        muteConsoleError();
        server.use(capture('post', 'Follower/12/follow', networkError()).handler);

        const result = await followerService.follow(12);

        // Was "Network error while reaching trying to follow.", two phrasings mixed (W3)
        expect(result.message).toBe('Network error while trying to follow.');
    });

    it('unfollow and remove log their own action', async () => {
        const consoleError = muteConsoleError();
        server.use(capture('delete', 'Follower/12/unfollow', networkError()).handler, capture('delete', 'Follower/12/remove', networkError()).handler);

        await followerService.unfollow(12);
        await followerService.remove(12);

        expect(consoleError.mock.calls.map(call => call[0])).toEqual(['Unfollow error:', 'Remove follower error:']);
    });
});
