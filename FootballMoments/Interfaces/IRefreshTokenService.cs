using FootballMoments.Dto;

namespace FootballMoments.Interfaces;

/// <summary>Lets users stay signed in for longer than an access token lasts.</summary>
public interface IRefreshTokenService
{
    /// <summary>Returns a token that can be used once to get a new access token. The caller must have checked the user's password.</summary>
    Task<string> Create(Guid userId);

    /// <summary>
    /// Finds the user of a token and replaces the token. Null if it is unknown or expired, or was used before. Someone else may
    /// have a copy in that last case, so it also ends the session for whoever has the newer token.
    /// </summary>
    Task<RefreshResult?> Use(string refreshToken);

    /// <summary>Ends the session that the token belongs to, if there still is one.</summary>
    Task Revoke(string refreshToken);
}
