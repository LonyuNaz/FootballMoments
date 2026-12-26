namespace FootballMoments.Dto;

/// <summary>A new question with everything that belongs to it.</summary>
public class CreateQuestionInput
{
    /// <summary>The day the question is asked, or null to not schedule it.</summary>
    public DateOnly? ChallengeDate { get; set; }

    public int Reward { get; set; }

    /// <summary>The image shown with the question, or null.</summary>
    public string? ImageBlobUri { get; set; }

    /// <summary>In the order they are shown.</summary>
    public List<CreateSubQuestionInput> SubQuestions { get; set; } = [];

    public List<CreateHintInput> Hints { get; set; } = [];
}

public class CreateSubQuestionInput
{
    public string Text { get; set; } = "";

    /// <summary>All of these are correct. Exactly one is the main answer.</summary>
    public List<CreateAnswerInput> Answers { get; set; } = [];
}

public class CreateAnswerInput
{
    public string Text { get; set; } = "";

    public bool IsMainAnswer { get; set; }
}

public class CreateHintInput
{
    public string Content { get; set; } = "";

    public int Penalty { get; set; }

    public string Answer { get; set; } = "";

    /// <summary>The image that replaces the question's once the hint is used, or null.</summary>
    public string? AnswerBlobUri { get; set; }
}
