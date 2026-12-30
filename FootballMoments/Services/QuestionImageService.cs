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

/// <summary>Keeps question images in Azure Blob Storage. Development uses <see cref="LocalQuestionImageService"/> instead.</summary>
public class QuestionImageService(BlobStorageOptions options, ILogger<QuestionImageService> logger) : IQuestionImageService
{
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
                if (QuestionImageRules.IsImageName(blob.Name))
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
        var (image, error) = QuestionImageRules.Read(fileName, contentBase64);
        if (image is null)
            return new UploadImageResult(null, error);

        var blobUri = image.Name;
        try
        {
            if (OpenStorage() is not var (container, folder))
                return new UploadImageResult(null, "The image storage isn't set up for uploading.");

            await container.GetBlobClient(folder + blobUri).UploadAsync(
                new BinaryData(image.Content),
                new BlobUploadOptions
                {
                    HttpHeaders = new BlobHttpHeaders { ContentType = image.ContentType },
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
