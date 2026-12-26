using EntityGraphQL;
using EntityGraphQL.Schema;
using FootballMoments.EntityFramework.Context;
using Microsoft.AspNetCore.Mvc;

namespace FootballMoments.Api.Controllers;

[ApiController]
[Route("graphql")]
public class GraphQLController(SchemaProvider<FootballMomentsDbContext> schema) : ControllerBase
{
    [HttpPost]
    public async Task<ActionResult<QueryResult>> Post(
        [FromBody] QueryRequest request, CancellationToken cancellationToken) =>
        await schema.ExecuteRequestAsync(request, HttpContext.RequestServices, User, null, cancellationToken);
}
