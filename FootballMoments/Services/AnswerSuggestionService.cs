using FootballMoments.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace FootballMoments.Services;

public class AnswerSuggestionService(IDailyChallengeService dailyChallenges) : IAnswerSuggestionService
{
    private const int MinLength = 2;
    private const int MaxSuggestions = 5;

    public async Task<List<string>> GetSuggestions(string search, bool signedIn)
    {
        var typed = AnswerText.Normalize(search);
        if (typed.Length < MinLength)
            return [];

        // Only of questions this visitor can already play, so a suggestion never reveals a future challenge.
        var answers = await dailyChallenges.PlayableQuestions(signedIn)
            .SelectMany(q => q.SubQuestions)
            .SelectMany(s => s.Answers)
            .Select(a => a.Text)
            .Distinct()
            .ToListAsync();

        return
        [
            .. answers.Concat(KnownNames.All)
                .Select(name => (Name: name, Rank: Rank(name, typed)))
                .Where(n => n.Rank is not null)
                // "Netherlands" is both a known name and an answer.
                .DistinctBy(n => AnswerText.Normalize(n.Name))
                .OrderBy(n => n.Rank).ThenBy(n => n.Name.Length).ThenBy(n => n.Name, StringComparer.OrdinalIgnoreCase)
                .Take(MaxSuggestions)
                .Select(n => n.Name),
        ];
    }

    /// <summary>
    /// 0 when the name starts with what was typed, 1 when one of its words does ("van b" in "Giovanni van
    /// Bronckhorst"), 2 when it is anywhere in the name. Null when it isn't in the name.
    /// </summary>
    private static int? Rank(string name, string typed)
    {
        var words = name.Split([' ', '-'], StringSplitOptions.RemoveEmptyEntries).Select(AnswerText.Normalize).ToList();
        for (var start = 0; start < words.Count; start++)
        {
            if (string.Concat(words.Skip(start)).StartsWith(typed, StringComparison.Ordinal))
                return start == 0 ? 0 : 1;
        }

        return string.Concat(words).Contains(typed, StringComparison.Ordinal) ? 2 : null;
    }
}
