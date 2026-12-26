using System.Text.RegularExpressions;

namespace FootballMoments.EntityFramework.Models;

/// <summary>A correct answer to a sub-question.</summary>
public partial class Answer
{
    public Guid Id { get; set; }

    /// <summary>Only letters, including accented ones, numbers, spaces and dashes. Anything else throws an ArgumentException.</summary>
    public required string Text
    {
        get;
        set => field = IsAllowed(value)
            ? value
            : throw new ArgumentException($"An answer can only contain letters, numbers, spaces and dashes, not \"{value}\".", nameof(Text));
    }

    /// <summary>Whether to show this answer to someone who answered incorrectly.</summary>
    public bool IsMainAnswer { get; set; }

    public Guid SubQuestionId { get; set; }

    public SubQuestion? SubQuestion { get; set; }

    public static bool IsAllowed(string text) => AllowedText().IsMatch(text);

    [GeneratedRegex(@"\A[\p{L}0-9 -]+\z")]
    private static partial Regex AllowedText();
}
