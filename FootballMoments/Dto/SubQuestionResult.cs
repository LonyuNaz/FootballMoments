using FootballMoments.EntityFramework.Models;

namespace FootballMoments.Dto;

/// <summary>How the answer to one sub-question was judged.</summary>
/// <param name="Answer">
/// The correct answer that was matched. If none was, the sub-question's main answer, or null if it has no answers.
/// </param>
public record SubQuestionResult(SubmissionText SubmissionText, Answer? Answer, bool IsCorrect);
