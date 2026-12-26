using FootballMoments.Dto;

namespace FootballMoments.Interfaces;

public interface IQuestionImageService
{
    /// <summary>
    /// A URL that a browser can load the image from for the next hour, or null if there is no image or storage isn't
    /// set up correctly.
    /// </summary>
    /// <param name="blobUri">The BlobUri of a question's image or of a hint's answer.</param>
    string? GetUrl(string? blobUri);

    /// <summary>The BlobUris of all images in storage, by name, or null if storage can't be reached.</summary>
    Task<List<string>?> GetBlobUris();

    /// <summary>Stores a new image. Never replaces an existing one, because questions may be using it.</summary>
    /// <param name="fileName">Decides what the image is called in storage.</param>
    /// <param name="contentBase64">The contents of the file, encoded as base64.</param>
    Task<UploadImageResult> Upload(string fileName, string contentBase64);
}
