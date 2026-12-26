namespace FootballMoments.EntityFramework.Models;

/// <summary>What someone answered to one sub-question.</summary>
public class SubmissionText
{
    public Guid Id { get; set; }

    public required string Text { get; set; }

    public Guid SubmissionId { get; set; }

    public Submission? Submission { get; set; }

    public Guid SubQuestionId { get; set; }

    public SubQuestion? SubQuestion { get; set; }
}
