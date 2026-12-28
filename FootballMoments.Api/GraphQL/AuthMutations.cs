using EntityGraphQL;
using EntityGraphQL.Schema;
using FootballMoments.Api.Auth;
using FootballMoments.Dto;
using FootballMoments.EntityFramework.Models;
using FootballMoments.Interfaces;

namespace FootballMoments.Api.GraphQL;

/// <param name="RefreshToken">Null unless the user wants to stay signed in.</param>
public record AuthPayload(string Token, User User, string? RefreshToken);

public class AuthMutations(IUserService userService, IRefreshTokenService refreshTokens, TokenService tokens)
{
    [GraphQLMutation("Create an account and sign in")]
    public async Task<AuthPayload> SignUp(string email, string password, string displayName, bool staySignedIn = false) =>
        await ToPayload(await userService.SignUp(email, password, displayName), staySignedIn);

    [GraphQLMutation("Sign in with an email and password")]
    public async Task<AuthPayload> SignIn(string email, string password, bool staySignedIn = false) =>
        await ToPayload(await userService.SignIn(email, password), staySignedIn);

    [GraphQLMutation("Exchange a refresh token for a new one and a new token. Null if it no longer works, so the user has to sign in")]
    public async Task<AuthPayload?> RefreshSession(string refreshToken) =>
        await refreshTokens.Use(refreshToken) is { } result
            ? new AuthPayload(tokens.CreateToken(result.User), result.User, result.RefreshToken)
            : null;

    [GraphQLMutation("Make a refresh token stop working")]
    public async Task<bool> SignOut(string refreshToken)
    {
        await refreshTokens.Revoke(refreshToken);
        return true;
    }

    private async Task<AuthPayload> ToPayload(UserResult result, bool staySignedIn) =>
        result.User is { } user
            ? new AuthPayload(tokens.CreateToken(user), user, staySignedIn ? await refreshTokens.Create(user.Id) : null)
            : throw new EntityGraphQLException(result.Error!);
}
