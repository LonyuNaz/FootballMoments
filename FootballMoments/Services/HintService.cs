using FootballMoments.Dto;
using FootballMoments.EntityFramework.Context;
using FootballMoments.EntityFramework.Models;
using FootballMoments.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace FootballMoments.Services;

public class HintService(
    FootballMomentsDbContext db,
    IDailyChallengeService dailyChallenges,
    IQuestionImageService images) : IHintService
{
    public async Task<HintResult> UseHint(Guid hintId, User? user)
    {
        var hint = await dailyChallenges.PlayableQuestions(signedIn: user is not null)
            .SelectMany(q => q.Hints)
            .Include(h => h.Answer)
            .SingleOrDefaultAsync(h => h.Id == hintId);
        if (hint?.Answer is null)
            return new HintResult(null, "Hint not found.");

        // Otherwise it would be unclear which image replaces the question's. Hints without an image still work.
        if (!string.IsNullOrWhiteSpace(hint.Answer.BlobUri) &&
            await db.HintAnswers.CountAsync(
                a => a.Hint!.QuestionId == hint.QuestionId && !string.IsNullOrWhiteSpace(a.BlobUri)) > 1)
            return new HintResult(null, "This hint can't be used, because its question has more than one hint with an image.");

        var userId = user?.Id;
        if (userId is null || await db.UserHintSubmissions.AnyAsync(u => u.HintId == hintId && u.UserId == userId))
            return new HintResult(Reveal(hint.Answer));

        // The score is already final by then.
        if (await db.Submissions.AnyAsync(s => s.QuestionId == hint.QuestionId && s.UserId == userId))
            return new HintResult(null, "You can't use hints after submitting your answers.");

        db.UserHintSubmissions.Add(new UserHintSubmission
        {
            UserId = userId.Value,
            HintId = hintId,
            QuestionId = hint.QuestionId,
        });

        try
        {
            await db.SaveChangesAsync();
        }
        // Exception filters can't await.
        catch (DbUpdateException) when (db.UserHintSubmissions.Any(u => u.HintId == hintId && u.UserId == userId))
        {
            // The same hint was used twice at once, such as from two tabs. It only counts once.
        }

        return new HintResult(Reveal(hint.Answer));
    }

    public async Task<List<UsedHint>> GetUsedHints(Guid questionId, Guid? userId)
    {
        if (userId is null)
            return [];

        var answers = await db.UserHintSubmissions
            .Where(u => u.QuestionId == questionId && u.UserId == userId)
            .OrderBy(u => u.Hint!.Penalty).ThenBy(u => u.Hint!.Content)
            .Select(u => u.Hint!.Answer!)
            .ToListAsync();
        return [.. answers.Select(Reveal)];
    }

    private UsedHint Reveal(HintAnswer answer) => new(answer.HintId, answer.Content, images.GetUrl(answer.BlobUri));
}
