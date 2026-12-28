namespace FootballMoments.EntityFramework.Models;

/// <summary>
/// Keeps a user signed in on one device. Every use replaces its secret, so there is one row per device, and deleting the
/// row ends the session.
/// </summary>
public class RefreshToken
{
    public Guid Id { get; set; }

    public Guid UserId { get; set; }

    public User? User { get; set; }

    /// <summary>A hash, so that nobody who can read the database can sign in with it.</summary>
    public required string SecretHash { get; set; }

    /// <summary>The hash before the last use, or null when it hasn't been used yet.</summary>
    public string? PreviousSecretHash { get; set; }

    /// <summary>UTC. When PreviousSecretHash was replaced.</summary>
    public DateTime? ReplacedAt { get; set; }

    /// <summary>UTC. Moves ahead with every use.</summary>
    public DateTime ExpiresAt { get; set; }
}
