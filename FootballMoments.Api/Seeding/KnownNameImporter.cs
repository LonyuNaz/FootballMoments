using FootballMoments.EntityFramework.Context;
using FootballMoments.EntityFramework.Models;
using FootballMoments.Services;
using Microsoft.EntityFrameworkCore;

namespace FootballMoments.Api.Seeding;

/// <summary>
/// Puts the names from the text files in the database. Only runs where the code is: on every start in development, and
/// for production with the import-names command. The files are not part of a published API.
/// </summary>
public static class KnownNameImporter
{
    public const string Command = "import-names";

    // When two files have the same name, the spelling of the first one is used.
    private static readonly string[] Files = ["national_team_names.txt", "club_names.txt", "player_names.txt"];

    /// <summary>Runs the command: "import-names" followed by the connection string of the Azure SQL database.</summary>
    public static async Task<int> RunCommandAsync(string[] args, string contentRoot)
    {
        if (args.Length != 2 || string.IsNullOrWhiteSpace(args[1]))
        {
            Console.Error.WriteLine($"Usage: {Command} 'your-connection-string'");
            return 1;
        }

        var options = new DbContextOptionsBuilder<AzureSqlDbContext>().UseSqlServer(args[1]).Options;
        await using var db = new AzureSqlDbContext(options);
        Console.WriteLine($"Imported {await ImportAsync(db, contentRoot)} names.");
        return 0;
    }

    /// <summary>Replaces all names in the database with those in the files, or changes nothing if that fails.</summary>
    /// <returns>How many names there are now.</returns>
    public static async Task<int> ImportAsync(FootballMomentsDbContext db, string contentRoot)
    {
        var folder = Path.GetFullPath(Path.Combine(contentRoot, "..", "FootballMoments", "Data"));
        // Read before anything is deleted, so a missing file can't leave the table empty.
        var names = Files
            .SelectMany(file => File.ReadAllLines(Path.Combine(folder, file)))
            .Select(line => line.Trim())
            // Names without any letter or number that counts could never be matched.
            .Where(name => AnswerText.Normalize(name) != "")
            .DistinctBy(AnswerText.Normalize)
            .Select(name => new KnownName { Name = name })
            .ToList();

        await using var transaction = await db.Database.BeginTransactionAsync();
        await db.KnownNames.ExecuteDeleteAsync();
        db.KnownNames.AddRange(names);
        await db.SaveChangesAsync();
        await transaction.CommitAsync();
        db.ChangeTracker.Clear();
        return names.Count;
    }
}
