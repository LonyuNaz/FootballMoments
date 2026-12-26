using FootballMoments.EntityFramework.Context;
using FootballMoments.EntityFramework.Models;
using FootballMoments.Interfaces;

namespace FootballMoments.Services;

public class UserEventService(FootballMomentsDbContext db) : IUserEventService
{
    public async Task<UserEvent> TrackEvent(string eventType, User? user)
    {
        var userEvent = new UserEvent
        {
            EventType = eventType,
            OccurredAt = DateTime.UtcNow,
            User = user,
        };
        db.UserEvents.Add(userEvent);
        await db.SaveChangesAsync();
        return userEvent;
    }
}
