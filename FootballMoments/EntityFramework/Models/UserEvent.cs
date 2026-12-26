namespace FootballMoments.EntityFramework.Models;

public class UserEvent
{
    public long Id { get; set; }

    /// <summary>What happened, such as "HomePageLoaded". The frontend decides the names.</summary>
    public required string EventType { get; set; }

    /// <summary>UTC.</summary>
    public DateTime OccurredAt { get; set; }

    /// <summary>Null when nobody was signed in, such as after a failed sign in.</summary>
    public Guid? UserId { get; set; }

    public User? User { get; set; }
}
