using EntityGraphQL;
using EntityGraphQL.Schema;
using FootballMoments.Api.Auth;
using FootballMoments.Dto;
using FootballMoments.Interfaces;

namespace FootballMoments.Api.GraphQL;

public class SubmissionMutations(ISubmissionService submissionService, CurrentUser currentUser)
{
    [GraphQLMutation("Answer every sub-question of a question. The user is taken from the bearer token, if there is one")]
    public async Task<SubmissionResult> AddSubmission(
        Guid questionId, List<SubQuestionInput> answers, bool isDailyChallenge)
    {
        var result = await submissionService.AddSubmission(questionId, answers, currentUser.Load(), isDailyChallenge);
        return result.Error is null ? result : throw new EntityGraphQLException(result.Error);
    }
}
