using FootballMoments.EntityFramework.Context;
using FootballMoments.EntityFramework.Models;
using FootballMoments.Services;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace FootballMoments.Api.Auth;

/// <summary>Adds accounts when the API starts.</summary>
public class UserSeeder(
    FootballMomentsDbContext db,
    IPasswordHasher<User> passwordHasher,
    IConfiguration configuration,
    ILogger<UserSeeder> logger)
{
    /// <summary>Adds an account with the User role. Does nothing if the email is already registered.</summary>
    public async Task AddUserIfMissingAsync(string email, string password, string displayName)
    {
        email = UserService.NormalizeEmail(email);
        if (await db.Users.AnyAsync(u => u.Email == email))
            return;

        var user = new User
        {
            Id = Guid.NewGuid(),
            Email = email,
            DisplayName = displayName,
            PasswordHash = "",
            CreatedAt = DateTime.UtcNow,
        };
        user.PasswordHash = passwordHasher.HashPassword(user, password);
        db.Users.Add(user);
        await db.SaveChangesAsync();
    }

    /// <summary>
    /// Makes sure the account in SuperAdmin:Email / SuperAdmin:Password exists with that password and role.
    /// The password is reset if it differs, so nobody can keep the account by registering the email first.
    /// </summary>
    public async Task SeedSuperAdminAsync()
    {
        var email = configuration["SuperAdmin:Email"];
        var password = configuration["SuperAdmin:Password"];
        if (string.IsNullOrWhiteSpace(email) || string.IsNullOrEmpty(password))
        {
            logger.LogWarning("SuperAdmin:Email and SuperAdmin:Password are not set, so no superadmin was loaded.");
            return;
        }

        email = UserService.NormalizeEmail(email);
        var user = await db.Users.SingleOrDefaultAsync(u => u.Email == email);
        if (user is null)
        {
            var id = Guid.NewGuid();
            var displayName = configuration["SuperAdmin:DisplayName"] ?? "Superadmin";
            var normalizedName = User.NormalizeDisplayName(displayName);
            // Someone else having the name must not keep the API from starting.
            if (await db.Users.AnyAsync(u => u.NormalizedDisplayName == normalizedName))
                displayName += $" {id.ToString()[..8]}";

            user = new User
            {
                Id = id,
                Email = email,
                DisplayName = displayName,
                PasswordHash = "",
                CreatedAt = DateTime.UtcNow,
            };
            db.Users.Add(user);
        }

        user.Role = UserRole.SuperAdmin;
        if (user.PasswordHash == "" ||
            passwordHasher.VerifyHashedPassword(user, user.PasswordHash, password) == PasswordVerificationResult.Failed)
        {
            user.PasswordHash = passwordHasher.HashPassword(user, password);
            // Otherwise whoever knew the old password could stay signed in.
            await db.RefreshTokens.Where(t => t.UserId == user.Id).ExecuteDeleteAsync();
        }

        await db.SaveChangesAsync();
    }
}
