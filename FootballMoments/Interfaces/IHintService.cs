using FootballMoments.Dto;
using FootballMoments.EntityFramework.Models;

namespace FootballMoments.Interfaces;

public interface IHintService
{
    /// <summary>
    /// Reveals the answer to a hint, whose question must be playable for the user. For a signed-in user it is also
    /// recorded, which lowers the score of their submission.
    /// </summary>
    /// <param name="user">Who uses the hint, or null when nobody was signed in.</param>
    Task<HintResult> UseHint(Guid hintId, User? user);

    /// <summary>The hints of a question that the user has used, in the order the hints are shown.</summary>
    Task<List<UsedHint>> GetUsedHints(Guid questionId, Guid? userId);
}
