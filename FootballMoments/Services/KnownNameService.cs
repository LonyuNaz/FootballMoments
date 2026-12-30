using FootballMoments.EntityFramework.Context;
using FootballMoments.Interfaces;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Caching.Memory;

namespace FootballMoments.Services;

public class KnownNameService(FootballMomentsDbContext db, IMemoryCache cache) : IKnownNameService
{
    public async Task<KnownNameList> GetNames() =>
        (await cache.GetOrCreateAsync(typeof(KnownNameList), async entry =>
        {
            entry.AbsoluteExpirationRelativeToNow = TimeSpan.FromHours(1);
            return new KnownNameList(await db.KnownNames.Select(n => n.Name).ToListAsync());
        }))!;
}
