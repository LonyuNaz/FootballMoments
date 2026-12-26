namespace FootballMoments.Dto;

/// <summary>Holds either a used hint, or a message explaining why there is none.</summary>
public record HintResult(UsedHint? Hint, string? Error = null);
