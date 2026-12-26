namespace FootballMoments.EntityFramework.Models;

/// <summary>What a hint reveals when it is used.</summary>
public class HintAnswer
{
    public Guid Id { get; set; }

    public required string Content { get; set; }

    /// <summary>
    /// An image that replaces the question's once the hint is used, or null. Only one hint per question can
    /// have one. See <see cref="QuestionImage.BlobUri"/>.
    /// </summary>
    public string? BlobUri { get; set; }

    public Guid HintId { get; set; }

    public Hint? Hint { get; set; }
}
