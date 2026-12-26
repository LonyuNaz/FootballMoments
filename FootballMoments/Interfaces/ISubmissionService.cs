using FootballMoments.Dto;
using FootballMoments.EntityFramework.Models;

namespace FootballMoments.Interfaces;

public interface ISubmissionService
{
    /// <summary>
    /// Validates, stores and judges the answers to a question, which must be playable for the user. The score for a
    /// Daily Challenge is added to the user's total.
    /// </summary>
    /// <param name="inputs">One for each of the question's sub-questions.</param>
    /// <param name="user">Who answered, loaded from the same DbContext, or null when nobody was signed in.</param>
    /// <param name="isDailyChallenge">
    /// Whether it was answered as the Daily Challenge, and not as a random question. Ignored if the question isn't
    /// today's challenge.
    /// </param>
    Task<SubmissionResult> AddSubmission(
        Guid questionId, List<SubQuestionInput> inputs, User? user, bool isDailyChallenge);

    /// <summary>The user's earlier submission for a question, judged again, or null if there is none.</summary>
    Task<SubmissionResult?> GetSubmission(Guid questionId, Guid? userId);
}
