namespace FootballMoments.Dto;

/// <summary>Which Daily Challenges a ranking counts, by their date.</summary>
public enum RankingPeriod
{
    /// <summary>Monday to Sunday.</summary>
    Week,
    Month,
    AllTime,
}

/// <summary>A leaderboard for one period, among everyone or among the user's friends.</summary>
/// <param name="Entries">Best first. Among everyone the first 10; among friends all of them and the user.</param>
/// <param name="Me">The user's own place, also when it is below the entries. Null if they have no points in it.</param>
/// <param name="Players">How many users the ranking has in all.</param>
public record RankingResult(List<LeaderboardEntry> Entries, LeaderboardEntry? Me, int Players);
