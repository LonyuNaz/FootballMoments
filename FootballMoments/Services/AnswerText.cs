using System.Text;

namespace FootballMoments.Services;

/// <summary>How what a player typed is compared with the correct answers.</summary>
public static class AnswerText
{
    /// <summary>Lower-cases the text, replaces accented letters with plain ones and drops everything except a-z and 0-9.</summary>
    public static string Normalize(string text)
    {
        // Form D splits "ü" into "u" and a separate accent, which is then dropped with the other characters.
        var letters = text.Normalize(NormalizationForm.FormD).ToLowerInvariant().Select(c => c switch
        {
            >= 'a' and <= 'z' or >= '0' and <= '9' => c.ToString(),
            // Letters that Unicode doesn't split.
            'ø' => "o",
            'ł' => "l",
            'đ' => "d",
            'ı' => "i",
            'ß' => "ss",
            'æ' => "ae",
            'œ' => "oe",
            _ => "",
        });
        return string.Concat(letters);
    }

    /// <summary>
    /// The answer that the typed text counts as, or null. An exact match after normalizing always counts. Otherwise a
    /// small typo is forgiven, unless the player typed another known name.
    /// </summary>
    public static T? FindMatch<T>(string typed, IEnumerable<T> answers, Func<T, string> textOf, KnownNameList knownNames)
        where T : class
    {
        var input = Normalize(typed);
        // Text without any of these letters or numbers normalizes to nothing, which must not match another such text.
        if (input == "")
            return null;

        var candidates = answers.Select(a => (Answer: a, Text: Normalize(textOf(a)))).ToList();
        if (candidates.FirstOrDefault(c => c.Text == input).Answer is { } exact)
            return exact;

        // Whoever typed "Iceland" meant Iceland, however close it is to "Ireland".
        if (knownNames.Contains(input))
            return null;

        return candidates
            .Select(c => (c.Answer, Typos: Distance(input, c.Text), Allowed: AllowedTypos(c.Text)))
            .Where(c => c.Typos <= c.Allowed)
            .OrderBy(c => c.Typos)
            .Select(c => c.Answer)
            .FirstOrDefault();
    }

    /// <summary>
    /// How many typos an answer forgives: none in short answers and in answers with a number, where one character is a
    /// different answer (2-1 or 3-1, Iran or Iraq). One from 5 letters, two from 10.
    /// </summary>
    public static int AllowedTypos(string normalizedAnswer) =>
        normalizedAnswer.Any(char.IsAsciiDigit) ? 0 : normalizedAnswer.Length switch { < 5 => 0, < 10 => 1, _ => 2 };

    /// <summary>
    /// How many characters have to be added, removed, replaced or swapped with their neighbour ("Iniesta" and "Iniseta")
    /// to turn one text into the other.
    /// </summary>
    public static int Distance(string a, string b)
    {
        var twoRowsUp = new int[b.Length + 1];
        var rowUp = new int[b.Length + 1];
        var row = new int[b.Length + 1];
        for (var j = 0; j <= b.Length; j++)
            rowUp[j] = j;

        for (var i = 1; i <= a.Length; i++)
        {
            row[0] = i;
            for (var j = 1; j <= b.Length; j++)
            {
                var replace = a[i - 1] == b[j - 1] ? 0 : 1;
                row[j] = Math.Min(Math.Min(rowUp[j] + 1, row[j - 1] + 1), rowUp[j - 1] + replace);
                if (i > 1 && j > 1 && a[i - 1] == b[j - 2] && a[i - 2] == b[j - 1])
                    row[j] = Math.Min(row[j], twoRowsUp[j - 2] + 1);
            }

            (twoRowsUp, rowUp, row) = (rowUp, row, twoRowsUp);
        }

        return rowUp[b.Length];
    }
}
