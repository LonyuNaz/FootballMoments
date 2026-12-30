namespace FootballMoments.Dto;

/// <summary>Holds either the display name of the new friend, or a message explaining why nothing changed.</summary>
public record FriendResult(string? DisplayName, string? Error = null);
