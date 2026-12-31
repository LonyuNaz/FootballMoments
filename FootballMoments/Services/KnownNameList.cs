namespace FootballMoments.Services;

/// <summary>Names that are prepared once, so that searching them all on every key press is fast.</summary>
public class KnownNameList(IEnumerable<string> names)
{
    private readonly Dictionary<string, SearchableName> byNormalized = names
        .Select(name => new SearchableName(name))
        .DistinctBy(name => name.Normalized)
        .ToDictionary(name => name.Normalized);

    public IReadOnlyCollection<SearchableName> All => byNormalized.Values;

    /// <param name="normalized">A text from <see cref="AnswerText.Normalize"/>.</param>
    public bool Contains(string normalized) => byNormalized.ContainsKey(normalized);
}

public class SearchableName
{
    /// <summary>The normalized name from each of its words to the end: "vanbronckhorst" and "bronckhorst".</summary>
    private readonly string[] wordStarts;

    public SearchableName(string name)
    {
        Name = name;
        var words = name.Split([' ', '-'], StringSplitOptions.RemoveEmptyEntries).Select(AnswerText.Normalize).ToList();
        Normalized = string.Concat(words);
        wordStarts = [.. words.Skip(1).Select((_, i) => string.Concat(words.Skip(i + 1)))];
    }

    public string Name { get; }

    public string Normalized { get; }

    /// <summary>
    /// 0 when the name starts with what was typed, 1 when one of its words does ("van b" in "Giovanni van
    /// Bronckhorst"), 2 when it is anywhere in the name. Null when it isn't in the name.
    /// </summary>
    /// <param name="typed">A text from <see cref="AnswerText.Normalize"/>.</param>
    public int? Rank(string typed)
    {
        if (!Normalized.Contains(typed, StringComparison.Ordinal))
            return null;
        if (Normalized.StartsWith(typed, StringComparison.Ordinal))
            return 0;
        return wordStarts.Any(w => w.StartsWith(typed, StringComparison.Ordinal)) ? 1 : 2;
    }
}
