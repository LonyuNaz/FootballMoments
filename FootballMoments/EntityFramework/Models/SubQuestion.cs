namespace FootballMoments.EntityFramework.Models;

public class SubQuestion
{
    public Guid Id { get; set; }

    public required string Text { get; set; }

    /// <summary>Sub-questions are shown from the lowest position to the highest.</summary>
    public int Position { get; set; }

    public Guid QuestionId { get; set; }

    public Question? Question { get; set; }

    public List<Answer> Answers { get; set; } = [];
}
