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

Development needs nothing from Azure: the database is a SQLite file, the question images come from a folder
(see [Question images](#question-images)) and the key vault is switched off, because `KeyVaultUri` is empty in
`appsettings.Development.json`. The fonts are part of the frontend, so the app also works without internet.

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

The Random question page, on the Random tab, gives signed-in users a random verified question on every
visit, except the ones they have already answered and the challenges of today and later.

A question is a group of sub-questions. Each date can have one question, and each question can be used for one
date. A sub-question can have several answers, and any of them is correct. The main one is shown after an
incorrect answer.

A signed-in user's score is `Reward` × correct sub-questions ÷ all sub-questions, rounded, minus the `Penalty` of
each hint they used, and never below 0.

A score is only added to a user's total, in `UserTotalScores`, when today's question is answered on the Daily
Challenge page, not on the Random question page. `SubmissionScores.CountsForTotal` records that for each score.

The Leaderboard page has three boards: this week (Monday to Sunday), this month and all time. Each shows the 10
highest scores, and the user's own place below them if it isn't one of those. All time comes from `UserTotalScores`.
A week and a month add up the scores that counted for the total, by the date of their challenge, so a challenge that
is answered later as practice is left out. Scores from before `CountsForTotal` existed are only on the all-time board.

Every board can also be limited to friends. A user gets an invite link on the Leaderboard page, such as
`/friends/K7M2XQ9PWD`. Whoever opens it while signed in becomes their friend and the other way around; a visitor
without an account is asked to sign in or create one first, and becomes a friend right after. Either of them can end
it. The code is in `Users.FriendCode` and never leaves the API except to its owner. `Friendships` has two rows for
every pair of friends, one in each direction, and a user can have 50 friends at most.

After a Daily Challenge, Share result sends a text without spoilers: the date, a square for each sub-question, the
score, the number of hints and the row of stickers. The page shows that text before it is sent.

Every Daily Challenge a signed-in user has answered shows as a sticker on the Profile tab, with the number of
challenges they answered in a row. Today's challenge doesn't break that row while it is still open, and neither does a
day without a challenge. Submissions have no date, so a challenge that is answered later, on the Random tab, counts
as collected too.

Answers may only contain letters, numbers, spaces and dashes. When answers are compared, capitals, accents,
spaces and dashes don't matter: `muller` matches `Müller`, and `31` matches `3-1`.

A small typo is forgiven: one in answers from 5 letters, two from 10, and none in answers with a number. What someone
typed is never taken as a typo when it is exactly another name in the `KnownNames` table, so `Iceland` is not accepted
for `Ireland`. While a player types, the app offers names from that table and from the answers of the questions they
can already play.

The table is filled from `national_team_names.txt`, `club_names.txt` and `player_names.txt` in `FootballMoments/Data`,
with one name per line. Add names there to make the suggestions richer; use the spelling that your questions accept.
Development loads the files on every start. For production, see [Names to suggest](#names-to-suggest).

### Question images

A question can have one image. Admins and superadmins upload images with the button at the top of the New question
page, and then select them for a question or a hint. An upload never replaces an image with the same name.

They can also draw the image there, with "Draw the pitch instead": click the pitch to place the players of each
team, drag them into position, pick the scorer and aim the shot. Each team has a shirt and an outline colour, and a
selected player can get their own, such as a goalkeeper; the image with hidden shirts shows none of these. Saving stores two images of 1200 by 720 pixels, one
with hidden shirts and one with the shirt colours, selects the first for the question and adds a hint that shows the
second. The drawing is kept in the browser until the next one is started. Players can read the name of an image in
its address, so the drawing gets a name that says nothing, such as `moment-k7m2xq.png`; give uploaded images such a
name too.

In development, the images are files in `FootballMoments.Api/question-images`. The API serves that folder itself, at
`/question-images`, and uploads are written to it. `QuestionImages.BlobUri` is the path of the file in the folder,
such as `final.jpg`. Set `QuestionImagesFolder` to use another folder. The two images that are in it, `giovanni.png`
and `giovanni_shirts.png`, are drawn stand-ins for the sample question: put the real ones in their place.

Outside development, the images are in Azure Blob Storage. `QuestionImages.BlobUri` is then the path of the image
below the base URL, such as `final.jpg`. The base URL has to include the container, which must already exist. Set
`AzureBlobBaseUrl` and `AzureBlobConnectionString` as described under [Secrets](#secrets).

The connection string gives full access to the
storage account, so never put it in the frontend or in `appsettings.json`. The API uses it to list and
upload images, and to create a link that can only read one image, for an hour, and the browser loads the image from Azure with it.

To give the sample questions another image, put it in the folder and change
`Image = new QuestionImage { BlobUri = "giovanni.png" }` in `SampleQuestion()` in
`FootballMoments.Api/Seeding/DailyChallengeSeeder.cs`.

The answer to a hint can have an image too: set `BlobUri` on its `HintAnswer`. Once the hint is used, that image
replaces the question's. Only one hint per question can have an image; if several do, those hints can't be used.

If the file or the settings are missing, or the image can't be loaded, the page shows the question without it.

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
environment variables, such as `ConnectionStrings__AzureSql`. Development doesn't use the vault: set `KeyVaultUri`
there yourself, such as in an environment variable, to load its secrets anyway. The database and the question images
stay local.

### Database

The API doesn't create or change the tables in Azure SQL. Do that before the first start, and again whenever there are
new migrations:

```bash
dotnet ef database update --project FootballMoments --startup-project FootballMoments.Api \
  --context AzureSqlDbContext --connection 'your-connection-string'
```

### Names to suggest

The text files with names are not part of the published API. Load them into Azure SQL from your own machine, after
creating the tables and again whenever the files change:

```bash
dotnet run --project FootballMoments.Api -- import-names 'your-connection-string'
```

This replaces all rows in `KnownNames`. The API keeps the names in memory for an hour, so restart it to use new ones
right away. Until the first import, players are only offered answers of questions they can already play.

## Projects

- `FootballMoments.Presentation`: React frontend
- `FootballMoments.Api`: ASP.NET Core GraphQL API
- `FootballMoments`: class library with the Entity Framework models, context and migrations, and the
  services the API uses
