namespace FootballMoments.Dto;

/// <summary>What a user collected: one sticker for every Daily Challenge they answered.</summary>
/// <param name="Streak">
/// How many Daily Challenges in a row the user answered, up to today's. Today's doesn't break it while it is still
/// open, and neither does a day without a challenge.
/// </param>
/// <param name="Days">The last 4 weeks, oldest first, ending today.</param>
public record AlbumResult(int Streak, List<AlbumDay> Days);

/// <param name="HasChallenge">False when no question was scheduled for this date.</param>
/// <param name="Played">Whether the user answered this date's challenge, on the day itself or later.</param>
/// <param name="Score">The points for it, or null when it wasn't played.</param>
/// <param name="Reward">The most points it could give, or null when there is no challenge.</param>
public record AlbumDay(DateOnly Date, bool HasChallenge, bool Played, int? Score, int? Reward);
