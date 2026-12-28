using FootballMoments.EntityFramework.Context;
using FootballMoments.EntityFramework.Models;
using FootballMoments.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace FootballMoments.Services;

public class DailyChallengeService(FootballMomentsDbContext db) : IDailyChallengeService
{
    // Submitting reveals the answer, so without this delay anyone could look up today's answer before signing in.
    private const int AnonymousDelayInDays = 1;

    public async Task<DailyChallenge?> GetChallenge(DateOnly today, bool signedIn)
    {
        var date = ForVisitor(today, signedIn);
        if (date > LatestVisibleDate(signedIn))
            return null;

        return await db.DailyChallenges
            .Include(c => c.Question!.Image)
            .Include(c => c.Question!.SubQuestions.OrderBy(s => s.Position))
            .Include(c => c.Question!.Hints.OrderBy(h => h.Penalty).ThenBy(h => h.Content))
            .SingleOrDefaultAsync(c => c.ChallengeDate == date && c.Question!.IsVerified);
    }

    public IQueryable<Question> PlayableQuestions(bool signedIn)
    {
        var latestDate = LatestVisibleDate(signedIn);
        return db.Questions.Where(q =>
            q.IsVerified && (q.DailyChallenge == null ? signedIn : q.DailyChallenge.ChallengeDate <= latestDate));
    }

    // UTC+14 is where a new day starts first, so no visitor's date can be later than this.
    public DateOnly LatestVisibleDate(bool signedIn) =>
        ForVisitor(DateOnly.FromDateTime(DateTime.UtcNow.AddHours(14)), signedIn);

    // From UTC-12, where a day ends last, to UTC+14.
    public bool IsToday(DateOnly date) =>
        date >= DateOnly.FromDateTime(DateTime.UtcNow.AddHours(-12)) && date <= LatestVisibleDate(signedIn: true);

    private static DateOnly ForVisitor(DateOnly today, bool signedIn) =>
        signedIn || today.DayNumber < AnonymousDelayInDays ? today : today.AddDays(-AnonymousDelayInDays);
}
