using System.Text;
using System.Text.RegularExpressions;
using Azure;
using Azure.Storage.Blobs;
using Azure.Storage.Blobs.Models;
using Azure.Storage.Sas;
using FootballMoments.Dto;
using FootballMoments.Interfaces;
using Microsoft.Extensions.Logging;

namespace FootballMoments.Services;

/// <param name="BaseUrl">
/// Where the images are, such as "https://myaccount.blob.core.windows.net/questions". Uploading needs the container in it.
/// </param>
/// <param name="ConnectionString">Secret. Not needed to only show images that are public.</param>
public record BlobStorageOptions(string? BaseUrl, string? ConnectionString);

public partial class QuestionImageService(BlobStorageOptions options, ILogger<QuestionImageService> logger) : IQuestionImageService
{
    private const int MaxMegabytes = 10;
    private const int MaxNameLength = 100;
    private static readonly string[] ImageExtensions = [".jpg", ".jpeg", ".png", ".gif", ".webp"];

    public string? GetUrl(string? blobUri)
    {
        if (string.IsNullOrWhiteSpace(blobUri))
            return null;

        if (string.IsNullOrWhiteSpace(options.BaseUrl))
        {
            logger.LogWarning("AzureBlobBaseUrl is not set, so question images are not shown.");
            return null;
        }

        try
        {
            var baseUrl = new Uri(options.BaseUrl.TrimEnd('/') + "/");
            var url = new Uri(baseUrl, blobUri.TrimStart('/'));
            if (!baseUrl.IsBaseOf(url))
            {
                logger.LogWarning("Image {BlobUri} is not below AzureBlobBaseUrl, so it is not shown.", blobUri);
                return null;
            }

            return string.IsNullOrWhiteSpace(options.ConnectionString) ? url.AbsoluteUri : Sign(url, options.ConnectionString);
        }
        // A question can be answered without its image, so a wrong setting shouldn't break the page.
        catch (Exception e) when (e is FormatException or ArgumentException or InvalidOperationException)
        {
            logger.LogError(e, "Could not create a URL for image {BlobUri}. Check the AzureBlob settings.", blobUri);
            return null;
        }
    }

    public async Task<List<string>?> GetBlobUris()
    {
        try
        {
            if (OpenStorage() is not var (container, folder))
                return null;

            var blobUris = new List<string>();
            await foreach (var blob in container.GetBlobsAsync(BlobTraits.None, BlobStates.None, folder, default))
            {
                if (ImageExtensions.Contains(Path.GetExtension(blob.Name), StringComparer.OrdinalIgnoreCase))
                    blobUris.Add(blob.Name[folder.Length..]);
            }

            return [.. blobUris.Order(StringComparer.OrdinalIgnoreCase)];
        }
        catch (Exception e) when (IsStorageProblem(e))
        {
            logger.LogError(e, "Could not list the images. Check the AzureBlob settings.");
            return null;
        }
    }

    public async Task<UploadImageResult> Upload(string fileName, string contentBase64)
    {
        // Every 4 characters hold 3 bytes.
        var content = new byte[contentBase64.Length / 4 * 3];
        if (!Convert.TryFromBase64String(contentBase64, content, out var length))
            return new UploadImageResult(null, "The image could not be read.");
        if (length > MaxMegabytes * 1024 * 1024)
            return new UploadImageResult(null, $"An image can be at most {MaxMegabytes} MB.");
        // The contents decide, because a file can have any name.
        if (GetImageType(content.AsSpan(0, length)) is not var (extension, contentType))
            return new UploadImageResult(null, "Only JPEG, PNG, GIF and WebP images can be uploaded.");

        var blobUri = ToBlobName(fileName) + extension;
        try
        {
            if (OpenStorage() is not var (container, folder))
                return new UploadImageResult(null, "The image storage isn't set up for uploading.");

            await container.GetBlobClient(folder + blobUri).UploadAsync(
                new BinaryData(content.AsMemory(0, length)),
                new BlobUploadOptions
                {
                    HttpHeaders = new BlobHttpHeaders { ContentType = contentType },
                    // Only if there is no blob with this name yet.
                    Conditions = new BlobRequestConditions { IfNoneMatch = ETag.All },
                });
            return new UploadImageResult(blobUri);
        }
        catch (RequestFailedException e) when (e.ErrorCode == BlobErrorCode.BlobAlreadyExists)
        {
            return new UploadImageResult(null, $"There is already an image called {blobUri}.");
        }
        catch (Exception e) when (IsStorageProblem(e))
        {
            logger.LogError(e, "Could not upload image {BlobUri}. Check the AzureBlob settings.", blobUri);
            return new UploadImageResult(null, "The image could not be stored. Please try again later.");
        }
    }

    /// <summary>
    /// The container that the base URL points to, and the folder in it ("" for none). Null if a setting is missing.
    /// </summary>
    private (BlobContainerClient Container, string Folder)? OpenStorage()
    {
        if (string.IsNullOrWhiteSpace(options.BaseUrl) || string.IsNullOrWhiteSpace(options.ConnectionString))
        {
            logger.LogWarning("Set AzureBlobBaseUrl and AzureBlobConnectionString to list and upload images.");
            return null;
        }

        var location = new BlobUriBuilder(new Uri(options.BaseUrl.TrimEnd('/')));
        if (location.BlobContainerName == "")
        {
            logger.LogWarning("AzureBlobBaseUrl must end with a container to list and upload images.");
            return null;
        }

        var folder = location.BlobName == "" ? "" : location.BlobName + "/";
        // The default of 5 retries takes about half a minute, while someone is waiting for the page.
        var clientOptions = new BlobClientOptions { Retry = { MaxRetries = 1 } };
        return (new BlobContainerClient(options.ConnectionString, location.BlobContainerName, clientOptions), folder);
    }

    /// <summary>Whether this comes from the storage account or its settings, instead of from a bug.</summary>
    private static bool IsStorageProblem(Exception e) =>
        // Azure throws an AggregateException when it gives up after several tries.
        e is RequestFailedException or AggregateException or FormatException or ArgumentException or InvalidOperationException;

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
    private static string ToBlobName(string fileName)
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

    /// <summary>Adds a signature that only allows reading this image, so the connection string stays on the server.</summary>
    private static string Sign(Uri url, string connectionString)
    {
        var location = new BlobUriBuilder(url);
        // Without a file name, the signature would allow reading the whole container.
        if (location.BlobContainerName == "" || location.BlobName == "")
            throw new ArgumentException("The image location must contain a container and a file name.");

        var signed = new BlobClient(connectionString, location.BlobContainerName, location.BlobName)
            .GenerateSasUri(BlobSasPermissions.Read, DateTimeOffset.UtcNow.AddHours(1));
        return new UriBuilder(url) { Query = signed.Query }.Uri.AbsoluteUri;
    }
}
