using FootballMoments.Dto;

namespace FootballMoments.Interfaces;

public interface ILeaderboardService
{
    /// <summary>The 10 users with the highest total score, best first.</summary>
    Task<List<LeaderboardEntry>> GetTopUsers();

    /// <summary>The points for Daily Challenges answered on their own day, added up for a period.</summary>
    /// <param name="friendsOnly">Only the user and their friends, including those without points.</param>
    /// <param name="today">The date where the user is. A date that nobody can have yet is moved back.</param>
    Task<RankingResult> GetRanking(RankingPeriod period, bool friendsOnly, DateOnly today, Guid userId);
}
