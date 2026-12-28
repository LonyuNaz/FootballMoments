using FootballMoments.EntityFramework.Context;
using FootballMoments.EntityFramework.Models;

namespace FootballMoments.Api.Seeding;

/// <summary>Adds sample challenges, for development only.</summary>
public static class DailyChallengeSeeder
{
    /// <summary>Adds a question for today, yesterday and 3 days ago. These dates must not have one yet.</summary>
    public static async Task SeedAsync(FootballMomentsDbContext db)
    {
        var today = DateOnly.FromDateTime(DateTime.Today);

        // Yesterday's is the one that visitors who aren't signed in get to see.
        foreach (var date in new[] { today, today.AddDays(-1), today.AddDays(-3) })
            db.DailyChallenges.Add(new DailyChallenge { ChallengeDate = date, Question = SampleQuestion() });

        await db.SaveChangesAsync();
    }

    private static Question SampleQuestion() => new()
    {
        IsVerified = true,
        Reward = 10,
        Image = new QuestionImage
        {
            BlobUri = "giovanni.png"
        },
        Hints =
        [
            new Hint
            {
                Content = "Which tournament was this match part of?",
                Penalty = 2,
                Answer = new HintAnswer { Content = "This was during a World Cup match" },
            },
            new Hint
            {
                Content = "With which body part was this goal scored?",
                Penalty = 3,
                Answer = new HintAnswer { Content = "This goal was scored with the left foot" },
            },
            new Hint
            {
                Content = "Show the shirt colours of both teams",
                Penalty = 4,
                Answer = new HintAnswer { Content = "Orange vs Blue", BlobUri = "giovanni_shirts.png" },
            }
        ],
        SubQuestions =
        [
            new SubQuestion
            {
                Position = 1,
                Text = "Who scored this goal?",
                Answers =
                [
                    new Answer { Text = "Giovanni van Bronckhorst", IsMainAnswer = true },
                    new Answer { Text = "van Bronckhorst" },
                    new Answer { Text = "Giovanni" },
                ],
            },
            new SubQuestion
            {
                Position = 2,
                Text = "Which team won?",
                Answers = [
                    new Answer { Text = "The Netherlands", IsMainAnswer = true },
                    new Answer { Text = "Holland" },
                    new Answer { Text = "Netherlands" }
                ],
            },
            new SubQuestion
            {
                Position = 3,
                Text = "Which team lost?",
                Answers = [new Answer { Text = "Uruguay", IsMainAnswer = true }],
            },
        ],
    };
}
