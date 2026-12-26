using System.Security.Claims;
using EntityGraphQL.Schema;
using FootballMoments.EntityFramework.Context;
using Microsoft.EntityFrameworkCore;

namespace FootballMoments.Api.Auth;

/// <summary>
/// Checks GraphQL roles against the user's current role in the database, looked up once per operation
/// and again for each live event.
/// Roles are deliberately not in the token: tokens last an hour and a WebSocket keeps the identity it was
/// opened with, so either could go on granting a role that has since been taken away.
/// </summary>
public class DatabaseRoleAuthorization(IHttpContextAccessor httpContextAccessor) : RoleBasedAuthorization
{
    public override async ValueTask<IGqlAuthorizationService> PrepareForRequestAsync(
        ISchemaProvider schema, ClaimsPrincipal? user, CancellationToken cancellationToken = default)
    {
        if (user.GetUserId() is not { } userId)
            return new ForRole(null);

        await using var scope = httpContextAccessor.HttpContext!.RequestServices.CreateAsyncScope();
        return new ForRole(await RoleOf(scope, userId).SingleOrDefaultAsync(cancellationToken));
    }

    /// <summary>
    /// Called without preparation when EntityGraphQL delivers a subscription event. Failing here ends the
    /// subscription with an error, which is what cuts off users who were demoted while connected.
    /// </summary>
    public override bool IsAuthorized(ClaimsPrincipal? user, RequiredAuthorization? requiredAuthorization)
    {
        if (requiredAuthorization is null)
            return true;
        if (user.GetUserId() is not { } userId)
            return false;

        using var scope = httpContextAccessor.HttpContext!.RequestServices.CreateScope();
        return new ForRole(RoleOf(scope, userId).SingleOrDefault()).IsAuthorized(user, requiredAuthorization);
    }

    private static IQueryable<string> RoleOf(IServiceScope scope, Guid userId) =>
        scope.ServiceProvider.GetRequiredService<FootballMomentsDbContext>().Users
            .Where(u => u.Id == userId)
            .Select(u => u.Role.ToString());

    private class ForRole(string? role) : RoleBasedAuthorization
    {
        public override bool IsAuthorized(ClaimsPrincipal? user, RequiredAuthorization? requiredAuthorization) =>
            requiredAuthorization is null ||
            (role is not null && (requiredAuthorization.GetRoles()?.All(anyOf => anyOf.Contains(role)) ?? true));
    }
}
