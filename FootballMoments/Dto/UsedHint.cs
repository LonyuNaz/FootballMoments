namespace FootballMoments.Dto;

/// <summary>What a hint reveals once it is used.</summary>
/// <param name="ImageUrl">Where to load the image from that replaces the question's, or null if there is none.</param>
public record UsedHint(Guid HintId, string Content, string? ImageUrl);
