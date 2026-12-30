using EntityGraphQL.AspNet;
using EntityGraphQL.Extensions;
using EntityGraphQL.Schema;
using EntityGraphQL.Schema.FieldExtensions;
using FootballMoments.Api.Auth;
using FootballMoments.Dto;
using FootballMoments.EntityFramework.Context;
using FootballMoments.EntityFramework.Models;
using FootballMoments.Interfaces;

namespace FootballMoments.Api.GraphQL;

public static class SchemaExtensions
{
    /// <summary>Registers the GraphQL schema: its options, queries, mutations and subscriptions.</summary>
    public static IServiceCollection AddFootballMomentsSchema(this IServiceCollection services, bool isDevelopment)
    {
        services.AddGraphQLSchema((AddGraphQLOptions<FootballMomentsDbContext> options) =>
        {
            options.Builder.IgnoreProps.Add(nameof(User.PasswordHash));
            options.Builder.IgnoreProps.Add(nameof(User.NormalizedDisplayName));
            // Works like a password for becoming someone's friend. Only FriendMutations hands it out, to its owner.
            options.Builder.IgnoreProps.Add(nameof(User.FriendCode));
            options.Builder.IgnoreProps.Add(nameof(RefreshToken.SecretHash));
            options.Builder.IgnoreProps.Add(nameof(RefreshToken.PreviousSecretHash));
            options.Schema.AuthorizationService = new DatabaseRoleAuthorization(new HttpContextAccessor());
            options.Schema.IsDevelopment = isDevelopment;
            options.ConfigureSchema(ConfigureSchema);
        });
        return services;
    }

    private static void ConfigureSchema(SchemaProvider<FootballMomentsDbContext> schema)
    {
        // Every DbSet becomes a public query field, plus a singular one. Remove them all, so that a new table stays
        // private until a field is added for it below.
        foreach (var field in schema.Query().GetFields().Where(f => !f.Name.StartsWith("__")).ToList())
            schema.Query().RemoveField(field.Name);
        // Questions are public, but their correct answers and what others submitted are not.
        schema.Type<Question>().RemoveField("submissions");
        schema.Type<SubQuestion>().RemoveField("answers");
        schema.Type<Hint>().RemoveField("answer");
        // Browsers need a signed URL instead of the stored location.
        schema.Type<QuestionImage>().RemoveField("blobUri");
        schema.Type<QuestionImage>()
            .AddField("url", "Where to load the image from. Works for an hour. Null if storage isn't set up")
            .Resolve<IQuestionImageService>((image, images) => images.GetUrl(image.BlobUri));

        schema.Query()
            .AddField(
                "users",
                new { search = (string?)null },
                (db, args) => db.Users
                    .WhereWhen(u => u.Email.Contains(args.search!.Trim().ToLower()), !string.IsNullOrWhiteSpace(args.search))
                    .OrderBy(u => u.Email),
                "All users, optionally only those whose email contains the search text")
            .UseOffsetPaging(defaultPageSize: 10, maxPageSize: 10)
            .RequiresAnyRole(nameof(UserRole.SuperAdmin));
        schema.Query()
            .AddField("userEvents", db => db.UserEvents.OrderByDescending(e => e.Id), "User events, newest first")
            .UseOffsetPaging(defaultPageSize: 50, maxPageSize: 50)
            .RequiresAnyRole(nameof(UserRole.Admin), nameof(UserRole.SuperAdmin));
        schema.Query()
            .AddField(
                "dailyChallenge",
                new { today = ArgumentHelper.Required<DateOnly>() },
                "The challenge to show today, or null if there is none. Anonymous visitors get yesterday's")
            .ResolveAsync<IDailyChallengeService, CurrentUser>((db, args, challenges, currentUser) =>
                challenges.GetChallenge(args.today.Value, currentUser.Load() != null));
        schema.Query()
            .AddField(
                "randomQuestion",
                new { today = ArgumentHelper.Required<DateOnly>(), previousId = (Guid?)null },
                "A random verified question that the user hasn't answered yet, except the challenges of today and later. Null if there is none")
            .ResolveAsync<IQuestionService, CurrentUser>((db, args, questions, currentUser) =>
                questions.GetRandomQuestion(args.today.Value, currentUser.Id!.Value, args.previousId))
            .RequiresAnyRole(nameof(UserRole.User), nameof(UserRole.Admin), nameof(UserRole.SuperAdmin));
        // Innermost first, because each type refers to the ones before it.
        schema.AddType<BlobImage>(nameof(BlobImage), "An image in blob storage").AddAllFields();
        schema.AddType<UnverifiedAnswer>(nameof(UnverifiedAnswer), "A correct answer").AddAllFields();
        schema.AddType<UnverifiedSubQuestion>(nameof(UnverifiedSubQuestion), "A sub-question with its answers").AddAllFields();
        schema.AddType<UnverifiedHint>(nameof(UnverifiedHint), "A hint with its answer").AddAllFields();
        schema.AddType<UnverifiedQuestion>(nameof(UnverifiedQuestion), "A question to verify, with its answers").AddAllFields();
        schema.Query()
            .AddField("unverifiedQuestion", "The first question to verify, with its answers. Null if there is none")
            .ResolveAsync<IQuestionService>((db, questions) => questions.GetFirstUnverified())
            .RequiresAnyRole(nameof(UserRole.SuperAdmin));
        schema.Query()
            .AddField("questionImages", "The blobUris of all images that a question can use. Null if storage can't be reached")
            .ResolveAsync<IQuestionImageService>((db, images) => images.GetBlobUris())
            .RequiresAnyRole(nameof(UserRole.Admin), nameof(UserRole.SuperAdmin));
        schema.AddType<LeaderboardEntry>(nameof(LeaderboardEntry), "A user on the leaderboard").AddAllFields();
        schema.Query()
            .AddField("leaderboard", "The 10 users with the most points for Daily Challenges, best first")
            .ResolveAsync<ILeaderboardService>((db, leaderboard) => leaderboard.GetTopUsers())
            .RequiresAnyRole(nameof(UserRole.User), nameof(UserRole.Admin), nameof(UserRole.SuperAdmin));
        schema.AddEnum<RankingPeriod>(nameof(RankingPeriod), "Which Daily Challenges a ranking counts, by their date");
        schema.AddType<RankingResult>(nameof(RankingResult), "A leaderboard for one period").AddAllFields();
        schema.Query()
            .AddField(
                "ranking",
                new { period = RankingPeriod.AllTime, friendsOnly = false, today = ArgumentHelper.Required<DateOnly>() },
                "The leaderboard for a week, a month or all time, among everyone or among the signed-in user's friends")
            .ResolveAsync<ILeaderboardService, CurrentUser>((db, args, leaderboard, currentUser) =>
                leaderboard.GetRanking(args.period, args.friendsOnly, args.today.Value, currentUser.Id!.Value))
            .RequiresAnyRole(nameof(UserRole.User), nameof(UserRole.Admin), nameof(UserRole.SuperAdmin));
        schema.Query()
            .AddField(
                "answerSuggestions",
                new { search = ArgumentHelper.Required<string>() },
                "Names to offer while someone types an answer, best match first. Empty below 2 letters or numbers")
            .ResolveAsync<IAnswerSuggestionService, CurrentUser>((db, args, suggestions, currentUser) =>
                suggestions.GetSuggestions(args.search.Value ?? "", currentUser.Load() != null));
        schema.AddType<AlbumDay>(nameof(AlbumDay), "One date in a user's album").AddAllFields();
        schema.AddType<AlbumResult>(nameof(AlbumResult), "The Daily Challenges a user collected").AddAllFields();
        schema.Query()
            .AddField(
                "myAlbum",
                new { today = ArgumentHelper.Required<DateOnly>() },
                "The signed-in user's Daily Challenges of the last 4 weeks, and how many they answered in a row")
            .ResolveAsync<IAlbumService, CurrentUser>((db, args, album, currentUser) =>
                album.GetAlbum(args.today.Value, currentUser.Id!.Value))
            .RequiresAnyRole(nameof(UserRole.User), nameof(UserRole.Admin), nameof(UserRole.SuperAdmin));
        // EntityGraphQL resolves these two at the same time, but a DbContext can only run one query at a time. So each
        // gets its own.
        schema.Type<Question>()
            .AddField("mySubmission", "What the signed-in user answered and whether it was correct, or null")
            .ResolveAsync<IServiceScopeFactory, CurrentUser>((question, scopes, currentUser) =>
                GetSubmission(scopes, question.Id, currentUser.Id));
        schema.Type<Question>()
            .AddField("myUsedHints", "The answers to the hints that the signed-in user has used")
            .ResolveAsync<IServiceScopeFactory, CurrentUser>((question, scopes, currentUser) =>
                GetUsedHints(scopes, question.Id, currentUser.Id));
        schema.Query()
            .AddField("me", "The signed-in user, or null")
            .Resolve<CurrentUser>((db, currentUser) => currentUser.Load());

        schema.AddInputType<SubQuestionInput>(nameof(SubQuestionInput), "What a user entered for one sub-question").AddAllFields();
        // Innermost first, because each type refers to the ones before it.
        schema.AddInputType<CreateAnswerInput>(nameof(CreateAnswerInput), "A correct answer to a new sub-question").AddAllFields();
        schema.AddInputType<CreateSubQuestionInput>(nameof(CreateSubQuestionInput), "Part of a new question").AddAllFields();
        schema.AddInputType<CreateHintInput>(nameof(CreateHintInput), "A hint for a new question").AddAllFields();
        schema.AddInputType<CreateQuestionInput>(nameof(CreateQuestionInput), "A new question").AddAllFields();
        schema.AddMutationsFrom<AuthMutations>();
        schema.AddMutationsFrom<UserEventMutations>();
        schema.AddMutationsFrom<UserMutations>();
        schema.AddMutationsFrom<FriendMutations>();
        schema.AddMutationsFrom<SubmissionMutations>();
        schema.AddMutationsFrom<HintMutations>();
        schema.AddMutationsFrom<QuestionMutations>();
        // Reported as a GraphQL error instead.
        schema.Type<SubmissionResult>().RemoveField("error");
        schema.Subscription().AddFrom<UserEventSubscriptions>();
    }

    private static async Task<SubmissionResult?> GetSubmission(IServiceScopeFactory scopes, Guid questionId, Guid? userId)
    {
        await using var scope = scopes.CreateAsyncScope();
        return await scope.ServiceProvider.GetRequiredService<ISubmissionService>().GetSubmission(questionId, userId);
    }

    private static async Task<List<UsedHint>> GetUsedHints(IServiceScopeFactory scopes, Guid questionId, Guid? userId)
    {
        await using var scope = scopes.CreateAsyncScope();
        return await scope.ServiceProvider.GetRequiredService<IHintService>().GetUsedHints(questionId, userId);
    }
}
