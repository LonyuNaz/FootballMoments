namespace FootballMoments.EntityFramework.Models;

/// <summary>
/// One side of a friendship. Friends always have two of these, one in each direction, so that "the friends of a user"
/// is a single lookup.
/// </summary>
public class Friendship
{
    public Guid Id { get; set; }

    public Guid UserId { get; set; }

    public User? User { get; set; }

    public Guid FriendId { get; set; }

    public User? Friend { get; set; }
}
