using EntityGraphQL;
using EntityGraphQL.Authorization;
using EntityGraphQL.Schema;
using FootballMoments.Api.Auth;
using FootballMoments.EntityFramework.Models;
using FootballMoments.Interfaces;

namespace FootballMoments.Api.GraphQL;

public class FriendMutations(IFriendService friendService, CurrentUser currentUser)
{
    [GraphQLMutation("The code for the signed-in user's invite link, made the first time. Whoever uses it becomes their friend")]
    [GraphQLAuthorize(nameof(UserRole.User), nameof(UserRole.Admin), nameof(UserRole.SuperAdmin))]
    public async Task<string> FriendInvite() =>
        await friendService.GetInviteCode(currentUser.Id!.Value) ?? throw new EntityGraphQLException("User not found.");

    [GraphQLMutation("Become friends with the owner of an invite code. Returns their display name")]
    [GraphQLAuthorize(nameof(UserRole.User), nameof(UserRole.Admin), nameof(UserRole.SuperAdmin))]
    public async Task<string> AddFriend(string code)
    {
        var result = await friendService.AddFriend(code, currentUser.Id!.Value);
        return result.DisplayName ?? throw new EntityGraphQLException(result.Error!);
    }

    [GraphQLMutation("Stop being friends with a player, for both. Returns false if they weren't friends")]
    [GraphQLAuthorize(nameof(UserRole.User), nameof(UserRole.Admin), nameof(UserRole.SuperAdmin))]
    public Task<bool> RemoveFriend(string displayName) => friendService.RemoveFriend(displayName, currentUser.Id!.Value);
}
