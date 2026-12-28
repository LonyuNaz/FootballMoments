# Football Moments

## Run everything locally

You need the [.NET 10 SDK](https://dotnet.microsoft.com/download/dotnet/10.0) and
[Node.js](https://nodejs.org) 24 or newer. Then, from this folder:

```bash
./dev.sh
```

This installs the frontend packages, builds the API and starts both. When it's up, open
<http://localhost:5173>. Press Ctrl+C to stop everything.

The script needs Bash, so on Windows use WSL or run the two parts [separately](#run-the-parts-separately).

| Part     | URL                             |
| -------- | ------------------------------- |
| Frontend | <http://localhost:5173>         |
| API      | <http://localhost:5276/graphql> |

In development, the database is a SQLite file, `FootballMoments.Api/footballmoments.db`. **In development it is
deleted and created again every time the API starts**, with only the superadmin and the sample questions. Accounts,
submissions, events and anything you added yourself are lost, and everyone has to sign in again.

### Sign in

The Events and New question pages need the Admin or SuperAdmin role, and the Verify questions and Users pages need
SuperAdmin. To get a superadmin account, choose an email and password once per machine, then restart the app:

```bash
dotnet user-secrets --project FootballMoments.Api set 'SuperAdmin:Email' 'you@example.com'
dotnet user-secrets --project FootballMoments.Api set 'SuperAdmin:Password' 'your-password'
```

The superadmin's display name is `SuperAdmin:DisplayName`, which is set in `appsettings.Development.json` for development.
Display names are unique; capitals, spaces and invisible characters don't count as a difference.

These are stored outside the repository. Without them the API still runs, but logs a warning.

Signing in lasts an hour. With "Stay signed in", the browser also gets a refresh token, which it exchanges for a new
token when needed. That lasts until the user signs out or hasn't visited for 30 days. `RefreshTokens` has a row for each
of these sessions, and deleting one ends it within an hour.

### Daily challenges

The Daily Challenge page shows signed-in users the question scheduled for today, and other visitors
yesterday's. In development, every start adds a sample question for today, yesterday and
3 days ago.

Admins and superadmins can add questions on the New question page. Players only see them after a superadmin has
approved them on the Verify questions page, where they can also get a date. Denying a question there deletes it, but
keeps its images in the blob storage. In development they are gone after the next
start, so add questions you want to keep to `FootballMoments.Api/Seeding/DailyChallengeSeeder.cs`, with `IsVerified = true`.

The Random question page gives signed-in users a random verified question on every visit, except
the ones they have already answered and the challenges of today and later.

A question is a group of sub-questions. Each date can have one question, and each question can be used for one
date. A sub-question can have several answers, and any of them is correct. The main one is shown after an
incorrect answer.

A signed-in user's score is `Reward` × correct sub-questions ÷ all sub-questions, rounded, minus the `Penalty` of
each hint they used, and never below 0.

The Leaderboard page shows signed-in users the 10 highest totals in `UserTotalScores`. A score is only added to the total
when today's question is answered on the Daily Challenge page, not on the Random question page.

Answers may only contain letters, numbers, spaces and dashes. When answers are compared, capitals, accents,
spaces and dashes don't matter: `muller` matches `Müller`, and `31` matches `3-1`.

### Question images

A question can have one image, stored in Azure Blob Storage. Admins and superadmins upload images with the
button at the top of the New question page, and then select them for a question or a hint. An upload never replaces an
image with the same name.

`QuestionImages.BlobUri` is the path of the image below the base URL, such as `final.jpg`. The base URL has to include
the container, which must already exist. Set these once per machine, then restart the app:

```bash
dotnet user-secrets --project FootballMoments.Api set 'AzureBlobBaseUrl' 'https://myaccount.blob.core.windows.net/questions'
dotnet user-secrets --project FootballMoments.Api set 'AzureBlobConnectionString' 'your-connection-string'
```

The connection string gives full access to the
storage account, so never put it in the frontend or in `appsettings.json`. The API uses it to list and
upload images, and to create a link that can only read one image, for an hour, and the browser loads the image from Azure with it.

To give the sample questions an image, add `Image = new QuestionImage { BlobUri = "final.jpg" }` to
`SampleQuestion()` in `FootballMoments.Api/Seeding/DailyChallengeSeeder.cs`.

The answer to a hint can have an image too: set `BlobUri` on its `HintAnswer`. Once the hint is used, that image
replaces the question's. Only one hint per question can have an image; if several do, those hints can't be used.

Without the settings, or if the image can't be loaded, the page shows the question without it.

### Changing the database

Development and production use different types of database, so every change to the models needs two migrations:

```bash
dotnet tool install --global dotnet-ef   # once
dotnet ef migrations add NameOfTheChange --project FootballMoments --startup-project FootballMoments.Api \
  --context SqliteDbContext --output-dir EntityFramework/Migrations
dotnet ef migrations add NameOfTheChange --project FootballMoments --startup-project FootballMoments.Api \
  --context AzureSqlDbContext --output-dir EntityFramework/Migrations/AzureSql
```

### Run the parts separately

Use two terminals:

```bash
dotnet run --project FootballMoments.Api
```

```bash
cd FootballMoments.Presentation
npm install
npm run dev
```

## Production

Whenever `ASPNETCORE_ENVIRONMENT` isn't `Development`, the API uses Azure SQL.

### Secrets

Set `KeyVaultUri` (for example as an environment variable) to load all secrets from an Azure key vault when the API starts:
`https://my-vault.vault.azure.net/`. The names of secrets can't contain a colon, so use two dashes instead:

| Secret in the key vault       | Needed                                                    |
| ----------------------------- | --------------------------------------------------------- |
| `ConnectionStrings--AzureSql` | Yes                                                       |
| `Jwt--Key`                    | Yes, at least 32 random characters                        |
| `SuperAdmin--Email`           | To have a superadmin                                      |
| `SuperAdmin--Password`        | To have a superadmin                                      |
| `SuperAdmin--DisplayName`     | No, the default is "Superadmin"                           |
| `AzureBlobConnectionString`   | For images                                                |
| `AzureBlobBaseUrl`            | For images. Not secret, so a normal setting works as well |

The API signs in to the vault with its managed identity in Azure, or with your `az login` on your own machine. That
identity needs the **Key Vault Secrets User** role on the vault. If the vault can't be reached, the API doesn't start.
Secrets are read once, so restart the API after changing one.

Values from the vault replace those from other sources. Without `KeyVaultUri`, the API reads the same settings from
environment variables, such as `ConnectionStrings__AzureSql`. The vault also works in development, but the database is
always SQLite there.

### Database

The API doesn't create or change the tables in Azure SQL. Do that before the first start, and again whenever there are
new migrations:

```bash
dotnet ef database update --project FootballMoments --startup-project FootballMoments.Api \
  --context AzureSqlDbContext --connection 'your-connection-string'
```

## Projects

- `FootballMoments.Presentation`: React frontend
- `FootballMoments.Api`: ASP.NET Core GraphQL API
- `FootballMoments`: class library with the Entity Framework models, context and migrations, and the
  services the API uses
