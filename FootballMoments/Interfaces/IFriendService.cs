using FootballMoments.Dto;

namespace FootballMoments.Interfaces;

public interface IFriendService
{
    /// <summary>The code for the user's invite link, made the first time it is asked for. Null if the user is gone.</summary>
    Task<string?> GetInviteCode(Guid userId);

    /// <summary>Makes the user and the owner of the code friends, both ways. Doing it twice changes nothing.</summary>
    Task<FriendResult> AddFriend(string code, Guid userId);

    /// <summary>Ends the friendship both ways. False if they weren't friends.</summary>
    Task<bool> RemoveFriend(string displayName, Guid userId);
}
