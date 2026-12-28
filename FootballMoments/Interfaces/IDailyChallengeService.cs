using FootballMoments.EntityFramework.Models;

namespace FootballMoments.Interfaces;

public interface IDailyChallengeService
{
    /// <summary>
    /// The challenge to show, with its question, image, sub-questions and hints, or null if there is none. Signed-in users get the one for today,
    /// anonymous visitors the one for yesterday.
    /// </summary>
    /// <param name="today">Today's date where the visitor is.</param>
    Task<DailyChallenge?> GetChallenge(DateOnly today, bool signedIn);

    /// <summary>
    /// The questions that this visitor may answer and use hints of: verified ones whose challenge is visible to them,
    /// and for signed-in users also those without a challenge.
    /// </summary>
    IQueryable<Question> PlayableQuestions(bool signedIn);

    /// <summary>The newest challenge date that may be shown to this visitor.</summary>
    DateOnly LatestVisibleDate(bool signedIn);

    /// <summary>Whether it is this date right now, somewhere in the world.</summary>
    bool IsToday(DateOnly date);
}
