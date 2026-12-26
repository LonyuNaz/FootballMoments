using System.Text.RegularExpressions;
using FootballMoments.Dto;
using FootballMoments.EntityFramework.Context;
using FootballMoments.EntityFramework.Models;
using FootballMoments.Interfaces;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace FootballMoments.Services;

public partial class UserService(FootballMomentsDbContext db, IPasswordHasher<User> passwordHasher) : IUserService
{
    private const string EmailTaken = "An account with this email already exists.";
    private const string DisplayNameTaken = "This display name is already taken.";

    public async Task<UserResult> SignUp(string email, string password, string displayName)
    {
        email = NormalizeEmail(email);
        displayName = displayName.Trim();

        if (!IsValidEmail(email))
            return Failed("Enter a valid email address.");
        if (!IsValidPassword(password))
            return Failed("Password must be 8 to 128 characters, with a lowercase letter, an uppercase letter and a number.");
        if (!IsValidDisplayName(displayName))
            return Failed("Display name must be 1 to 50 characters, with at least one letter or number.");
        if (await db.Users.AnyAsync(u => u.Email == email))
            return Failed(EmailTaken);
        var normalizedName = User.NormalizeDisplayName(displayName);
        if (await db.Users.AnyAsync(u => u.NormalizedDisplayName == normalizedName))
            return Failed(DisplayNameTaken);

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

        try
        {
            await db.SaveChangesAsync();
        }
        // Exception filters can't await.
        catch (DbUpdateException) when (db.Users.Any(u => u.Email == email))
        {
            // A concurrent sign-up claimed the email between the check and the insert.
            return Failed(EmailTaken);
        }
        catch (DbUpdateException) when (db.Users.Any(u => u.NormalizedDisplayName == normalizedName))
        {
            return Failed(DisplayNameTaken);
        }

        return new UserResult(user);
    }

    public async Task<UserResult> SignIn(string email, string password)
    {
        email = NormalizeEmail(email);
        var user = await db.Users.SingleOrDefaultAsync(u => u.Email == email);

        // One message for both cases, so the response doesn't reveal which emails are registered.
        if (user is null ||
            passwordHasher.VerifyHashedPassword(user, user.PasswordHash, password) == PasswordVerificationResult.Failed)
            return Failed("Incorrect email or password.");

        return new UserResult(user);
    }

    public async Task<UserResult> SetUserRole(Guid userId, UserRole role, Guid? currentUserId)
    {
        // Also guarantees that a superadmin always remains.
        if (userId == currentUserId)
            return Failed("You can't change your own role.");

        var user = await db.Users.SingleOrDefaultAsync(u => u.Id == userId);
        if (user is null)
            return Failed("User not found.");

        user.Role = role;
        await db.SaveChangesAsync();
        return new UserResult(user);
    }

    public static string NormalizeEmail(string email) => email.Trim().ToLowerInvariant();

    private static UserResult Failed(string error) => new(null, error);

    private static bool IsValidEmail(string email) => email.Length <= 256 && EmailRegex().IsMatch(email);

    // Without a letter or number, a name can consist of only invisible characters.
    private static bool IsValidDisplayName(string displayName) =>
        displayName.Length <= 50 && displayName.Any(char.IsLetterOrDigit) && !displayName.Any(char.IsControl) &&
        // Normalizing can turn one character into several, and an index can't hold unlimited text.
        User.NormalizeDisplayName(displayName).Length <= 100;

    private static bool IsValidPassword(string password) =>
        password.Length is >= 8 and <= 128 &&
        password.Any(char.IsLower) && password.Any(char.IsUpper) && password.Any(char.IsDigit);

    // name@domain.tld, without spaces or empty domain parts.
    [GeneratedRegex(@"\A[^@\s]+@[^@\s.]+(\.[^@\s.]+)+\z")]
    private static partial Regex EmailRegex();
}
