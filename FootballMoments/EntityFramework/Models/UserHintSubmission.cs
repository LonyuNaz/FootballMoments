namespace FootballMoments.EntityFramework.Models;

/// <summary>Records that a user used a hint.</summary>
public class UserHintSubmission
{
    public Guid Id { get; set; }

    public Guid UserId { get; set; }

    public User? User { get; set; }

    public Guid HintId { get; set; }

    public Hint? Hint { get; set; }

    /// <summary>The hint's question.</summary>
    public Guid QuestionId { get; set; }

    public Question? Question { get; set; }
}
