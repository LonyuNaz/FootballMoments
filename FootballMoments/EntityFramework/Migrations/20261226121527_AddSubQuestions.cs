using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace FootballMoments.EntityFramework.Migrations
{
    /// <inheritdoc />
    public partial class AddSubQuestions : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "SubQuestions",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "TEXT", nullable: false),
                    Text = table.Column<string>(type: "TEXT", nullable: false),
                    Position = table.Column<int>(type: "INTEGER", nullable: false),
                    QuestionId = table.Column<Guid>(type: "TEXT", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_SubQuestions", x => x.Id);
                    table.ForeignKey(
                        name: "FK_SubQuestions_Questions_QuestionId",
                        column: x => x.QuestionId,
                        principalTable: "Questions",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "SubmissionTexts",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "TEXT", nullable: false),
                    Text = table.Column<string>(type: "TEXT", maxLength: 500, nullable: false),
                    SubmissionId = table.Column<Guid>(type: "TEXT", nullable: false),
                    SubQuestionId = table.Column<Guid>(type: "TEXT", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_SubmissionTexts", x => x.Id);
                    table.ForeignKey(
                        name: "FK_SubmissionTexts_SubQuestions_SubQuestionId",
                        column: x => x.SubQuestionId,
                        principalTable: "SubQuestions",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_SubmissionTexts_Submissions_SubmissionId",
                        column: x => x.SubmissionId,
                        principalTable: "Submissions",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_SubmissionTexts_SubmissionId_SubQuestionId",
                table: "SubmissionTexts",
                columns: new[] { "SubmissionId", "SubQuestionId" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_SubmissionTexts_SubQuestionId",
                table: "SubmissionTexts",
                column: "SubQuestionId");

            migrationBuilder.CreateIndex(
                name: "IX_SubQuestions_QuestionId",
                table: "SubQuestions",
                column: "QuestionId");

            // Turn every existing question into a question with one sub-question. The sub-question reuses the
            // question's id, so the ids in Answers stay correct when their column is renamed below.
            migrationBuilder.Sql(
                "INSERT INTO SubQuestions (Id, Text, Position, QuestionId) SELECT Id, Text, 1, Id FROM Questions;");
            migrationBuilder.Sql(
                "INSERT INTO SubmissionTexts (Id, Text, SubmissionId, SubQuestionId) SELECT Id, Text, Id, QuestionId FROM Submissions;");

            migrationBuilder.DropForeignKey(
                name: "FK_Answers_Questions_QuestionId",
                table: "Answers");

            migrationBuilder.DropColumn(
                name: "Text",
                table: "Submissions");

            migrationBuilder.DropColumn(
                name: "Text",
                table: "Questions");

            migrationBuilder.RenameColumn(
                name: "QuestionId",
                table: "Answers",
                newName: "SubQuestionId");

            migrationBuilder.RenameIndex(
                name: "IX_Answers_QuestionId",
                table: "Answers",
                newName: "IX_Answers_SubQuestionId");

            migrationBuilder.AddForeignKey(
                name: "FK_Answers_SubQuestions_SubQuestionId",
                table: "Answers",
                column: "SubQuestionId",
                principalTable: "SubQuestions",
                principalColumn: "Id",
                onDelete: ReferentialAction.Cascade);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            // A question with several sub-questions doesn't fit in the old tables.
            throw new NotSupportedException("Restore a backup of the database to go back to before this migration.");
        }
    }
}
