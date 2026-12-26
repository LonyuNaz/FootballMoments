using EntityGraphQL;
using EntityGraphQL.Schema;
using FootballMoments.Api.Auth;
using FootballMoments.Dto;
using FootballMoments.Interfaces;

namespace FootballMoments.Api.GraphQL;

public class HintMutations(IHintService hintService, CurrentUser currentUser)
{
    [GraphQLMutation("Reveal the answer to a hint. If there is a bearer token, its use is recorded for that user")]
    public async Task<UsedHint> UseHint(Guid hintId)
    {
        var result = await hintService.UseHint(hintId, currentUser.Load());
        return result.Hint ?? throw new EntityGraphQLException(result.Error!);
    }
}
