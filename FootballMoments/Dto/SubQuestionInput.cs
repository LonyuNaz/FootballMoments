namespace FootballMoments.Dto;

/// <summary>What a user entered for one sub-question.</summary>
public class SubQuestionInput
{
    public Guid SubQuestionId { get; set; }

    public string Text { get; set; } = "";
}
