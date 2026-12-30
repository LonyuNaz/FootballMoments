using System.Text;
using System.Text.RegularExpressions;

namespace FootballMoments.Services;

/// <summary>An upload that passed the checks.</summary>
/// <param name="Name">What to store it as, such as "final.jpg".</param>
public record ReadImage(ReadOnlyMemory<byte> Content, string Name, string ContentType);

/// <summary>What an image has to be, wherever it is stored.</summary>
public static partial class QuestionImageRules
{
    public const int MaxMegabytes = 10;
    private const int MaxNameLength = 100;
    private static readonly string[] Extensions = [".jpg", ".jpeg", ".png", ".gif", ".webp"];

    public static bool IsImageName(string name) =>
        Extensions.Contains(Path.GetExtension(name), StringComparer.OrdinalIgnoreCase);

    /// <summary>Checks an upload. Returns either the image, or a message explaining why it was refused.</summary>
    public static (ReadImage? Image, string? Error) Read(string fileName, string contentBase64)
    {
        // Every 4 characters hold 3 bytes.
        var content = new byte[contentBase64.Length / 4 * 3];
        if (!Convert.TryFromBase64String(contentBase64, content, out var length))
            return (null, "The image could not be read.");
        if (length > MaxMegabytes * 1024 * 1024)
            return (null, $"An image can be at most {MaxMegabytes} MB.");
        // The contents decide, because a file can have any name.
        if (GetImageType(content.AsSpan(0, length)) is not var (extension, contentType))
            return (null, "Only JPEG, PNG, GIF and WebP images can be uploaded.");

        return (new ReadImage(content.AsMemory(0, length), ToStoredName(fileName) + extension, contentType), null);
    }

    /// <summary>Recognizes an image by its first bytes. SVG is left out, because it can contain scripts.</summary>
    private static (string Extension, string ContentType)? GetImageType(ReadOnlySpan<byte> content)
    {
        if (content.StartsWith((ReadOnlySpan<byte>)[0xFF, 0xD8, 0xFF]))
            return (".jpg", "image/jpeg");
        if (content.StartsWith((ReadOnlySpan<byte>)[0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]))
            return (".png", "image/png");
        if (content.StartsWith("GIF87a"u8) || content.StartsWith("GIF89a"u8))
            return (".gif", "image/gif");
        if (content.Length >= 12 && content.StartsWith("RIFF"u8) && content[8..12].SequenceEqual("WEBP"u8))
            return (".webp", "image/webp");
        return null;
    }

    /// <summary>The file name without its extension, and with dashes instead of anything that is special in a URL.</summary>
    private static string ToStoredName(string fileName)
    {
        // macOS sends an accented letter as two characters.
        var name = Path.GetFileNameWithoutExtension(fileName).Normalize(NormalizationForm.FormC);
        name = SpecialCharacters().Replace(name, "-").Trim('-');
        if (name.Length > MaxNameLength)
            name = name[..MaxNameLength];
        return name == "" ? "image" : name;
    }

    [GeneratedRegex(@"[^\p{L}\p{Nd}_]+")]
    private static partial Regex SpecialCharacters();
}
