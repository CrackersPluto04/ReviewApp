namespace ReviewApp.Api.DTOs;

/// <summary>
/// The summary of a profile's activity behind the web profile's Overview tab, as seen by one viewer: the review
/// and collection numbers cover only what that viewer may see (the owner everything, followers also
/// followers-only content, anyone else public content), so they always match the profile's lists.
/// </summary>
public record UserStatsDto
{
    /// <summary>Reviews the viewer may see.</summary>
    public int ReviewCount { get; init; }

    /// <summary>Of those, reviews with any text, pros or cons (the review list's "Only written reviews").</summary>
    public int WrittenReviewCount { get; init; }

    /// <summary>The mean score of those reviews, rounded to one decimal; null when there are none.</summary>
    public decimal? AverageScore { get; init; }

    public int MovieReviewCount { get; init; }
    public int SeriesReviewCount { get; init; }
    public int MusicReviewCount { get; init; }

    /// <summary>
    /// Ten counts, one per whole score: index 0 counts scores from 1 to 1.5, index 8 from 9 to 9.5, index 9 the
    /// 10s. Scores move in half points, so each bucket holds a score and its half point above.
    /// </summary>
    public List<int> ScoreDistribution { get; init; } = [];

    /// <summary>Collections the viewer may see, the default Favourites included when visible.</summary>
    public int CollectionCount { get; init; }

    /// <summary>Achievement tiers the user has unlocked. Achievements are public, so this is the same for every viewer.</summary>
    public int UnlockedTierCount { get; init; }

    /// <summary>Every achievement tier that exists, the denominator of <see cref="UnlockedTierCount"/>.</summary>
    public int TierCount { get; init; }
}
