using FootballMoments.Dto;

namespace FootballMoments.Interfaces;

public interface ILeaderboardService
{
    /// <summary>The 10 users with the highest total score, best first.</summary>
    Task<List<LeaderboardEntry>> GetTopUsers();
}
