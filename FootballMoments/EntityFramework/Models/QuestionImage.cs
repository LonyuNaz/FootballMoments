namespace FootballMoments.EntityFramework.Models;

/// <summary>The image that is shown with a question.</summary>
public class QuestionImage
{
    public Guid Id { get; set; }

    public Guid QuestionId { get; set; }

    public Question? Question { get; set; }

    /// <summary>
    /// Where the image is in Azure Blob Storage: a path below AzureBlobBaseUrl, such as "questions/final.jpg", or a
    /// full URL that starts with it.
    /// </summary>
    public required string BlobUri { get; set; }
}
