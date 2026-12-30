using FootballMoments.Dto;

namespace FootballMoments.Interfaces;

public interface IAlbumService
{
    /// <summary>The user's Daily Challenges of the last 4 weeks, and how many they answered in a row.</summary>
    /// <param name="today">The date where the user is. A date that nobody can have yet is moved back.</param>
    Task<AlbumResult> GetAlbum(DateOnly today, Guid userId);
}
