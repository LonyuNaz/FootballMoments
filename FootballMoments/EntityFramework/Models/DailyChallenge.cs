namespace FootballMoments.EntityFramework.Models;

public class DailyChallenge
{
    public Guid Id { get; set; }

    public Guid QuestionId { get; set; }

    public Question? Question { get; set; }

    public DateOnly ChallengeDate { get; set; }
}
