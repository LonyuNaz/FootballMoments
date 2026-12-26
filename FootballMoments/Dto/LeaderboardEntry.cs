namespace FootballMoments.Dto;

/// <summary>One user on the leaderboard. Everyone who is signed in can see this, so it has no email.</summary>
/// <param name="Rank">Starts at 1. Users with the same score share a rank.</param>
public record LeaderboardEntry(int Rank, string DisplayName, long TotalScore);
