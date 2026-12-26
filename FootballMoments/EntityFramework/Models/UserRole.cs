using System.Text.Json.Serialization;

namespace FootballMoments.EntityFramework.Models;

[JsonConverter(typeof(JsonStringEnumConverter<UserRole>))]
public enum UserRole
{
    User,
    Admin,
    SuperAdmin,
}
