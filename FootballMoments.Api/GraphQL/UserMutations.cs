using EntityGraphQL;
using EntityGraphQL.Authorization;
using EntityGraphQL.Schema;
using FootballMoments.Api.Auth;
using FootballMoments.EntityFramework.Models;
using FootballMoments.Interfaces;

namespace FootballMoments.Api.GraphQL;

public class UserMutations(IUserService userService, CurrentUser currentUser)
{
    [GraphQLMutation("Change a user's role")]
    [GraphQLAuthorize(nameof(UserRole.SuperAdmin))]
    public async Task<User> SetUserRole(Guid userId, UserRole role)
    {
        var result = await userService.SetUserRole(userId, role, currentUser.Id);
        return result.User ?? throw new EntityGraphQLException(result.Error!);
    }
}
