using System.Security.Cryptography;
using FootballMoments.Dto;
using FootballMoments.EntityFramework.Context;
using FootballMoments.EntityFramework.Models;
using FootballMoments.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace FootballMoments.Services;

public class FriendService(FootballMomentsDbContext db) : IFriendService
{
    private const int MaxFriends = 50;
    private const int CodeLength = 10;
    // Without the characters that are easy to mix up when a link is read out or retyped: 0 O 1 I L.
    private const string CodeCharacters = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

    public async Task<string?> GetInviteCode(Guid userId)
    {
        var user = await db.Users.FindAsync(userId);
        if (user is null || user.FriendCode is not null)
            return user?.FriendCode;

        user.FriendCode = RandomNumberGenerator.GetString(CodeCharacters, CodeLength);
        try
        {
            await db.SaveChangesAsync();
        }
        catch (DbUpdateException)
        {
            // Two requests at once, or a code that someone else already has, which takes about 10^14 tries.
            await db.Entry(user).ReloadAsync();
            if (user.FriendCode is null)
                throw;
        }

        return user.FriendCode;
    }

    public async Task<FriendResult> AddFriend(string code, Guid userId)
    {
        code = code.Trim().ToUpperInvariant();
        var friend = code.Length == CodeLength
            ? await db.Users.SingleOrDefaultAsync(u => u.FriendCode == code)
            : null;
        if (friend is null)
            return new FriendResult(null, "This invite link doesn't work. Ask your friend for a new one.");
        if (friend.Id == userId)
            return new FriendResult(null, "This is your own invite link. Send it to a friend.");
        if (await db.Friendships.AnyAsync(f => f.UserId == userId && f.FriendId == friend.Id))
            return new FriendResult(friend.DisplayName);
        if (await db.Friendships.CountAsync(f => f.UserId == userId) >= MaxFriends)
            return new FriendResult(null, $"You can have at most {MaxFriends} friends.");
        if (await db.Friendships.CountAsync(f => f.UserId == friend.Id) >= MaxFriends)
            return new FriendResult(null, $"{friend.DisplayName} can't add more friends.");

        db.Friendships.Add(new Friendship { UserId = userId, FriendId = friend.Id });
        db.Friendships.Add(new Friendship { UserId = friend.Id, FriendId = userId });
        try
        {
            await db.SaveChangesAsync();
        }
        // Exception filters can't await.
        catch (DbUpdateException) when (db.Friendships.Any(f => f.UserId == userId && f.FriendId == friend.Id))
        {
            // The link was opened twice at once, such as in two tabs.
        }

        return new FriendResult(friend.DisplayName);
    }

    public async Task<bool> RemoveFriend(string displayName, Guid userId)
    {
        var normalizedName = User.NormalizeDisplayName(displayName);
        var friendId = await db.Users
            .Where(u => u.NormalizedDisplayName == normalizedName)
            .Select(u => (Guid?)u.Id)
            .SingleOrDefaultAsync();
        if (friendId is null)
            return false;

        var removed = await db.Friendships
            .Where(f => (f.UserId == userId && f.FriendId == friendId) || (f.UserId == friendId && f.FriendId == userId))
            .ExecuteDeleteAsync();
        return removed > 0;
    }
}
