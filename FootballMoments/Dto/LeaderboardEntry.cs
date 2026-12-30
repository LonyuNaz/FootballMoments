namespace FootballMoments.Dto;

/// <summary>One user on the leaderboard. Everyone who is signed in can see this, so it has no email.</summary>
/// <param name="Rank">Starts at 1. Users with the same score share a rank.</param>
/// <param name="Played">How many Daily Challenges the points are from. Null where that isn't known: for all time.</param>
public record LeaderboardEntry(int Rank, string DisplayName, long TotalScore, int? Played = null);
