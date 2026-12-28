using FootballMoments.EntityFramework.Models;

namespace FootballMoments.Dto;

/// <param name="RefreshToken">Replaces the one that was used.</param>
public record RefreshResult(User User, string RefreshToken);
