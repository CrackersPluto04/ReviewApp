import type { AuthUser } from '../../src/context/AuthContext';
import type {
    AchievementDto, AchievementTierDto, CollectionDto, CollectionMediaDto, FeedReviewDto, MediaDto, NotificationDto, PlanDto,
    RecognitionAllowanceDto, RecognitionResponseDto, RecognitionTier, RecognizedMediaDto,
    ReplyDto, SecurityStatusDto, SubscriptionStatusDto, UnlockedAchievementDto, UserCompactDto, UserProfileDto, UserStatsDto,
} from '../../src/types/types';

/**
 * Builders for the API's DTOs: valid defaults, overridden per test with only what the test is about.
 * Ids come from a counter, so two built objects never collide.
 */
let nextId = 1;
export const id = () => nextId++;

export const MOVIE = 0;
export const SERIES = 1;
export const MUSIC = 2;

export const PUBLIC = 1;
export const PRIVATE = 0;
export const FOLLOWERS_ONLY = 2;

export function authUser(overrides: Partial<AuthUser> = {}): AuthUser {
    return {
        id: id(),
        username: 'alice',
        profilePictureUrl: undefined,
        isEmailConfirmed: true,
        tier: 'Free',
        isPremium: false,
        entitlements: [],
        ...overrides,
    };
}

export function premiumAuthUser(overrides: Partial<AuthUser> = {}): AuthUser {
    return authUser({ tier: 'Premium', isPremium: true, entitlements: ['profile-badge', 'camera-recognition'], ...overrides });
}

export function userProfile(overrides: Partial<UserProfileDto> = {}): UserProfileDto {
    return {
        id: id(),
        username: 'bob',
        bio: undefined,
        profilePictureUrl: undefined,
        createdAt: '2026-01-15T10:00:00Z',
        followersCount: 0,
        followingCount: 0,
        isFollowedByCurrentUser: false,
        isPremium: false,
        ...overrides,
    };
}

/** A profile summary of 4 reviews (2 movies, 1 series, 1 album, scored 9, 8, 6.5 and 3) and 2 collections. */
export function userStats(overrides: Partial<UserStatsDto> = {}): UserStatsDto {
    return {
        reviewCount: 4,
        writtenReviewCount: 3,
        averageScore: 6.6,
        movieReviewCount: 2,
        seriesReviewCount: 1,
        musicReviewCount: 1,
        scoreDistribution: [0, 0, 1, 0, 0, 1, 0, 1, 1, 0],
        collectionCount: 2,
        unlockedTierCount: 5,
        tierCount: 36,
        ...overrides,
    };
}

export function compactUser(overrides: Partial<UserCompactDto> = {}): UserCompactDto {
    return {
        id: id(),
        username: 'carol',
        profilePictureUrl: undefined,
        isFollowedByCurrentUser: false,
        ...overrides,
    };
}

export function media(overrides: Partial<MediaDto> = {}): MediaDto {
    const n = id();
    return {
        id: String(n),
        externalApiID: `ext-${n}`,
        mediaType: MOVIE,
        title: `Movie ${n}`,
        releaseDate: '2020-05-01',
        posterUrl: `https://img.example/poster-${n}.jpg`,
        overview: 'An overview.',
        creator: undefined,
        ...overrides,
    };
}

export const movie = (overrides: Partial<MediaDto> = {}) => media({ mediaType: MOVIE, ...overrides });
export const series = (overrides: Partial<MediaDto> = {}) => media({ mediaType: SERIES, title: `Series ${nextId}`, ...overrides });
export const album = (overrides: Partial<MediaDto> = {}) => media({ mediaType: MUSIC, title: `Album ${nextId}`, creator: 'Some Artist', ...overrides });

// A review in a media's review list (GET Review/media/...): the author, no media, only public ones, no visibility
export function review(overrides: Record<string, any> = {}) {
    return {
        id: id(),
        score: 8,
        reviewText: 'Really good.',
        pros: null,
        cons: null,
        username: 'bob',
        profilePictureUrl: null,
        createdAt: '2026-03-10T12:00:00Z',
        updatedAt: '2026-03-10T12:00:00Z',
        replyCount: 0,
        ...overrides,
    };
}

// A review in a user's review list or GET Review/{id}: the media, dates as yyyy-MM-dd, visibility and ownership
export function profileReview(overrides: Record<string, any> = {}) {
    const n = id();
    return {
        id: n,
        username: 'bob',
        profilePictureUrl: null,
        title: `Movie ${n}`,
        posterUrl: `https://img.example/poster-${n}.jpg`,
        mediaType: MOVIE,
        externalApiID: `ext-${n}`,
        score: 8,
        reviewText: 'Really good.',
        pros: null,
        cons: null,
        visibilityLevel: PUBLIC,
        isOwner: false,
        createdAt: '2026-03-10',
        updatedAt: '2026-03-10',
        replyCount: 0,
        ...overrides,
    };
}

// A review of the home page feed (GET api/Review/recent): public, with written text, author and media
export function feedReview(overrides: Partial<FeedReviewDto> = {}): FeedReviewDto {
    const n = id();
    return {
        id: n,
        username: 'bob',
        profilePictureUrl: null,
        title: `Movie ${n}`,
        posterUrl: `https://img.example/poster-${n}.jpg`,
        mediaType: MOVIE,
        externalApiID: `ext-${n}`,
        score: 8,
        reviewText: 'Really good.',
        pros: null,
        cons: null,
        createdAt: '2026-03-10',
        updatedAt: '2026-03-10',
        replyCount: 0,
        ...overrides,
    };
}

export function paged<T>(items: T[], overrides: Record<string, any> = {}) {
    return { items, totalCount: items.length, currentPage: 1, totalPages: 1, ...overrides };
}

export function reply(overrides: Partial<ReplyDto> = {}): ReplyDto {
    return {
        id: id(),
        parentReplyID: null,
        content: 'Nice review!',
        username: 'carol',
        profilePictureUrl: null,
        createdAt: '2026-03-11T08:30:00Z',
        isDeleted: false,
        isOwner: false,
        childCount: 0,
        ...overrides,
    };
}

export function deletedReply(overrides: Partial<ReplyDto> = {}): ReplyDto {
    return reply({ content: null, username: null, isDeleted: true, ...overrides });
}

export function collection(overrides: Partial<CollectionDto> = {}): CollectionDto {
    const n = id();
    return {
        id: n,
        name: `Collection ${n}`,
        visibilityLevel: PUBLIC,
        createdAt: '2026-02-01T09:00:00Z',
        mediaCount: 0,
        isOwner: false,
        isDefault: false,
        ...overrides,
    };
}

export function favourites(overrides: Partial<CollectionDto> = {}): CollectionDto {
    return collection({ name: 'Favourites', isDefault: true, ...overrides });
}

export function collectionMedia(overrides: Partial<CollectionMediaDto> = {}): CollectionMediaDto {
    const item = overrides.media ?? movie();
    return {
        dbMediaID: Number(item.id),
        media: item,
        orderIndex: 0,
        addedAt: '2026-02-02T09:00:00Z',
        ...overrides,
    };
}

export function tier(overrides: Partial<AchievementTierDto> = {}): AchievementTierDto {
    return {
        tier: 'Bronze',
        description: 'Do it once',
        targetValue: 1,
        isUnlocked: false,
        ...overrides,
    };
}

// Bronze / silver / gold at 1 / 10 / 50, unlocked up to the progress
export function achievement(overrides: Partial<AchievementDto> = {}): AchievementDto {
    const progress = overrides.currentProgress ?? 0;
    const targets: [AchievementTierDto['tier'], number][] = [['Bronze', 1], ['Silver', 10], ['Gold', 50]];
    return {
        groupCode: `GROUP_${id()}`,
        title: 'Critic',
        iconKey: 'critic',
        categories: ['Review'],
        currentProgress: progress,
        tiers: targets.map(([name, target]) => tier({
            tier: name,
            targetValue: target,
            description: `Write ${target} reviews`,
            isUnlocked: progress >= target,
        })),
        ...overrides,
    };
}

export function unlocked(overrides: Partial<UnlockedAchievementDto> = {}): UnlockedAchievementDto {
    return { groupCode: 'CRITIC', title: 'Critic', tier: 'Bronze', ...overrides };
}

export function notification(overrides: Partial<NotificationDto> = {}): NotificationDto {
    return {
        id: id(),
        type: 'System',
        title: 'Welcome',
        message: 'Thanks for joining.',
        isSeen: false,
        createdAt: '2026-04-01T14:05:00Z',
        actorUsername: null,
        actorProfilePictureUrl: null,
        reviewID: null,
        replyID: null,
        groupCode: null,
        ...overrides,
    };
}

export function notificationPage(items: NotificationDto[], overrides: Record<string, any> = {}) {
    return {
        items,
        hasMore: false,
        totalCount: items.length,
        unseenCount: items.filter(n => !n.isSeen).length,
        ...overrides,
    };
}

export function securityStatus(overrides: Partial<SecurityStatusDto> = {}): SecurityStatusDto {
    return {
        email: 'alice@example.com',
        isEmailConfirmed: true,
        isTwoFactorEnabled: false,
        pendingEmail: null,
        ...overrides,
    };
}

export function plan(overrides: Partial<PlanDto> = {}): PlanDto {
    return {
        tier: 'Premium',
        priceAmount: 4.99,
        currency: 'EUR',
        interval: 'month',
        features: [
            { key: 'camera-recognition', title: 'Camera recognition', description: 'Find media by taking a photo.', comingSoon: false },
            { key: 'stats', title: 'Statistics', description: 'Charts about your reviews.', comingSoon: true },
        ],
        ...overrides,
    };
}

export function subscriptionStatus(overrides: Partial<SubscriptionStatusDto> = {}): SubscriptionStatusDto {
    return {
        tier: 'Free',
        status: 'None',
        isPremium: false,
        willRenew: false,
        cancelAtPeriodEnd: false,
        hasPaymentProblem: false,
        currentPeriodEnd: null,
        accessEndsAt: null,
        ...overrides,
    };
}

export function recognitionAllowance(overrides: Partial<RecognitionAllowanceDto> = {}): RecognitionAllowanceDto {
    return { enabled: true, premium: true, limit: 20, remaining: 14, resetsAt: '2026-11-03T00:00:00Z', ...overrides };
}

export function recognizedMedia(tier: RecognitionTier = 'direct', overrides: Partial<MediaDto> = {}): RecognizedMediaDto {
    return { media: media(overrides), tier };
}

// A recognition with `count` items in total, the first page (10) included
export function recognitionResponse(count = 12, overrides: Partial<RecognitionResponseDto> = {}): RecognitionResponseDto {
    const items = Array.from({ length: count }, (_, i) => recognizedMedia(i < 3 ? 'direct' : 'universe', { title: `Suggestion ${i + 1}` }));
    const first = items.slice(0, 10);
    return {
        recognitionId: count > 10 ? 'rec-1' : null,
        outcome: 'recognised',
        summary: 'We saw an Iron Man statue.',
        subject: { label: 'Iron Man statue', kind: 'statue' },
        items: first,
        total: count,
        hasMore: count > 10,
        nextOffset: first.length,
        incomplete: false,
        allowance: recognitionAllowance({ remaining: 13 }),
        ...overrides,
    };
}

export function activeSubscription(overrides: Partial<SubscriptionStatusDto> = {}): SubscriptionStatusDto {
    return subscriptionStatus({
        tier: 'Premium',
        status: 'Active',
        isPremium: true,
        willRenew: true,
        currentPeriodEnd: '2026-12-01T00:00:00Z',
        accessEndsAt: '2026-12-01T00:00:00Z',
        ...overrides,
    });
}
