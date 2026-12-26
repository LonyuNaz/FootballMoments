namespace FootballMoments.EntityFramework.Models;

public class Hint
{
    public Guid Id { get; set; }

    /// <summary>What the hint is about. Shown before it is used, unlike its answer.</summary>
    public required string Content { get; set; }

    /// <summary>How many points using this hint costs.</summary>
    public int Penalty { get; set; }

    public Guid QuestionId { get; set; }

    public Question? Question { get; set; }

    public HintAnswer? Answer { get; set; }
}
