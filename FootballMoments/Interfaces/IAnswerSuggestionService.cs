namespace FootballMoments.Interfaces;

public interface IAnswerSuggestionService
{
    /// <summary>
    /// Names to offer someone who is typing an answer, best match first. They come from the list of known names and
    /// from the answers of every question the visitor can play, so they don't point to one question.
    /// </summary>
    /// <param name="search">What was typed so far. Fewer than 2 letters or numbers gives nothing.</param>
    /// <param name="signedIn">Decides which questions the visitor can play.</param>
    Task<List<string>> GetSuggestions(string search, bool signedIn);
}
