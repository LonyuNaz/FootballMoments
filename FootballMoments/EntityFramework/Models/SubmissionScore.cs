namespace FootballMoments.EntityFramework.Models;

/// <summary>The points a signed-in user got for a submission.</summary>
public class SubmissionScore
{
    public Guid Id { get; set; }

    public Guid SubmissionId { get; set; }

    public Submission? Submission { get; set; }

    /// <summary>0 or higher, also when the penalties for hints are higher than the points for correct answers.</summary>
    public int Score { get; set; }
}
