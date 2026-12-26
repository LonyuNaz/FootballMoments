namespace FootballMoments.EntityFramework.Models;

/// <summary>A group of sub-questions that are asked and answered together.</summary>
public class Question
{
    public Guid Id { get; set; }

    /// <summary>Whether a superadmin has approved this question. Players never see it before that.</summary>
    public bool IsVerified { get; set; }

    /// <summary>The points for answering every sub-question correctly without using hints.</summary>
    public int Reward { get; set; }

    public QuestionImage? Image { get; set; }

    public List<SubQuestion> SubQuestions { get; set; } = [];

    public List<Hint> Hints { get; set; } = [];

    public List<Submission> Submissions { get; set; } = [];

    /// <summary>The day this question is asked, or null when it isn't scheduled.</summary>
    public DailyChallenge? DailyChallenge { get; set; }
}
