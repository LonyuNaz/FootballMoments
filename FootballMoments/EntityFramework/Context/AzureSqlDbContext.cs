using FootballMoments.EntityFramework.Models;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Design;

namespace FootballMoments.EntityFramework.Context;

/// <summary>Used outside development.</summary>
public class AzureSqlDbContext(DbContextOptions<AzureSqlDbContext> options) : FootballMomentsDbContext(options)
{
    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        // Compares names exactly. Other collations ignore some differences, such as between two emoji.
        modelBuilder.Entity<User>().Property(u => u.NormalizedDisplayName).UseCollation("Latin1_General_100_BIN2");

        // SQL Server refuses two ways for one deletion to reach the same table. Deleting a question already reaches
        // these through its submissions and its hints.
        modelBuilder.Entity<SubmissionText>().HasOne(t => t.SubQuestion).WithMany().OnDelete(DeleteBehavior.NoAction);
        modelBuilder.Entity<UserHintSubmission>().HasOne(u => u.Question).WithMany().OnDelete(DeleteBehavior.NoAction);
        // Deleting a user reaches their friendships through UserId. Whoever deletes users has to remove the rows
        // where they are the friend first.
        modelBuilder.Entity<Friendship>().HasOne(f => f.Friend).WithMany().HasForeignKey(f => f.FriendId)
            .OnDelete(DeleteBehavior.NoAction);
    }
}

/// <summary>Lets "dotnet ef" create migrations without a connection or the API's settings.</summary>
public class AzureSqlDbContextFactory : IDesignTimeDbContextFactory<AzureSqlDbContext>
{
    public AzureSqlDbContext CreateDbContext(string[] args) =>
        new(new DbContextOptionsBuilder<AzureSqlDbContext>().UseSqlServer().Options);
}
