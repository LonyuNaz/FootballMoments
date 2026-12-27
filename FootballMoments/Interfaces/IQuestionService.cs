using FootballMoments.Dto;
using FootballMoments.EntityFramework.Models;

namespace FootballMoments.Interfaces;

public interface IQuestionService
{
    /// <summary>
    /// Validates and stores a question with its sub-questions, answers and hints. It is always unverified. The caller
    /// must check that the current user is allowed to do this.
    /// </summary>
    Task<QuestionResult> CreateQuestion(CreateQuestionInput input);

    /// <summary>
    /// The first question that still has to be verified, or null if there is none. Contains the answers, so the caller
    /// must check that the current user is allowed to see it.
    /// </summary>
    Task<UnverifiedQuestion?> GetFirstUnverified();

    /// <summary>
    /// Makes a question available to players. The caller must check that the current user is allowed to do this.
    /// </summary>
    /// <param name="challengeDate">The day the question is asked, or null to not schedule it.</param>
    Task<QuestionResult> VerifyQuestion(Guid questionId, DateOnly? challengeDate);

    /// <summary>
    /// Deletes an unverified question with everything that belongs to it, except its image files in the blob storage.
    /// The caller must check that the current user is allowed to do this.
    /// </summary>
    /// <returns>False if there is no unverified question with this id.</returns>
    Task<bool> DenyQuestion(Guid questionId);

    /// <summary>
    /// A random verified question that the user hasn't answered yet and that isn't the challenge of today or a later day,
    /// or null if there is none.
    /// </summary>
    /// <param name="today">Today's date where the user is.</param>
    /// <param name="previousId">The question the user just saw. It only comes back if there is no other one.</param>
    Task<Question?> GetRandomQuestion(DateOnly today, Guid userId, Guid? previousId);
}
