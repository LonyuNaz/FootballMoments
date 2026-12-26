using System.Security.Claims;
using FootballMoments.EntityFramework.Context;
using FootballMoments.EntityFramework.Models;

namespace FootballMoments.Api.Auth;

public static class ClaimsPrincipalExtensions
{
    /// <summary>The signed-in user's id, or null for anonymous requests.</summary>
    public static Guid? GetUserId(this ClaimsPrincipal? principal) =>
        Guid.TryParse(principal?.FindFirstValue(ClaimTypes.NameIdentifier), out var id) ? id : null;
}

public class CurrentUser(FootballMomentsDbContext db, IHttpContextAccessor httpContextAccessor)
{
    public Guid? Id => httpContextAccessor.HttpContext?.User.GetUserId();

    /// <summary>The signed-in user, or null for anonymous requests and deleted users.</summary>
    public User? Load() => Id is { } id ? db.Users.Find(id) : null;
}
