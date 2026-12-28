using FootballMoments.Dto;
using FootballMoments.EntityFramework.Context;
using FootballMoments.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace FootballMoments.Services;

public class AlbumService(FootballMomentsDbContext db, IDailyChallengeService dailyChallenges) : IAlbumService
{
    private const int DaysShown = 28;

    public async Task<AlbumResult> GetAlbum(DateOnly today, Guid userId)
    {
        // Nobody's date can be later than this, so a wrong date can't show a future challenge.
        var latestDate = dailyChallenges.LatestVisibleDate(signedIn: true);
        if (today > latestDate)
            today = latestDate;

        // Submissions have no date of their own, so a challenge counts as collected whenever it was answered.
        var challenges = await db.DailyChallenges
            .Where(c => c.ChallengeDate <= today && c.Question!.IsVerified)
            .OrderByDescending(c => c.ChallengeDate)
            .Select(c => new
            {
                c.ChallengeDate,
                c.Question!.Reward,
                Played = c.Question.Submissions.Any(s => s.UserId == userId),
                Score = c.Question.Submissions.Where(s => s.UserId == userId).Select(s => (int?)s.Score!.Score).FirstOrDefault(),
            })
            .ToListAsync();

        var streak = 0;
        foreach (var challenge in challenges)
        {
            if (challenge.Played)
                streak++;
            // Today's can still be answered.
            else if (challenge.ChallengeDate != today)
                break;
        }

        var byDate = challenges.ToDictionary(c => c.ChallengeDate);
        var days = Enumerable.Range(0, DaysShown)
            .Select(daysAgo => today.AddDays(daysAgo - (DaysShown - 1)))
            .Select(date => byDate.TryGetValue(date, out var c)
                ? new AlbumDay(date, HasChallenge: true, c.Played, c.Played ? c.Score ?? 0 : null, c.Reward)
                : new AlbumDay(date, HasChallenge: false, Played: false, Score: null, Reward: null))
            .ToList();

        return new AlbumResult(streak, days);
    }
}
