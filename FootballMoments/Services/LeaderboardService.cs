using FootballMoments.Dto;
using FootballMoments.EntityFramework.Context;
using FootballMoments.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace FootballMoments.Services;

public class LeaderboardService(FootballMomentsDbContext db) : ILeaderboardService
{
    private const int Size = 10;

    public async Task<List<LeaderboardEntry>> GetTopUsers()
    {
        var top = await db.UserTotalScores
            .OrderByDescending(t => t.TotalScore).ThenBy(t => t.User!.DisplayName).ThenBy(t => t.Id)
            .Take(Size)
            .Select(t => new { t.User!.DisplayName, t.TotalScore })
            .ToListAsync();
        return [.. top.Select(t => new LeaderboardEntry(1 + top.Count(o => o.TotalScore > t.TotalScore), t.DisplayName, t.TotalScore))];
    }
}
