using EntityGraphQL;
using EntityGraphQL.Schema;
using EntityGraphQL.Subscriptions;
using FootballMoments.Api.Auth;
using FootballMoments.EntityFramework.Models;
using FootballMoments.Interfaces;

namespace FootballMoments.Api.GraphQL;

public class UserEventMutations(
    IUserEventService userEventService,
    CurrentUser currentUser,
    Broadcaster<UserEvent> newEvents)
{
    [GraphQLMutation("Record a user event. The user is taken from the bearer token, if there is one")]
    public async Task<bool> TrackEvent(string eventType)
    {
        // Anyone can call this, and SQLite doesn't enforce the column's maximum length.
        if (string.IsNullOrWhiteSpace(eventType) || eventType.Length > 50)
            throw new EntityGraphQLException("Event type must be between 1 and 50 characters.");

        var userEvent = await userEventService.TrackEvent(eventType, currentUser.Load());
        newEvents.OnNext(userEvent);
        return true;
    }
}
