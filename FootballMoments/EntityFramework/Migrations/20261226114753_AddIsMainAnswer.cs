using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace FootballMoments.EntityFramework.Migrations
{
    /// <inheritdoc />
    public partial class AddIsMainAnswer : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<bool>(
                name: "IsMainAnswer",
                table: "Answers",
                type: "INTEGER",
                nullable: false,
                defaultValue: false);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "IsMainAnswer",
                table: "Answers");
        }
    }
}
