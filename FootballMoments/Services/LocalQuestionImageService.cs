using FootballMoments.Dto;
using FootballMoments.Interfaces;
using Microsoft.Extensions.Logging;

namespace FootballMoments.Services;

/// <param name="Folder">The full path of the folder with the images. It has to exist.</param>
public record LocalImageOptions(string Folder);

/// <summary>
/// Keeps question images in a folder on this machine instead of in Azure Blob Storage. For development: the API serves
/// the folder itself at <see cref="RequestPath"/>, without signed URLs.
/// </summary>
public class LocalQuestionImageService(LocalImageOptions options, ILogger<LocalQuestionImageService> logger) : IQuestionImageService
{
    /// <summary>Where the API serves the folder. The frontend's dev server passes this path on, like /graphql.</summary>
    public const string RequestPath = "/question-images";

    public string? GetUrl(string? blobUri)
    {
        if (string.IsNullOrWhiteSpace(blobUri))
            return null;

        var name = blobUri.Trim().Replace('\\', '/').TrimStart('/');
        if (ToPath(name) is not { } path || !File.Exists(path))
        {
            logger.LogWarning("Image {BlobUri} is not in {Folder}, so it is not shown.", blobUri, options.Folder);
            return null;
        }

        return $"{RequestPath}/{string.Join('/', name.Split('/').Select(Uri.EscapeDataString))}";
    }

    public Task<List<string>?> GetBlobUris()
    {
        var names = Directory.EnumerateFiles(options.Folder, "*", SearchOption.AllDirectories)
            .Where(QuestionImageRules.IsImageName)
            .Select(path => Path.GetRelativePath(options.Folder, path).Replace('\\', '/'))
            .Order(StringComparer.OrdinalIgnoreCase)
            .ToList();
        return Task.FromResult<List<string>?>(names);
    }

    public async Task<UploadImageResult> Upload(string fileName, string contentBase64)
    {
        var (image, error) = QuestionImageRules.Read(fileName, contentBase64);
        if (image is null)
            return new UploadImageResult(null, error);

        try
        {
            // Only if there is no file with this name yet.
            await using var file = new FileStream(Path.Combine(options.Folder, image.Name), FileMode.CreateNew);
            await file.WriteAsync(image.Content);
            return new UploadImageResult(image.Name);
        }
        catch (IOException) when (File.Exists(Path.Combine(options.Folder, image.Name)))
        {
            return new UploadImageResult(null, $"There is already an image called {image.Name}.");
        }
        catch (Exception e) when (e is IOException or UnauthorizedAccessException)
        {
            logger.LogError(e, "Could not store image {Name} in {Folder}.", image.Name, options.Folder);
            return new UploadImageResult(null, "The image could not be stored. Please try again later.");
        }
    }

    /// <summary>The file for a stored location, or null if it would be outside the folder.</summary>
    private string? ToPath(string name)
    {
        var folder = Path.GetFullPath(options.Folder);
        var path = Path.GetFullPath(Path.Combine(folder, name));
        return path.StartsWith(folder + Path.DirectorySeparatorChar, StringComparison.Ordinal) ? path : null;
    }
}
