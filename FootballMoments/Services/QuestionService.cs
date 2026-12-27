using FootballMoments.Dto;
using FootballMoments.EntityFramework.Context;
using FootballMoments.EntityFramework.Models;
using FootballMoments.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace FootballMoments.Services;

public class QuestionService(
    FootballMomentsDbContext db,
    IDailyChallengeService dailyChallenges,
    IQuestionImageService images) : IQuestionService
{
    private const int MaxTextLength = 500;
    private const int MaxPoints = 10_000;
    private const string DateTaken = "There is already a question for this date.";

    public async Task<QuestionResult> CreateQuestion(CreateQuestionInput input)
    {
        if (Validate(input) is { } error)
            return new QuestionResult(null, error);

        var date = input.ChallengeDate;
        if (date is not null && await db.DailyChallenges.AnyAsync(c => c.ChallengeDate == date))
            return new QuestionResult(null, DateTaken);

        var question = new Question
        {
            IsVerified = false,
            Reward = input.Reward,
            Image = Optional(input.ImageBlobUri) is { } blobUri ? new QuestionImage { BlobUri = blobUri } : null,
            DailyChallenge = date is null ? null : new DailyChallenge { ChallengeDate = date.Value },
            SubQuestions =
            [
                .. input.SubQuestions.Select((s, index) => new SubQuestion
                {
                    Position = index + 1,
                    Text = s.Text.Trim(),
                    Answers = [.. s.Answers.Select(a => new Answer { Text = a.Text.Trim(), IsMainAnswer = a.IsMainAnswer })],
                }),
            ],
            Hints =
            [
                .. input.Hints.Select(h => new Hint
                {
                    Content = h.Content.Trim(),
                    Penalty = h.Penalty,
                    Answer = new HintAnswer { Content = h.Answer.Trim(), BlobUri = Optional(h.AnswerBlobUri) },
                }),
            ],
        };
        db.Questions.Add(question);

        try
        {
            await db.SaveChangesAsync();
        }
        // Exception filters can't await.
        catch (DbUpdateException) when (date is not null && db.DailyChallenges.Any(c => c.ChallengeDate == date))
        {
            // Someone else took the date between the check and the insert.
            return new QuestionResult(null, DateTaken);
        }

        return new QuestionResult(question);
    }

    public async Task<UnverifiedQuestion?> GetFirstUnverified()
    {
        // Any fixed order will do, as long as the same question comes back until it is verified.
        var question = await db.Questions
            .AsNoTracking()
            .Include(q => q.Image)
            .Include(q => q.DailyChallenge)
            .Include(q => q.SubQuestions.OrderBy(s => s.Position)).ThenInclude(s => s.Answers)
            .Include(q => q.Hints.OrderBy(h => h.Penalty).ThenBy(h => h.Content)).ThenInclude(h => h.Answer)
            .Where(q => !q.IsVerified)
            .OrderBy(q => q.Id)
            .FirstOrDefaultAsync();
        if (question is null)
            return null;

        var takenDates = await db.DailyChallenges
            .Where(c => c.QuestionId != question.Id)
            .Select(c => c.ChallengeDate)
            .ToListAsync();

        return new UnverifiedQuestion(
            question.Id,
            question.Reward,
            question.DailyChallenge?.ChallengeDate,
            ToImage(question.Image?.BlobUri),
            [
                .. question.SubQuestions.Select(s => new UnverifiedSubQuestion(
                    s.Id, s.Text, [.. s.Answers.Select(a => new UnverifiedAnswer(a.Id, a.Text, a.IsMainAnswer))])),
            ],
            [
                .. question.Hints.Select(h => new UnverifiedHint(
                    h.Id, h.Content, h.Penalty, h.Answer?.Content, ToImage(h.Answer?.BlobUri))),
            ],
            takenDates);
    }

    public async Task<QuestionResult> VerifyQuestion(Guid questionId, DateOnly? challengeDate)
    {
        var question = await db.Questions
            .Include(q => q.DailyChallenge)
            .SingleOrDefaultAsync(q => q.Id == questionId);
        if (question is null)
            return new QuestionResult(null, "Question not found.");
        if (question.IsVerified)
            return new QuestionResult(null, "This question has already been verified.");
        if (challengeDate is not null && await IsTaken(challengeDate.Value).AnyAsync())
            return new QuestionResult(null, DateTaken);

        question.IsVerified = true;
        if (challengeDate is null)
            question.DailyChallenge = null;
        else if (question.DailyChallenge is null)
            question.DailyChallenge = new DailyChallenge { ChallengeDate = challengeDate.Value };
        else
            question.DailyChallenge.ChallengeDate = challengeDate.Value;

        try
        {
            await db.SaveChangesAsync();
        }
        // Exception filters can't await.
        catch (DbUpdateException) when (challengeDate is not null && IsTaken(challengeDate.Value).Any())
        {
            // Another question took the date between the check and the update.
            return new QuestionResult(null, DateTaken);
        }

        return new QuestionResult(question);

        IQueryable<DailyChallenge> IsTaken(DateOnly date) =>
            db.DailyChallenges.Where(c => c.ChallengeDate == date && c.QuestionId != questionId);
    }

    public async Task<bool> DenyQuestion(Guid questionId)
    {
        // One statement, so a question that is verified at the same moment can't be deleted. The database deletes the
        // sub-questions, answers, hints, challenge date and image reference along with it.
        var deleted = await db.Questions.Where(q => q.Id == questionId && !q.IsVerified).ExecuteDeleteAsync();
        return deleted > 0;
    }

    public async Task<Question?> GetRandomQuestion(DateOnly today, Guid userId, Guid? previousId)
    {
        // Nobody's date can be later than this, so a wrong date can't reveal a future question.
        var latestDate = dailyChallenges.LatestVisibleDate(signedIn: true);
        if (today > latestDate)
            today = latestDate;

        var candidates = db.Questions
            .Where(q => q.IsVerified && (q.DailyChallenge == null || q.DailyChallenge.ChallengeDate < today))
            .Where(q => !q.Submissions.Any(s => s.UserId == userId));
        var others = candidates.Where(q => q.Id != previousId);
        if (previousId is not null && await others.AnyAsync())
            candidates = others;

        // Not ordered by a random number, because SQL Server uses the same one for every row.
        var position = Random.Shared.Next(await candidates.CountAsync());
        var id = await candidates.OrderBy(q => q.Id).Skip(position).Select(q => (Guid?)q.Id).FirstOrDefaultAsync();
        if (id is null)
            return null;

        return await db.Questions
            .Include(q => q.Image)
            .Include(q => q.SubQuestions.OrderBy(s => s.Position))
            .Include(q => q.Hints.OrderBy(h => h.Penalty).ThenBy(h => h.Content))
            .SingleOrDefaultAsync(q => q.Id == id);
    }

    private BlobImage? ToImage(string? blobUri) =>
        string.IsNullOrWhiteSpace(blobUri) ? null : new BlobImage(blobUri, images.GetUrl(blobUri));

    /// <summary>A message for the user, or null when everything is valid.</summary>
    private static string? Validate(CreateQuestionInput input)
    {
        if (input.Reward is < 0 or > MaxPoints)
            return $"The reward must be between 0 and {MaxPoints} points.";
        if (input.ImageBlobUri?.Length > MaxTextLength)
            return $"The image can be at most {MaxTextLength} characters.";
        if (input.SubQuestions.Count == 0)
            return "Add at least one sub-question.";

        foreach (var (index, subQuestion) in input.SubQuestions.Index())
        {
            var name = $"Sub-question {index + 1}";
            if (!IsFilledIn(subQuestion.Text))
                return $"{name} needs a text of at most {MaxTextLength} characters.";
            if (subQuestion.Answers.Count == 0)
                return $"{name} needs at least one answer.";
            if (subQuestion.Answers.Any(a => !IsFilledIn(a.Text) || !Answer.IsAllowed(a.Text.Trim())))
                return $"The answers to sub-question {index + 1} can only contain letters, numbers, spaces and dashes.";
            if (subQuestion.Answers.Count(a => a.IsMainAnswer) != 1)
                return $"{name} needs exactly one main answer.";
        }

        foreach (var (index, hint) in input.Hints.Index())
        {
            var name = $"Hint {index + 1}";
            if (!IsFilledIn(hint.Content) || !IsFilledIn(hint.Answer))
                return $"{name} needs a text and an answer of at most {MaxTextLength} characters.";
            if (hint.Penalty is < 0 or > MaxPoints)
                return $"The penalty of hint {index + 1} must be between 0 and {MaxPoints} points.";
            if (hint.AnswerBlobUri?.Length > MaxTextLength)
                return $"The image of hint {index + 1} can be at most {MaxTextLength} characters.";
        }

        // HintService refuses these hints.
        if (input.Hints.Count(h => Optional(h.AnswerBlobUri) is not null) > 1)
            return "Only one hint can have an image.";

        return null;
    }

    private static bool IsFilledIn(string text) => !string.IsNullOrWhiteSpace(text) && text.Trim().Length <= MaxTextLength;

    private static string? Optional(string? text) => string.IsNullOrWhiteSpace(text) ? null : text.Trim();
}
