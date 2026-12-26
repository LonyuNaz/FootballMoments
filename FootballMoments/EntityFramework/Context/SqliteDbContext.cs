using Microsoft.EntityFrameworkCore;

namespace FootballMoments.EntityFramework.Context;

/// <summary>Used in development.</summary>
public class SqliteDbContext(DbContextOptions<SqliteDbContext> options) : FootballMomentsDbContext(options);
