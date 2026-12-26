using FootballMoments.EntityFramework.Models;

namespace FootballMoments.Dto;

/// <summary>Holds either the user, or a message explaining why there is none.</summary>
public record UserResult(User? User, string? Error = null);
