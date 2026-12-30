using System.Data;
using FootballMoments.Dto;
using FootballMoments.EntityFramework.Context;
using FootballMoments.EntityFramework.Models;
using FootballMoments.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace FootballMoments.Services;

public class SubmissionService(
    FootballMomentsDbContext db, IDailyChallengeService dailyChallenges, IKnownNameService knownNames) : ISubmissionService
{
    private const string AlreadyAnswered = "You have already answered this question.";

    public async Task<SubmissionResult> AddSubmission(
        Guid questionId, List<SubQuestionInput> inputs, User? user, bool isDailyChallenge)
    {
        var question = await dailyChallenges.PlayableQuestions(signedIn: user is not null)
            .Include(q => q.SubQuestions).ThenInclude(s => s.Answers)
            .Include(q => q.DailyChallenge)
            .SingleOrDefaultAsync(q => q.Id == questionId);
        if (question is null || question.SubQuestions.Count == 0)
            return Failed("Question not found.");

        var subQuestionIds = question.SubQuestions.Select(s => s.Id).ToHashSet();
        if (inputs.Count != subQuestionIds.Count || !subQuestionIds.SetEquals(inputs.Select(i => i.SubQuestionId)))
            return Failed("Answer every part of the question once.");
        if (inputs.Any(i => i.Text.Trim().Length is 0 or > 500))
            return Failed("Each answer must be between 1 and 500 characters.");

        var userId = user?.Id;
        if (userId is not null && await db.Submissions.AnyAsync(s => s.QuestionId == questionId && s.UserId == userId))
            return Failed(AlreadyAnswered);

        var submission = new Submission
        {
            Id = Guid.NewGuid(),
            Question = question,
            User = user,
            Texts = [.. inputs.Select(i => new SubmissionText { SubQuestionId = i.SubQuestionId, Text = i.Text.Trim() })],
        };
        db.Submissions.Add(submission);
        var known = await knownNames.GetNames();
        if (userId is not null)
            submission.Score = new SubmissionScore { Score = await CalculateScore(question, Judge(submission, known), userId.Value) };

        var countsForTotal = submission.Score is not null && isDailyChallenge &&
            question.DailyChallenge is { } challenge && dailyChallenges.IsToday(challenge.ChallengeDate);
        // Kept with the score, so that the leaderboards for a week or a month can add up the same points.
        submission.Score?.CountsForTotal = countsForTotal;
        try
        {
            await Save(submission, countsForTotal);
        }
        // Exception filters can't await.
        catch (DbUpdateException) when (
            userId is not null && db.Submissions.Any(s => s.QuestionId == questionId && s.UserId == userId))
        {
            // The same user submitted twice at once, such as from two tabs.
            return Failed(AlreadyAnswered);
        }

        return Judge(submission, known);
    }

    public async Task<SubmissionResult?> GetSubmission(Guid questionId, Guid? userId)
    {
        if (userId is null)
            return null;

        var submission = await db.Submissions
            .Include(s => s.Texts).ThenInclude(t => t.SubQuestion!.Answers)
            .Include(s => s.Score)
            .SingleOrDefaultAsync(s => s.QuestionId == questionId && s.UserId == userId);
        return submission is null ? null : Judge(submission, await knownNames.GetNames());
    }

    /// <summary>
    /// Stores the submission and the user's new total together, or neither. Azure SQL can drop a connection at any time,
    /// so everything in here can run more than once.
    /// </summary>
    private async Task Save(Submission submission, bool countsForTotal)
    {
        UserTotalScore? newTotal = null;
        await db.Database.CreateExecutionStrategy().ExecuteAsync(async () =>
        {
            // Serializable, so that two first submissions of a user can't both create a total.
            await using var transaction = await db.Database.BeginTransactionAsync(IsolationLevel.Serializable);
            if (countsForTotal)
            {
                var score = submission.Score!.Score;
                // The database does the addition, so no other submission can get lost in between.
                var updated = await db.UserTotalScores
                    .Where(t => t.UserId == submission.UserId)
                    .ExecuteUpdateAsync(set => set.SetProperty(t => t.TotalScore, t => t.TotalScore + score));
                if (updated == 0 && newTotal is null)
                {
                    newTotal = new UserTotalScore { UserId = submission.UserId!.Value, TotalScore = score };
                    db.UserTotalScores.Add(newTotal);
                }
                else if (updated > 0 && newTotal is not null)
                {
                    // An earlier attempt failed, and another submission created the total since.
                    db.Entry(newTotal).State = EntityState.Detached;
                    newTotal = null;
                }
            }

            // Keeps the changes marked as unsaved until they are certain, so that another attempt saves them again.
            await db.SaveChangesAsync(acceptAllChangesOnSuccess: false);
            await transaction.CommitAsync();
        });
        db.ChangeTracker.AcceptAllChanges();
    }

    /// <summary>The share of the reward for the correct answers, minus the penalties of the hints the user used.
    /// Never below 0.</summary>
    private async Task<int> CalculateScore(Question question, SubmissionResult result, Guid userId)
    {
        var penalties = await db.UserHintSubmissions
            .Where(u => u.QuestionId == question.Id && u.UserId == userId)
            .SumAsync(u => u.Hint!.Penalty);
        var correct = result.Results.Count(r => r.IsCorrect);
        var points = Math.Round((decimal)question.Reward * correct / question.SubQuestions.Count, MidpointRounding.AwayFromZero);
        return Math.Max(0, (int)points - penalties);
    }

    private static SubmissionResult Judge(Submission submission, KnownNameList known) =>
        new(
            submission,
            [.. submission.Texts.OrderBy(t => t.SubQuestion!.Position).Select(t => Judge(t, known))],
            submission.Score?.Score);

    private static SubQuestionResult Judge(SubmissionText submissionText, KnownNameList known)
    {
        var answers = submissionText.SubQuestion!.Answers;
        var match = AnswerText.FindMatch(submissionText.Text, answers, a => a.Text, known);
        var answer = match ?? answers.FirstOrDefault(a => a.IsMainAnswer) ?? answers.FirstOrDefault();
        return new SubQuestionResult(submissionText, answer, IsCorrect: match is not null);
    }

    private static SubmissionResult Failed(string error) => new(null, [], Error: error);
}
