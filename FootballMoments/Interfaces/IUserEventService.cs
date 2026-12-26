using FootballMoments.EntityFramework.Models;

namespace FootballMoments.Interfaces;

public interface IUserEventService
{
    /// <summary>Stores an event that happened now and returns it.</summary>
    /// <param name="eventType">What happened, such as "HomePageLoaded".</param>
    /// <param name="user">Who did it, loaded from the same DbContext, or null when nobody was signed in.</param>
    Task<UserEvent> TrackEvent(string eventType, User? user);
}
