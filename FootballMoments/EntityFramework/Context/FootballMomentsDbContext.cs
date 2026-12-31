using FootballMoments.EntityFramework.Models;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage.ValueConversion;

namespace FootballMoments.EntityFramework.Context;

/// <summary>
/// The model, for every type of database. Each type has its own class, because migrations only work for one type and are
/// found by their context. Changing the model takes a new migration for both.
/// </summary>
public abstract class FootballMomentsDbContext(DbContextOptions options) : DbContext(options)
{
    public DbSet<User> Users => Set<User>();
    public DbSet<RefreshToken> RefreshTokens => Set<RefreshToken>();
    public DbSet<UserTotalScore> UserTotalScores => Set<UserTotalScore>();
    public DbSet<Friendship> Friendships => Set<Friendship>();
    public DbSet<UserEvent> UserEvents => Set<UserEvent>();
    public DbSet<Question> Questions => Set<Question>();
    public DbSet<QuestionImage> QuestionImages => Set<QuestionImage>();
    public DbSet<SubQuestion> SubQuestions => Set<SubQuestion>();
    public DbSet<Answer> Answers => Set<Answer>();
    public DbSet<Submission> Submissions => Set<Submission>();
    public DbSet<SubmissionText> SubmissionTexts => Set<SubmissionText>();
    public DbSet<SubmissionScore> SubmissionScores => Set<SubmissionScore>();
    public DbSet<Hint> Hints => Set<Hint>();
    public DbSet<HintAnswer> HintAnswers => Set<HintAnswer>();
    public DbSet<UserHintSubmission> UserHintSubmissions => Set<UserHintSubmission>();
    public DbSet<DailyChallenge> DailyChallenges => Set<DailyChallenge>();
    public DbSet<KnownName> KnownNames => Set<KnownName>();

    protected override void ConfigureConventions(ModelConfigurationBuilder configurationBuilder) =>
        configurationBuilder.Properties<DateTime>().HaveConversion<UtcConverter>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<User>(user =>
        {
            user.Property(u => u.Email).HasMaxLength(256);
            user.HasIndex(u => u.Email).IsUnique();
            user.Property(u => u.DisplayName).HasMaxLength(50);
            user.HasIndex(u => u.NormalizedDisplayName).IsUnique();
            user.Property(u => u.Role).HasConversion<string>().HasMaxLength(20).HasDefaultValue(UserRole.User);
            user.Property(u => u.FriendCode).HasMaxLength(12);
            user.HasIndex(u => u.FriendCode).IsUnique();
        });

        modelBuilder.Entity<Friendship>(friendship =>
        {
            friendship.HasOne(f => f.User).WithMany().HasForeignKey(f => f.UserId);
            friendship.HasOne(f => f.Friend).WithMany().HasForeignKey(f => f.FriendId);
            friendship.HasIndex(f => new { f.UserId, f.FriendId }).IsUnique();
        });

        modelBuilder.Entity<RefreshToken>(refreshToken =>
        {
            refreshToken.Property(t => t.SecretHash).HasMaxLength(64);
            refreshToken.Property(t => t.PreviousSecretHash).HasMaxLength(64);
        });

        // One per user.
        modelBuilder.Entity<UserTotalScore>().HasOne(t => t.User).WithOne().HasForeignKey<UserTotalScore>(t => t.UserId);

        modelBuilder.Entity<UserEvent>(userEvent =>
        {
            userEvent.Property(e => e.EventType).HasMaxLength(50);
            userEvent.HasOne(e => e.User).WithMany().OnDelete(DeleteBehavior.SetNull);
        });

        modelBuilder.Entity<Question>(question =>
        {
            question.HasOne(q => q.Image).WithOne(i => i.Question).HasForeignKey<QuestionImage>(i => i.QuestionId);
            question.HasMany(q => q.SubQuestions).WithOne(s => s.Question).HasForeignKey(s => s.QuestionId);
            question.HasMany(q => q.Hints).WithOne(h => h.Question).HasForeignKey(h => h.QuestionId);
            question.HasMany(q => q.Submissions).WithOne(s => s.Question).HasForeignKey(s => s.QuestionId);
            // The required key is on DailyChallenge, so a question can exist without one.
            question.HasOne(q => q.DailyChallenge).WithOne(c => c.Question).HasForeignKey<DailyChallenge>(c => c.QuestionId);
        });

        modelBuilder.Entity<SubQuestion>()
            .HasMany(s => s.Answers).WithOne(a => a.SubQuestion).HasForeignKey(a => a.SubQuestionId);

        modelBuilder.Entity<Submission>(submission =>
        {
            submission.HasMany(s => s.Texts).WithOne(t => t.Submission).HasForeignKey(t => t.SubmissionId);
            submission.HasOne(s => s.Score).WithOne(s => s.Submission).HasForeignKey<SubmissionScore>(s => s.SubmissionId);
            submission.HasOne(s => s.User).WithMany().OnDelete(DeleteBehavior.SetNull);
            // One per user per question. Anonymous submissions have no user, so they are not limited.
            submission.HasIndex(s => new { s.UserId, s.QuestionId }).IsUnique();
        });

        modelBuilder.Entity<SubmissionText>(submissionText =>
        {
            submissionText.Property(t => t.Text).HasMaxLength(500);
            submissionText.HasOne(t => t.SubQuestion).WithMany().HasForeignKey(t => t.SubQuestionId);
            submissionText.HasIndex(t => new { t.SubmissionId, t.SubQuestionId }).IsUnique();
        });

        modelBuilder.Entity<Hint>()
            .HasOne(h => h.Answer).WithOne(a => a.Hint).HasForeignKey<HintAnswer>(a => a.HintId);

        // A hint costs its penalty once, however often the user looks at it.
        modelBuilder.Entity<UserHintSubmission>().HasIndex(u => new { u.UserId, u.HintId }).IsUnique();

        modelBuilder.Entity<DailyChallenge>().HasIndex(c => c.ChallengeDate).IsUnique();

        modelBuilder.Entity<KnownName>().Property(n => n.Name).HasMaxLength(200);
    }

    // SQLite drops the DateTime kind; without it, clients would read these UTC values as local time.
    private class UtcConverter() : ValueConverter<DateTime, DateTime>(
        value => value, value => DateTime.SpecifyKind(value, DateTimeKind.Utc));
}
