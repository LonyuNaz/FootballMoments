namespace FootballMoments.EntityFramework.Models;

/// <summary>What someone answered to a question.</summary>
public class Submission
{
    public Guid Id { get; set; }

    /// <summary>One text for each sub-question.</summary>
    public List<SubmissionText> Texts { get; set; } = [];

    public Guid QuestionId { get; set; }

    public Question? Question { get; set; }

    /// <summary>Null when nobody was signed in. A user can answer each question once.</summary>
    public Guid? UserId { get; set; }

    public User? User { get; set; }

    /// <summary>Null when nobody was signed in.</summary>
    public SubmissionScore? Score { get; set; }
}
