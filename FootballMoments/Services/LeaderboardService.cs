using FootballMoments.Dto;
using FootballMoments.EntityFramework.Context;
using FootballMoments.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace FootballMoments.Services;

public class LeaderboardService(FootballMomentsDbContext db, IDailyChallengeService dailyChallenges) : ILeaderboardService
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

    public async Task<RankingResult> GetRanking(RankingPeriod period, bool friendsOnly, DateOnly today, Guid userId)
    {
        var scores = Scores(period, today);
        // The number of challenges is only known where the points are added up from the submissions.
        var showPlayed = period != RankingPeriod.AllTime;
        return friendsOnly
            ? await AmongFriends(scores, showPlayed, userId)
            : await AmongEveryone(scores, showPlayed, userId);
    }

    /// <summary>One row for every user with points in the period.</summary>
    private IQueryable<ScoreRow> Scores(RankingPeriod period, DateOnly today)
    {
        if (period == RankingPeriod.AllTime)
            return db.UserTotalScores.Select(t => new ScoreRow { UserId = t.UserId, Total = t.TotalScore, Played = 0 });

        // Nobody's date can be later than this, so a wrong date can't move the period ahead.
        var latestDate = dailyChallenges.LatestVisibleDate(signedIn: true);
        if (today > latestDate)
            today = latestDate;
        var from = period == RankingPeriod.Week
            // Monday. DayOfWeek starts on Sunday.
            ? DateOnly.FromDayNumber(Math.Max(0, today.DayNumber - ((int)today.DayOfWeek + 6) % 7))
            : new DateOnly(today.Year, today.Month, 1);

        // Submissions have no date of their own, so the date of the challenge decides. Only points that also went
        // into the total count, which leaves out challenges that were answered later as practice.
        return db.SubmissionScores
            .Where(s => s.CountsForTotal && s.Submission!.UserId != null &&
                s.Submission.Question!.DailyChallenge!.ChallengeDate >= from &&
                s.Submission.Question.DailyChallenge.ChallengeDate <= today)
            .GroupBy(s => s.Submission!.UserId!.Value)
            .Select(g => new ScoreRow { UserId = g.Key, Total = g.Sum(s => (long)s.Score), Played = g.Count() });
    }

    private async Task<RankingResult> AmongEveryone(IQueryable<ScoreRow> scores, bool showPlayed, Guid userId)
    {
        var top = await scores
            .Join(db.Users, s => s.UserId, u => u.Id, (s, u) => new { u.Id, u.DisplayName, s.Total, s.Played })
            .OrderByDescending(r => r.Total).ThenBy(r => r.DisplayName).ThenBy(r => r.Id)
            .Take(Size)
            .ToListAsync();
        var entries = top
            .Select(r => new LeaderboardEntry(
                1 + top.Count(o => o.Total > r.Total), r.DisplayName, r.Total, showPlayed ? r.Played : null))
            .ToList();

        var me = entries.ElementAtOrDefault(top.FindIndex(r => r.Id == userId));
        if (me is null && await scores.Where(s => s.UserId == userId).FirstOrDefaultAsync() is { } mine)
        {
            var displayName = await db.Users.Where(u => u.Id == userId).Select(u => u.DisplayName).SingleAsync();
            var better = await scores.CountAsync(s => s.Total > mine.Total);
            me = new LeaderboardEntry(1 + better, displayName, mine.Total, showPlayed ? mine.Played : null);
        }

        return new RankingResult(entries, me, await scores.CountAsync());
    }

    private async Task<RankingResult> AmongFriends(IQueryable<ScoreRow> scores, bool showPlayed, Guid userId)
    {
        // A user can have 50 friends at most, so this stays small.
        var ids = await db.Friendships.Where(f => f.UserId == userId).Select(f => f.FriendId).ToListAsync();
        ids.Add(userId);
        var users = await db.Users.Where(u => ids.Contains(u.Id)).Select(u => new { u.Id, u.DisplayName }).ToListAsync();
        var byUser = (await scores.Where(s => ids.Contains(s.UserId)).ToListAsync()).ToDictionary(s => s.UserId);

        // Friends without points are on the list too, at the bottom.
        var rows = users
            .Select(u => new { u.Id, u.DisplayName, Score = byUser.GetValueOrDefault(u.Id) })
            .OrderByDescending(r => r.Score?.Total ?? 0).ThenBy(r => r.DisplayName, StringComparer.OrdinalIgnoreCase)
            .ToList();
        var entries = rows
            .Select(r => new LeaderboardEntry(
                1 + rows.Count(o => (o.Score?.Total ?? 0) > (r.Score?.Total ?? 0)),
                r.DisplayName,
                r.Score?.Total ?? 0,
                showPlayed ? r.Score?.Played ?? 0 : null))
            .ToList();

        return new RankingResult(entries, entries.ElementAtOrDefault(rows.FindIndex(r => r.Id == userId)), rows.Count);
    }

    private class ScoreRow
    {
        public Guid UserId { get; init; }
        public long Total { get; init; }
        public int Played { get; init; }
    }
}
