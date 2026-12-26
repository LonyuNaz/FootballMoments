using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace FootballMoments.EntityFramework.Migrations
{
    /// <inheritdoc />
    public partial class MakeDisplayNameUnique : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "NormalizedDisplayName",
                table: "Users",
                type: "TEXT",
                nullable: false,
                defaultValue: "");

            // The oldest account keeps a name that several have. The others get part of their id added.
            migrationBuilder.Sql("""
                UPDATE Users SET DisplayName = substr(DisplayName, 1, 41) || ' ' || lower(substr(Id, 1, 8))
                WHERE EXISTS (
                    SELECT 1 FROM Users AS Older
                    WHERE lower(replace(Older.DisplayName, ' ', '')) = lower(replace(Users.DisplayName, ' ', ''))
                      AND (Older.CreatedAt, Older.Id) < (Users.CreatedAt, Users.Id));
                """);
            migrationBuilder.Sql("UPDATE Users SET NormalizedDisplayName = lower(replace(DisplayName, ' ', ''));");

            migrationBuilder.CreateIndex(
                name: "IX_Users_NormalizedDisplayName",
                table: "Users",
                column: "NormalizedDisplayName",
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_Users_NormalizedDisplayName",
                table: "Users");

            migrationBuilder.DropColumn(
                name: "NormalizedDisplayName",
                table: "Users");
        }
    }
}
