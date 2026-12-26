using EntityGraphQL;
using EntityGraphQL.Schema;
using FootballMoments.Api.Auth;
using FootballMoments.Dto;
using FootballMoments.EntityFramework.Models;
using FootballMoments.Interfaces;

namespace FootballMoments.Api.GraphQL;

public record AuthPayload(string Token, User User);

public class AuthMutations(IUserService userService, TokenService tokens)
{
    [GraphQLMutation("Create an account and sign in")]
    public async Task<AuthPayload> SignUp(string email, string password, string displayName) =>
        ToPayload(await userService.SignUp(email, password, displayName));

    [GraphQLMutation("Sign in with an email and password")]
    public async Task<AuthPayload> SignIn(string email, string password) =>
        ToPayload(await userService.SignIn(email, password));

    private AuthPayload ToPayload(UserResult result) =>
        result.User is { } user
            ? new AuthPayload(tokens.CreateToken(user), user)
            : throw new EntityGraphQLException(result.Error!);
}
