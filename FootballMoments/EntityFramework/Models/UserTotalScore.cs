namespace FootballMoments.EntityFramework.Models;

/// <summary>All points a user got for Daily Challenges. Created with the first one they answer.</summary>
public class UserTotalScore
{
    public Guid Id { get; set; }

    public Guid UserId { get; set; }

    public User? User { get; set; }

    public long TotalScore { get; set; }
}
