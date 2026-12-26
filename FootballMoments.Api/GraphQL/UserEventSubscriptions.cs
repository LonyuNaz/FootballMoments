using EntityGraphQL.Authorization;
using EntityGraphQL.Schema;
using EntityGraphQL.Subscriptions;
using FootballMoments.EntityFramework.Models;

namespace FootballMoments.Api.GraphQL;

public class UserEventSubscriptions(Broadcaster<UserEvent> newEvents)
{
    [GraphQLSubscription("User events as they are recorded")]
    [GraphQLAuthorize(nameof(UserRole.Admin), nameof(UserRole.SuperAdmin))]
    public IObservable<UserEvent> UserEventAdded() => newEvents;
}
