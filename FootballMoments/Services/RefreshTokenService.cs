using System.Security.Cryptography;
using System.Text;
using FootballMoments.Dto;
using FootballMoments.EntityFramework.Context;
using FootballMoments.EntityFramework.Models;
using FootballMoments.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace FootballMoments.Services;

/// <summary>A token is the id of its row and a random secret, separated by a dot.</summary>
public class RefreshTokenService(FootballMomentsDbContext db) : IRefreshTokenService
{
    private static readonly TimeSpan Lifetime = TimeSpan.FromDays(30);

    // A browser that lost its connection never got the new token, and tries again with the previous one.
    private static readonly TimeSpan RetryPeriod = TimeSpan.FromMinutes(1);

    public async Task<string> Create(Guid userId)
    {
        var now = DateTime.UtcNow;
        await db.RefreshTokens.Where(t => t.ExpiresAt <= now).ExecuteDeleteAsync();

        var secret = NewSecret();
        var token = new RefreshToken
        {
            Id = Guid.NewGuid(),
            UserId = userId,
            SecretHash = Hash(secret),
            ExpiresAt = now + Lifetime,
        };
        db.RefreshTokens.Add(token);
        await db.SaveChangesAsync();
        return Format(token.Id, secret);
    }

    public async Task<RefreshResult?> Use(string refreshToken)
    {
        if (Parse(refreshToken) is not var (id, secret))
            return null;

        var hash = Hash(secret);
        while (true)
        {
            var now = DateTime.UtcNow;
            var token = await db.RefreshTokens.AsNoTracking().Include(t => t.User).SingleOrDefaultAsync(t => t.Id == id);
            if (token is null || token.ExpiresAt <= now)
                return null;

            var isCurrent = hash == token.SecretHash;
            if (!isCurrent && !(hash == token.PreviousSecretHash && now - token.ReplacedAt < RetryPeriod))
            {
                await db.RefreshTokens.Where(t => t.Id == id).ExecuteDeleteAsync();
                return null;
            }

            var newSecret = NewSecret();
            var newHash = Hash(newSecret);
            // A retry doesn't extend the period in which the previous token works.
            var replacedAt = isCurrent ? now : token.ReplacedAt;
            var expiresAt = now + Lifetime;
            var updated = await db.RefreshTokens
                .Where(t => t.Id == id && t.SecretHash == token.SecretHash)
                .ExecuteUpdateAsync(set => set
                    .SetProperty(t => t.SecretHash, newHash)
                    .SetProperty(t => t.PreviousSecretHash, hash)
                    .SetProperty(t => t.ReplacedAt, replacedAt)
                    .SetProperty(t => t.ExpiresAt, expiresAt));
            if (updated > 0)
                return new RefreshResult(token.User!, Format(id, newSecret));
            // Otherwise the token was used or revoked since it was read, so look again.
        }
    }

    public async Task Revoke(string refreshToken)
    {
        // Without checking the secret: only someone who has had a token of this session can know its id.
        if (Parse(refreshToken) is var (id, _))
            await db.RefreshTokens.Where(t => t.Id == id).ExecuteDeleteAsync();
    }

    private static string NewSecret() => Convert.ToHexString(RandomNumberGenerator.GetBytes(32));

    // Not salted or slow like for a password, because a random secret can't be guessed.
    private static string Hash(string secret) => Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(secret)));

    private static string Format(Guid id, string secret) => $"{id:N}.{secret}";

    private static (Guid Id, string Secret)? Parse(string token) =>
        token.Split('.') is [var id, var secret] && Guid.TryParseExact(id, "N", out var guid) ? (guid, secret) : null;
}
