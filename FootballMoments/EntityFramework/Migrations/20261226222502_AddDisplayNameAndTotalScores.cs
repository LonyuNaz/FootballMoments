using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace FootballMoments.EntityFramework.Migrations
{
    /// <inheritdoc />
    public partial class AddDisplayNameAndTotalScores : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "DisplayName",
                table: "Users",
                type: "TEXT",
                maxLength: 50,
                nullable: false,
                defaultValue: "");

            // Accounts from before display names existed. Not based on the email, because other users see this name.
            migrationBuilder.Sql("UPDATE Users SET DisplayName = 'Player ' || lower(substr(Id, 1, 4));");

            migrationBuilder.CreateTable(
                name: "UserTotalScores",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "TEXT", nullable: false),
                    UserId = table.Column<Guid>(type: "TEXT", nullable: false),
                    TotalScore = table.Column<long>(type: "INTEGER", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_UserTotalScores", x => x.Id);
                    table.ForeignKey(
                        name: "FK_UserTotalScores_Users_UserId",
                        column: x => x.UserId,
                        principalTable: "Users",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_UserTotalScores_UserId",
                table: "UserTotalScores",
                column: "UserId",
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "UserTotalScores");

            migrationBuilder.DropColumn(
                name: "DisplayName",
                table: "Users");
        }
    }
}
