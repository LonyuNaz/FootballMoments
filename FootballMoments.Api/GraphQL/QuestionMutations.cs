using EntityGraphQL;
using EntityGraphQL.Authorization;
using EntityGraphQL.Schema;
using FootballMoments.Dto;
using FootballMoments.EntityFramework.Models;
using FootballMoments.Interfaces;

namespace FootballMoments.Api.GraphQL;

public class QuestionMutations(IQuestionService questionService, IQuestionImageService imageService)
{
    [GraphQLMutation("Create a question with its sub-questions, answers and hints. It is unverified. Returns its id")]
    [GraphQLAuthorize(nameof(UserRole.Admin), nameof(UserRole.SuperAdmin))]
    public async Task<Guid> CreateQuestion(CreateQuestionInput question)
    {
        var result = await questionService.CreateQuestion(question);
        return result.Question?.Id ?? throw new EntityGraphQLException(result.Error!);
    }

    [GraphQLMutation("Upload an image that questions and hints can use. Returns its blobUri")]
    [GraphQLAuthorize(nameof(UserRole.Admin), nameof(UserRole.SuperAdmin))]
    public async Task<string> UploadQuestionImage(string fileName, string contentBase64)
    {
        var result = await imageService.Upload(fileName, contentBase64);
        return result.BlobUri ?? throw new EntityGraphQLException(result.Error!);
    }

    [GraphQLMutation("Make a question available to players, and set or clear its challenge date. Returns its id")]
    [GraphQLAuthorize(nameof(UserRole.SuperAdmin))]
    public async Task<Guid> VerifyQuestion(Guid questionId, DateOnly? challengeDate)
    {
        var result = await questionService.VerifyQuestion(questionId, challengeDate);
        return result.Question?.Id ?? throw new EntityGraphQLException(result.Error!);
    }

    [GraphQLMutation("Delete an unverified question, but not its image files. Returns its id")]
    [GraphQLAuthorize(nameof(UserRole.SuperAdmin))]
    public async Task<Guid> DenyQuestion(Guid questionId) =>
        await questionService.DenyQuestion(questionId)
            ? questionId
            : throw new EntityGraphQLException("This question has already been verified or denied.");
}
