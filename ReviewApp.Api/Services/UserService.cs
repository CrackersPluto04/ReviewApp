using Microsoft.EntityFrameworkCore;
using ReviewApp.Api.DAL;
using ReviewApp.Api.DAL.Entities;
using ReviewApp.Api.DTOs;
using ReviewApp.Api.Enums;
using ReviewApp.Api.Services.Interfaces;

namespace ReviewApp.Api.Services;

/// <summary>
/// Profiles, user search, follower lists and the profile and password changes of the logged-in user. Lists of
/// unknown users answer null so the controller can return the same 404 everywhere.
/// </summary>
public class UserService : IUserService
{
    private readonly AppDbContext _context;
    private readonly IAccountEmailService _accountEmailService;
    private readonly INotificationService _notificationService;
    private readonly IEntitlementService _entitlementService;

    public UserService(AppDbContext context, IAccountEmailService accountEmailService, INotificationService notificationService,
        IEntitlementService entitlementService)
    {
        _context = context;
        _accountEmailService = accountEmailService;
        _notificationService = notificationService;
        _entitlementService = entitlementService;
    }

    public async Task<List<UserCompactDto>> SearchUsersAsync(string query)
    {
        if (string.IsNullOrWhiteSpace(query)) return [];

        return await _context.Users
            .Where(u => u.Username.Contains(query))
            .Take(10)
            .Select(u => new UserCompactDto
            {
                ID = u.ID,
                Username = u.Username,
                ProfilePictureUrl = u.ProfilePictureUrl
            })
            .ToListAsync();
    }

    public async Task<UserProfileDto?> GetUserProfileAsync(string username, int? currentUserId)
    {
        var targetUser = await _context.Users.FirstOrDefaultAsync(u => u.Username == username);
        if (targetUser == null)
            return null;

        var isOwner = currentUserId.HasValue && currentUserId == targetUser.ID;

        var followersCount = await _context.UserFollowers.CountAsync(uf => uf.FollowingID == targetUser.ID);
        var followingCount = await _context.UserFollowers.CountAsync(uf => uf.FollowerID == targetUser.ID);

        return new UserProfileDto
        {
            ID = targetUser.ID,
            Username = username,
            Bio = targetUser.Bio,
            ProfilePictureUrl = targetUser.ProfilePictureUrl,
            CreatedAt = targetUser.CreatedAt.ToString("yyyy-MM-dd"),

            FollowersCount = followersCount,
            FollowingCount = followingCount,
            IsFollowedByCurrentUser = currentUserId.HasValue && !isOwner &&
                _context.UserFollowers.Any(check =>
                    check.FollowerID == currentUserId.Value &&
                    check.FollowingID == targetUser.ID),
            IsPremium = await _entitlementService.HasFeatureAsync(targetUser.ID, FeatureKeys.ProfileBadge)
        };
    }

    public async Task<UserStatsDto?> GetUserStatsAsync(string username, int? currentUserId)
    {
        var targetUser = await _context.Users.FirstOrDefaultAsync(u => u.Username == username);
        if (targetUser == null)
            return null;

        var isOwner = currentUserId.HasValue && currentUserId == targetUser.ID;
        var isFollower = currentUserId.HasValue && !isOwner &&
            await _context.UserFollowers.AnyAsync(uf => uf.FollowerID == currentUserId.Value && uf.FollowingID == targetUser.ID);

        // The same visibility rules as the profile's review and collection lists, so the numbers match them
        var reviews = _context.Reviews.Where(r => r.UserID == targetUser.ID);
        var collections = _context.Collections.Where(c => c.UserID == targetUser.ID);
        if (!isOwner)
        {
            reviews = isFollower
                ? reviews.Where(r => r.VisibilityLevel == VisibilityLevel.Public || r.VisibilityLevel == VisibilityLevel.FollowersOnly)
                : reviews.Where(r => r.VisibilityLevel == VisibilityLevel.Public);
            collections = isFollower
                ? collections.Where(c => c.VisibilityLevel == VisibilityLevel.Public || c.VisibilityLevel == VisibilityLevel.FollowersOnly)
                : collections.Where(c => c.VisibilityLevel == VisibilityLevel.Public);
        }

        // One row per review is small (a score, a type, a flag) and keeps the bucketing in plain C#
        var rows = await reviews
            .Select(r => new
            {
                r.Score,
                r.Media.MediaType,
                Written = !string.IsNullOrWhiteSpace(r.ReviewText) || !string.IsNullOrWhiteSpace(r.Pros) || !string.IsNullOrWhiteSpace(r.Cons)
            })
            .ToListAsync();

        var distribution = new int[10];
        foreach (var row in rows)
            distribution[Math.Clamp((int)Math.Floor(row.Score), 1, 10) - 1]++;

        return new UserStatsDto
        {
            ReviewCount = rows.Count,
            WrittenReviewCount = rows.Count(r => r.Written),
            AverageScore = rows.Count > 0 ? Math.Round(rows.Average(r => r.Score), 1) : null,
            MovieReviewCount = rows.Count(r => r.MediaType == MediaType.Movie),
            SeriesReviewCount = rows.Count(r => r.MediaType == MediaType.Series),
            MusicReviewCount = rows.Count(r => r.MediaType == MediaType.Music),
            ScoreDistribution = [.. distribution],
            CollectionCount = await collections.CountAsync(),
            UnlockedTierCount = await _context.UserAchievements.CountAsync(ua => ua.UserID == targetUser.ID && ua.IsUnlocked),
            TierCount = await _context.Achievements.CountAsync()
        };
    }

    public async Task<(bool Success, string Message)> UpdateUserProfileAsync(int userId, UserUpdateDto userUpdateDto)
    {
        var user = await _context.Users.FindAsync(userId);
        if (user == null)
            return (false, "User not found.");

        if (userUpdateDto.Username != null)
        {
            var newUsername = userUpdateDto.Username.Trim();
            if (UsernameRules.Validate(newUsername) is { } usernameError)
                return (false, usernameError);

            // Exclude the user's own row so a case-only change (ben -> Ben) is allowed
            if (newUsername != user.Username &&
                await _context.Users.AnyAsync(u => u.Username == newUsername && u.ID != userId))
                return (false, "Username already taken.");

            user.Username = newUsername;
        }

        user.Bio = userUpdateDto.Bio ?? user.Bio;
        user.ProfilePictureUrl = userUpdateDto.ProfilePictureUrl ?? user.ProfilePictureUrl;

        try
        {
            await _context.SaveChangesAsync();
        }
        catch (DbUpdateException) when (userUpdateDto.Username != null)
        {
            // Unique index violation from a concurrent request taking the same name
            return (false, "Username already taken.");
        }

        return (true, "Profile updated successfully.");
    }

    public async Task<(bool Success, string Message, User? User)> ChangePasswordAsync(int userId, ChangePasswordDto dto)
    {
        var user = await _context.Users.FindAsync(userId);
        if (user == null)
            return (false, "User not found.", null);

        if (!BCrypt.Net.BCrypt.Verify(dto.CurrentPassword, user.PasswordHash))
            return (false, "Incorrect password.", null);

        if (dto.NewPassword == dto.CurrentPassword)
            return (false, "New password must be different from the current one.", null);

        user.PasswordHash = BCrypt.Net.BCrypt.HashPassword(dto.NewPassword);
        // Invalidates every token issued so far - the caller must issue a fresh one for the current session
        user.TokenVersion++;

        await _context.SaveChangesAsync();

        // Notify-after-change: the current password was required, the notice catches a hijacked session
        _accountEmailService.SendPasswordChanged(user.Email, user.Username);
        await _notificationService.CreateSystemAsync(userId, "Password changed",
            "Your password was changed and your other devices were logged out.");

        return (true, "Password changed successfully.", user);
    }

    // null = unknown user (404, like the other profile lists)
    public async Task<List<UserCompactDto>?> GetUserFollowersAsync(string username, int? currentUserId)
    {
        var targetUser = await _context.Users.FirstOrDefaultAsync(u => u.Username == username);
        if (targetUser == null)
            return null;

        var followers = await _context.UserFollowers
            .Where(uf => uf.FollowingID == targetUser.ID)
            .Select(uf => new UserCompactDto
            {
                ID = uf.FollowerID,
                Username = uf.Follower.Username,
                ProfilePictureUrl = uf.Follower.ProfilePictureUrl,

                IsFollowedByCurrentUser = currentUserId.HasValue &&
                    _context.UserFollowers.Any(check =>
                        check.FollowerID == currentUserId.Value &&
                        check.FollowingID == uf.FollowerID)
            })
            .ToListAsync();

        return followers;
    }

    // null = unknown user
    public async Task<List<UserCompactDto>?> GetUserFollowingAsync(string username, int? currentUserId)
    {
        var targetUser = await _context.Users.FirstOrDefaultAsync(u => u.Username == username);
        if (targetUser == null)
            return null;

        var following = await _context.UserFollowers
            .Where(uf => uf.FollowerID == targetUser.ID)
            .Select(uf => new UserCompactDto
            {
                ID = uf.FollowingID,
                Username = uf.Following.Username,
                ProfilePictureUrl = uf.Following.ProfilePictureUrl,

                IsFollowedByCurrentUser = currentUserId.HasValue &&
                    _context.UserFollowers.Any(check =>
                        check.FollowerID == currentUserId.Value &&
                        check.FollowingID == uf.FollowingID)
            })
            .ToListAsync();

        return following;
    }
}
