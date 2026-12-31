using Azure.Identity;
using EntityGraphQL.AspNet;
using EntityGraphQL.Subscriptions;
using FootballMoments.Api.Auth;
using FootballMoments.Api.GraphQL;
using FootballMoments.Api.Seeding;
using FootballMoments.EntityFramework.Context;
using FootballMoments.EntityFramework.Models;
using FootballMoments.Interfaces;
using FootballMoments.Services;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.FileProviders;
using Microsoft.IdentityModel.Tokens;

var builder = WebApplication.CreateBuilder(args);

// Fills a database from a developer's machine instead of starting the API, so it needs none of the settings below.
if (args.FirstOrDefault() == KnownNameImporter.Command)
    return await KnownNameImporter.RunCommandAsync(args, builder.Environment.ContentRootPath);

// First, because the settings below can come from it. Its values replace those from other sources.
if (builder.Configuration["KeyVaultUri"] is { Length: > 0 } keyVaultUri)
    builder.Configuration.AddAzureKeyVault(new Uri(keyVaultUri), new DefaultAzureCredential());

var jwt = builder.Configuration.GetSection("Jwt").Get<JwtOptions>() ?? new JwtOptions();
if (jwt.Key.Length < 32)
    throw new InvalidOperationException("Set Jwt:Key (Key Vault secret Jwt--Key, or environment variable Jwt__Key) to a secret of at least 32 characters.");

// EntityGraphQL projects results into types with public fields, which System.Text.Json skips by default.
builder.Services.AddControllers()
    .AddJsonOptions(options => options.JsonSerializerOptions.IncludeFields = true);
if (builder.Environment.IsDevelopment())
{
    builder.Services.AddDbContext<FootballMomentsDbContext, SqliteDbContext>(options =>
        options.UseSqlite(builder.Configuration.GetConnectionString("Sqlite")));
}
else
{
    var azureSql = builder.Configuration.GetConnectionString("AzureSql");
    if (string.IsNullOrWhiteSpace(azureSql))
        throw new InvalidOperationException(
            "Set ConnectionStrings:AzureSql (Key Vault secret ConnectionStrings--AzureSql) to the Azure SQL connection string.");
    // Azure SQL regularly drops connections for a moment, such as when it scales.
    builder.Services.AddDbContext<FootballMomentsDbContext, AzureSqlDbContext>(options =>
        options.UseSqlServer(azureSql, sql => sql.EnableRetryOnFailure()));
}

builder.Services.AddHttpContextAccessor();
builder.Services.AddSingleton(jwt);
builder.Services.AddSingleton<TokenService>();
builder.Services.AddSingleton<IPasswordHasher<User>, PasswordHasher<User>>();
builder.Services
    .AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidIssuer = jwt.Issuer,
            ValidAudience = jwt.Audience,
            IssuerSigningKey = jwt.SigningKey,
        };
        options.Events = new JwtBearerEvents
        {
            OnMessageReceived = context =>
            {
                // Browsers can't set headers on a WebSocket handshake, so subscriptions send the token in the URL.
                if (context.HttpContext.WebSockets.IsWebSocketRequest)
                    context.Token = context.Request.Query["access_token"];
                return Task.CompletedTask;
            },
        };
    });
builder.Services.AddScoped<CurrentUser>();
builder.Services.AddScoped<UserSeeder>();
builder.Services.AddScoped<IUserService, UserService>();
builder.Services.AddScoped<IRefreshTokenService, RefreshTokenService>();
builder.Services.AddScoped<IUserEventService, UserEventService>();
builder.Services.AddScoped<ISubmissionService, SubmissionService>();
builder.Services.AddScoped<IDailyChallengeService, DailyChallengeService>();
builder.Services.AddScoped<IHintService, HintService>();
builder.Services.AddScoped<ILeaderboardService, LeaderboardService>();
builder.Services.AddScoped<IFriendService, FriendService>();
builder.Services.AddScoped<IQuestionService, QuestionService>();
builder.Services.AddMemoryCache();
builder.Services.AddScoped<IKnownNameService, KnownNameService>();
builder.Services.AddScoped<IAnswerSuggestionService, AnswerSuggestionService>();
builder.Services.AddScoped<IAlbumService, AlbumService>();
// Development keeps question images in a folder next to the code, so it runs without Azure Blob Storage.
var localImages = Path.GetFullPath(Path.Combine(
    builder.Environment.ContentRootPath, builder.Configuration["QuestionImagesFolder"] ?? "question-images"));
if (builder.Environment.IsDevelopment())
{
    Directory.CreateDirectory(localImages);
    builder.Services.AddSingleton(new LocalImageOptions(localImages));
    builder.Services.AddSingleton<IQuestionImageService, LocalQuestionImageService>();
}
else
{
    builder.Services.AddSingleton(new BlobStorageOptions(
        builder.Configuration["AzureBlobBaseUrl"], builder.Configuration["AzureBlobConnectionString"]));
    builder.Services.AddSingleton<IQuestionImageService, QuestionImageService>();
}
// Passes new events to live subscribers. In-memory, so it only reaches those connected to this API instance.
builder.Services.AddSingleton<Broadcaster<UserEvent>>();
builder.Services.AddAuthorization();

builder.Services.AddFootballMomentsSchema(builder.Environment.IsDevelopment());

var app = builder.Build();

using (var scope = app.Services.CreateScope())
{
    var seeder = scope.ServiceProvider.GetRequiredService<UserSeeder>();
    if (app.Environment.IsDevelopment())
    {
        var db = scope.ServiceProvider.GetRequiredService<FootballMomentsDbContext>();
        // Deletes everything, including accounts, so development always starts with only the seeded data.
        db.Database.EnsureDeleted();
        db.Database.Migrate();
        await DailyChallengeSeeder.SeedAsync(db);
        // Its own context, because the other one would log an insert for each of the many names.
        await using var quietDb = new SqliteDbContext(new DbContextOptionsBuilder<SqliteDbContext>()
            .UseSqlite(builder.Configuration.GetConnectionString("Sqlite")).Options);
        await KnownNameImporter.ImportAsync(quietDb, app.Environment.ContentRootPath);
    }
    await seeder.SeedSuperAdminAsync();
}

if (!app.Environment.IsDevelopment())
    app.UseHttpsRedirection();

if (app.Environment.IsDevelopment())
{
    // The browser loads the local question images from here. Outside development they come from Azure.
    app.UseStaticFiles(new StaticFileOptions
    {
        FileProvider = new PhysicalFileProvider(localImages),
        RequestPath = LocalQuestionImageService.RequestPath,
    });
}

app.UseWebSockets();
app.UseAuthentication();
app.UseAuthorization();
// Queries and mutations go through GraphQLController; subscriptions need a WebSocket on the same URL.
// The middleware would otherwise also answer the plain HTTP requests.
app.UseWhen(
    context => context.WebSockets.IsWebSocketRequest,
    webSockets =>
    {
        // Drop open sockets on shutdown, which would otherwise wait 30 seconds for them. Clients reconnect.
        webSockets.Use(async (context, next) =>
        {
            using var onStopping = app.Lifetime.ApplicationStopping.Register(context.Abort);
            await next();
        });
        webSockets.UseGraphQLWebSockets<FootballMomentsDbContext>("/graphql");
    });
app.MapControllers();

app.Run();
return 0;
