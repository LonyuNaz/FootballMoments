namespace FootballMoments.Services;

/// <summary>
/// The teams, clubs and players in Data/known-names.txt. They only change with a new version of the app, so a verdict
/// that depends on them stays the same every time a submission is judged.
/// </summary>
public static class KnownNames
{
    private static readonly Lazy<(List<string> Names, HashSet<string> Normalized)> Loaded = new(Load);

    /// <summary>In the order of the file.</summary>
    public static IReadOnlyList<string> All => Loaded.Value.Names;

    /// <param name="normalized">A text from <see cref="AnswerText.Normalize"/>.</param>
    public static bool Contains(string normalized) => Loaded.Value.Normalized.Contains(normalized);

    private static (List<string>, HashSet<string>) Load()
    {
        var assembly = typeof(KnownNames).Assembly;
        var resource = assembly.GetManifestResourceNames().Single(n => n.EndsWith("known-names.txt"));
        using var reader = new StreamReader(assembly.GetManifestResourceStream(resource)!);

        var names = reader.ReadToEnd()
            .Split('\n', StringSplitOptions.TrimEntries | StringSplitOptions.RemoveEmptyEntries)
            .Where(line => !line.StartsWith('#'))
            .ToList();
        return (names, [.. names.Select(AnswerText.Normalize)]);
    }
}
