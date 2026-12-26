namespace FootballMoments.Dto;

/// <summary>Everything about a question, including the answers, for whoever verifies it.</summary>
/// <param name="ChallengeDate">The date that was chosen when the question was created, or null.</param>
/// <param name="SubQuestions">In the order they are shown.</param>
/// <param name="TakenDates">The dates that already have another question.</param>
public record UnverifiedQuestion(
    Guid Id,
    int Reward,
    DateOnly? ChallengeDate,
    BlobImage? Image,
    List<UnverifiedSubQuestion> SubQuestions,
    List<UnverifiedHint> Hints,
    List<DateOnly> TakenDates);

public record UnverifiedSubQuestion(Guid Id, string Text, List<UnverifiedAnswer> Answers);

public record UnverifiedAnswer(Guid Id, string Text, bool IsMainAnswer);

/// <param name="AnswerImage">The image that replaces the question's once the hint is used, or null.</param>
public record UnverifiedHint(Guid Id, string Content, int Penalty, string? Answer, BlobImage? AnswerImage);

/// <param name="Url">Where to load the image from, or null if storage isn't set up correctly.</param>
public record BlobImage(string BlobUri, string? Url);
