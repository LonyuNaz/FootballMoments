namespace FootballMoments.EntityFramework.Models;

/// <summary>A national team, club or player to offer while someone types an answer.</summary>
public class KnownName
{
    public Guid Id { get; set; }

    public required string Name { get; set; }
}
