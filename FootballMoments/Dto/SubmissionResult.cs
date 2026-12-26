using FootballMoments.EntityFramework.Models;

namespace FootballMoments.Dto;

/// <summary>Holds either the submission and how it was judged, or a message explaining why there is none.</summary>
/// <param name="Results">One for each sub-question, in the order they are shown.</param>
/// <param name="Score">The points for the submission, or null when nobody was signed in.</param>
public record SubmissionResult(
    Submission? Submission,
    List<SubQuestionResult> Results,
    int? Score = null,
    string? Error = null);
