using FootballMoments.Services;

namespace FootballMoments.Interfaces;

public interface IKnownNameService
{
    /// <summary>
    /// The national teams, clubs and players in the database. They are kept in memory for an hour, so a new import
    /// shows up after that or after a restart.
    /// </summary>
    Task<KnownNameList> GetNames();
}
