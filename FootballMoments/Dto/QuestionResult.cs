using FootballMoments.EntityFramework.Models;

namespace FootballMoments.Dto;

/// <summary>Holds either the question, or a message explaining why there is none.</summary>
public record QuestionResult(Question? Question, string? Error = null);
