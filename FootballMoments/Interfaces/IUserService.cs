using FootballMoments.Dto;
using FootballMoments.EntityFramework.Models;

namespace FootballMoments.Interfaces;

public interface IUserService
{
    /// <summary>Validates the input and creates the account.</summary>
    Task<UserResult> SignUp(string email, string password, string displayName);

    /// <summary>Finds the account with this email and password.</summary>
    Task<UserResult> SignIn(string email, string password);

    /// <summary>Changes a user's role. The caller must check that the current user is allowed to do this.</summary>
    /// <param name="currentUserId">Who is making the change. They can't change their own role.</param>
    Task<UserResult> SetUserRole(Guid userId, UserRole role, Guid? currentUserId);
}
