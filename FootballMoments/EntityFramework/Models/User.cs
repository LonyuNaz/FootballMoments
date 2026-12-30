using System.Globalization;
using System.Text;

namespace FootballMoments.EntityFramework.Models;

public class User
{
    public Guid Id { get; set; }

    /// <summary>Stored trimmed and lower-cased so the unique index is effectively case-insensitive.</summary>
    public required string Email { get; set; }

    /// <summary>What other users see. No two users can have names that look the same.</summary>
    public required string DisplayName { get; set; }

    /// <summary>Only for comparing names. Always follows from DisplayName, and is stored for its unique index.</summary>
    public string NormalizedDisplayName
    {
        get => NormalizeDisplayName(DisplayName);
        // Entity Framework needs a setter to map the column.
        private set { }
    }

    public required string PasswordHash { get; set; }

    public UserRole Role { get; set; }

    /// <summary>
    /// The code in this user's invite link. Whoever opens the link becomes their friend. Null until they ask for it.
    /// </summary>
    public string? FriendCode { get; set; }

    public DateTime CreatedAt { get; set; }

    /// <summary>Drops capitals, spaces and invisible characters, and replaces variants such as "ａ" with "a".</summary>
    public static string NormalizeDisplayName(string displayName) =>
        string.Concat(displayName.Normalize(NormalizationForm.FormKC).ToLowerInvariant()
            .Where(c => !char.IsWhiteSpace(c) && char.GetUnicodeCategory(c) != UnicodeCategory.Format));
}
