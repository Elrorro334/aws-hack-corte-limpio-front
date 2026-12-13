using Amazon.CDK;
using CorteLimpio.Front.Infra;

var app = new App();
var githubRepoUrl = app.Node.TryGetContext("githubRepoUrl")?.ToString();

_ = new CorteLimpioFrontStack(app, "CorteLimpioFrontStack", new StackProps
{
    Env = new Amazon.CDK.Environment
    {
        Account = System.Environment.GetEnvironmentVariable("CDK_DEFAULT_ACCOUNT"),
        Region = CorteLimpioFrontStack.RegionPermitida
    },
    Description = "Corte Limpio: hosting serverless de frontend Next.js SSR en Amplify (us-east-2)"
}, githubRepoUrl);

app.Synth();
