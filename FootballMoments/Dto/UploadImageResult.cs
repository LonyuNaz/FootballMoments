namespace FootballMoments.Dto;

/// <summary>Holds either where the uploaded image is, or a message explaining why it was not uploaded.</summary>
public record UploadImageResult(string? BlobUri, string? Error = null);
