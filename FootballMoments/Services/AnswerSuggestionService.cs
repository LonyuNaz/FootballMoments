using FootballMoments.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace FootballMoments.Services;

public class AnswerSuggestionService(IDailyChallengeService dailyChallenges, IKnownNameService knownNames)
    : IAnswerSuggestionService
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
        var known = await knownNames.GetNames();

        return
        [
            .. answers.Select(text => new SearchableName(text)).Concat(known.All)
                .Select(name => (name.Name, name.Normalized, Rank: name.Rank(typed)))
                .Where(n => n.Rank is not null)
                // "Netherlands" is both a known name and an answer.
                .DistinctBy(n => n.Normalized)
                .OrderBy(n => n.Rank).ThenBy(n => n.Name.Length).ThenBy(n => n.Name, StringComparer.OrdinalIgnoreCase)
                .Take(MaxSuggestions)
                .Select(n => n.Name),
        ];
    }
}
