using Microsoft.EntityFrameworkCore;
using ReviewApp.Api.DTOs;
using ReviewApp.Api.Enums;
using ReviewApp.Api.Services.Interfaces;
using ReviewApp.Api.Tests.Support;

namespace ReviewApp.Api.Tests.Integration;

public class UserServiceTests : IntegrationTest
{
    private IUserService Users => Service<IUserService>();

    [Fact]
    public async Task Search_FindsBySubstringAndCapsAtTen()
    {
        var token = TestData.Unique("srch");
        for (var i = 0; i < 12; i++)
            await Data.UserAsync(u => u.Username = $"{token}x{i}");

        var result = await Users.SearchUsersAsync(token);

        result.Count.ShouldBe(10);
        result.ShouldAllBe(u => u.Username.StartsWith(token));
    }

    [Theory]
    [InlineData("")]
    [InlineData("   ")]
    public async Task Search_BlankQuery_ReturnsNothing(string query)
    {
        (await Users.SearchUsersAsync(query)).ShouldBeEmpty();
    }

    [Fact]
    public async Task Profile_UnknownUser_IsNull()
    {
        (await Users.GetUserProfileAsync(TestData.Unique("nobody"), null)).ShouldBeNull();
    }

    [Fact]
    public async Task Profile_HasCountsAndFollowStateForTheViewer()
    {
        var owner = await Data.UserAsync(u => u.Bio = "Hello");
        var follower = await Data.UserAsync();
        var stranger = await Data.UserAsync();
        await Data.FollowAsync(follower, owner);
        await Data.FollowAsync(owner, stranger);

        var asFollower = await Users.GetUserProfileAsync(owner.Username, follower.ID);
        var asStranger = await Users.GetUserProfileAsync(owner.Username, stranger.ID);
        var asOwner = await Users.GetUserProfileAsync(owner.Username, owner.ID);
        var anonymous = await Users.GetUserProfileAsync(owner.Username, null);

        asFollower!.FollowersCount.ShouldBe(1);
        asFollower.FollowingCount.ShouldBe(1);
        asFollower.Bio.ShouldBe("Hello");
        asFollower.CreatedAt.ShouldBe(DateTime.UtcNow.ToString("yyyy-MM-dd"));
        asFollower.IsFollowedByCurrentUser.ShouldBeTrue();
        asStranger!.IsFollowedByCurrentUser.ShouldBeFalse();
        asOwner!.IsFollowedByCurrentUser.ShouldBeFalse();
        anonymous!.IsFollowedByCurrentUser.ShouldBeFalse();
    }

    [Fact]
    public async Task Profile_ShowsPremiumBadgeOnlyWhileEntitled()
    {
        var premium = await Data.UserAsync();
        var lapsed = await Data.UserAsync();
        var free = await Data.UserAsync();
        await Data.PremiumAsync(premium);
        await Data.SubscriptionAsync(lapsed, SubscriptionStatus.Active, DateTime.UtcNow.AddDays(-3));

        (await Users.GetUserProfileAsync(premium.Username, null))!.IsPremium.ShouldBeTrue();
        (await Users.GetUserProfileAsync(lapsed.Username, null))!.IsPremium.ShouldBeFalse();
        (await Users.GetUserProfileAsync(free.Username, null))!.IsPremium.ShouldBeFalse();
    }

    [Fact]
    public async Task Update_RenamesTrimmedUsernameAndKeepsUnsentFields()
    {
        var user = await Data.UserAsync(u => { u.Bio = "Old bio"; u.ProfilePictureUrl = "https://img.test/a.png"; });
        var newName = TestData.Unique("renamed");

        var (success, _) = await Users.UpdateUserProfileAsync(user.ID, new UserUpdateDto { Username = $"  {newName} " });

        success.ShouldBeTrue();
        var stored = await Query().Users.SingleAsync(u => u.ID == user.ID);
        stored.Username.ShouldBe(newName);
        stored.Bio.ShouldBe("Old bio");
        stored.ProfilePictureUrl.ShouldBe("https://img.test/a.png");
    }

    [Fact]
    public async Task Update_EmptyBioClearsIt()
    {
        var user = await Data.UserAsync(u => u.Bio = "Old bio");

        await Users.UpdateUserProfileAsync(user.ID, new UserUpdateDto { Bio = "" });

        (await Query().Users.SingleAsync(u => u.ID == user.ID)).Bio.ShouldBe("");
    }

    [Fact]
    public async Task Update_UsernameTakenInAnyCase_IsRejected()
    {
        var existing = await Data.UserAsync();
        var user = await Data.UserAsync();

        var (success, message) = await Users.UpdateUserProfileAsync(user.ID, new UserUpdateDto { Username = existing.Username.ToUpperInvariant() });

        success.ShouldBeFalse();
        message.ShouldBe("Username already taken.");
    }

    [Fact]
    public async Task Update_CaseOnlyChangeOfOwnName_IsAllowed()
    {
        var user = await Data.UserAsync();

        var (success, _) = await Users.UpdateUserProfileAsync(user.ID, new UserUpdateDto { Username = user.Username.ToUpperInvariant() });

        success.ShouldBeTrue();
        (await Query().Users.SingleAsync(u => u.ID == user.ID)).Username.ShouldBe(user.Username.ToUpperInvariant());
    }

    [Fact]
    public async Task Update_TooShortAfterTrim_IsRejected()
    {
        var user = await Data.UserAsync();

        var (success, _) = await Users.UpdateUserProfileAsync(user.ID, new UserUpdateDto { Username = "  ab  " });

        success.ShouldBeFalse();
    }

    [Fact]
    public async Task ChangePassword_WrongCurrent_IsRejectedAndChangesNothing()
    {
        var user = await Data.UserAsync();

        var (success, message, _) = await Users.ChangePasswordAsync(user.ID,
            new ChangePasswordDto { CurrentPassword = "wrong-password", NewPassword = "NewPassw0rd" });

        success.ShouldBeFalse();
        message.ShouldBe("Incorrect password.");
        (await Query().Users.SingleAsync(u => u.ID == user.ID)).TokenVersion.ShouldBe(0);
    }

    [Fact]
    public async Task ChangePassword_SameAsCurrent_IsRejected()
    {
        var user = await Data.UserAsync();

        var (success, _, _) = await Users.ChangePasswordAsync(user.ID,
            new ChangePasswordDto { CurrentPassword = TestData.Password, NewPassword = TestData.Password });

        success.ShouldBeFalse();
    }

    [Fact]
    public async Task ChangePassword_StoresNewHashBumpsVersionAndNotifies()
    {
        var user = await Data.UserAsync();

        var (success, _, updated) = await Users.ChangePasswordAsync(user.ID,
            new ChangePasswordDto { CurrentPassword = TestData.Password, NewPassword = "NewPassw0rd" });

        success.ShouldBeTrue();
        updated!.TokenVersion.ShouldBe(1);
        var stored = await Query().Users.SingleAsync(u => u.ID == user.ID);
        stored.TokenVersion.ShouldBe(1);
        BCrypt.Net.BCrypt.Verify("NewPassw0rd", stored.PasswordHash).ShouldBeTrue();
        await App.Mail.WaitForAsync(user.Email, "Your password was changed");
        (await Query().Notifications.AnyAsync(n => n.RecipientUserID == user.ID && n.Title == "Password changed")).ShouldBeTrue();
    }

    [Fact]
    public async Task FollowerLists_ShowWhetherTheViewerFollowsEachEntry()
    {
        var target = await Data.UserAsync();
        var viewer = await Data.UserAsync();
        var a = await Data.UserAsync();
        var b = await Data.UserAsync();
        await Data.FollowAsync(a, target);
        await Data.FollowAsync(b, target);
        await Data.FollowAsync(target, a);
        await Data.FollowAsync(viewer, a);

        var followers = await Users.GetUserFollowersAsync(target.Username, viewer.ID);
        var following = await Users.GetUserFollowingAsync(target.Username, viewer.ID);

        followers.ShouldNotBeNull();
        following.ShouldNotBeNull();
        followers.Select(f => f.Username).ShouldBe([a.Username, b.Username], ignoreOrder: true);
        followers.Single(f => f.ID == a.ID).IsFollowedByCurrentUser.ShouldBe(true);
        followers.Single(f => f.ID == b.ID).IsFollowedByCurrentUser.ShouldBe(false);
        following.Single().ID.ShouldBe(a.ID);
    }

    [Fact]
    public async Task FollowerLists_UserWithoutFollows_AreEmpty()
    {
        var user = await Data.UserAsync();

        (await Users.GetUserFollowersAsync(user.Username, null)).ShouldBe([]);
        (await Users.GetUserFollowingAsync(user.Username, null)).ShouldBe([]);
    }

    [Fact]
    public async Task Stats_UnknownUser_IsNull()
    {
        (await Users.GetUserStatsAsync(TestData.Unique("nobody"), null)).ShouldBeNull();
    }

    [Fact]
    public async Task Stats_WithoutReviews_HaveNoAverageAndAnEmptyDistribution()
    {
        var user = await Data.UserAsync();

        var stats = (await Users.GetUserStatsAsync(user.Username, null))!;

        stats.ReviewCount.ShouldBe(0);
        stats.AverageScore.ShouldBeNull();
        stats.ScoreDistribution.ShouldBe(new int[10]);
        stats.UnlockedTierCount.ShouldBe(0);
        stats.TierCount.ShouldBe(await Query().Achievements.CountAsync());
    }

    [Fact]
    public async Task Stats_CountTypesWrittenReviewsAndBucketHalfPointsWithTheirWholeScore()
    {
        var user = await Data.UserAsync();
        await Data.ReviewAsync(user, await Data.MediaAsync(MediaType.Movie), score: 1m);
        await Data.ReviewAsync(user, await Data.MediaAsync(MediaType.Movie), score: 7.5m, text: null);
        await Data.ReviewAsync(user, await Data.MediaAsync(MediaType.Series), score: 7m);
        await Data.ReviewAsync(user, await Data.MediaAsync(MediaType.Music), score: 10m, text: "  ");

        var stats = (await Users.GetUserStatsAsync(user.Username, null))!;

        stats.ReviewCount.ShouldBe(4);
        stats.WrittenReviewCount.ShouldBe(2);
        stats.AverageScore.ShouldBe(6.4m);
        (stats.MovieReviewCount, stats.SeriesReviewCount, stats.MusicReviewCount).ShouldBe((2, 1, 1));
        stats.ScoreDistribution.ShouldBe([1, 0, 0, 0, 0, 0, 2, 0, 0, 1]);
    }

    [Fact]
    public async Task Stats_CountWhatTheViewerMaySee_LikeTheProfileLists()
    {
        var owner = await Data.UserAsync();
        var follower = await Data.UserAsync();
        var stranger = await Data.UserAsync();
        await Data.FollowAsync(follower, owner);
        await Data.ReviewAsync(owner, score: 9m, visibility: VisibilityLevel.Public);
        await Data.ReviewAsync(owner, score: 5m, visibility: VisibilityLevel.FollowersOnly);
        await Data.ReviewAsync(owner, score: 2m, visibility: VisibilityLevel.Private);
        await Data.CollectionAsync(owner, VisibilityLevel.Public);
        await Data.CollectionAsync(owner, VisibilityLevel.FollowersOnly);
        await Data.CollectionAsync(owner, VisibilityLevel.Private);

        var reviews = Service<IReviewService>();
        var collections = Service<ICollectionService>();
        foreach (var (viewer, expectedReviews, expectedAverage) in new (int?, int, decimal)[] { (owner.ID, 3, 5.3m), (follower.ID, 2, 7m), (stranger.ID, 1, 9m), (null, 1, 9m) })
        {
            var stats = (await Users.GetUserStatsAsync(owner.Username, viewer))!;
            var listed = (await reviews.GetUserReviewsAsync(owner.Username, viewer, new ReviewFilterParams())).Reviews!.TotalCount;
            var listedCollections = (await collections.GetUserCollectionsAsync(owner.Username, viewer))!.Count;

            stats.ReviewCount.ShouldBe(expectedReviews);
            stats.ReviewCount.ShouldBe(listed);
            stats.AverageScore.ShouldBe(expectedAverage);
            stats.CollectionCount.ShouldBe(listedCollections);
        }
    }

    [Fact]
    public async Task Stats_CountUnlockedTiers()
    {
        var user = await Data.UserAsync();
        await Data.ReviewAsync(user, await Data.MediaAsync(MediaType.Movie));
        await Service<IAchievementService>().EvaluateAsync(user.ID, Enum.GetValues<AchievementMetric>());
        var unlocked = await Query().UserAchievements.CountAsync(ua => ua.UserID == user.ID && ua.IsUnlocked);

        var stats = (await Users.GetUserStatsAsync(user.Username, null))!;

        unlocked.ShouldBeGreaterThan(0);
        stats.UnlockedTierCount.ShouldBe(unlocked);
    }

    [Fact]
    public async Task FollowerLists_UnknownUser_AreNotFound()
    {
        var name = TestData.Unique("nobody");

        (await Users.GetUserFollowersAsync(name, null)).ShouldBeNull();
        (await Users.GetUserFollowingAsync(name, null)).ShouldBeNull();
    }
}
