using System.Collections.Generic;
using Amazon.CDK;
using Amazon.CDK.Assertions;
using CorteLimpio.Front.Infra;
using Xunit;

namespace CorteLimpio.Front.Infra.Tests;

public sealed class CorteLimpioFrontStackTests
{
    private static Template Sintetizar()
    {
        var app = new App();
        var stack = new CorteLimpioFrontStack(app, "PruebaFront", new StackProps
        {
            Env = new Amazon.CDK.Environment
            {
                Account = "123456789012",
                Region = CorteLimpioFrontStack.RegionPermitida
            }
        });
        return Template.FromStack(stack);
    }

    [Fact]
    public void Stack_DeclaraAmplifySsrSoloEnMainYDesactivaAutoBuildYPreviews()
    {
        var template = Sintetizar();

        template.HasResourceProperties("AWS::Amplify::App", new Dictionary<string, object>
        {
            ["Name"] = "corte-limpio-front",
            ["Platform"] = "WEB_COMPUTE",
            ["Repository"] = CorteLimpioFrontStack.RepoPorDefecto,
            ["EnableBranchAutoDeletion"] = false
        });

        template.HasResourceProperties("AWS::Amplify::Branch", new Dictionary<string, object>
        {
            ["BranchName"] = "main",
            ["Framework"] = "Next.js - SSR",
            ["Stage"] = "PRODUCTION",
            ["EnableAutoBuild"] = false,
            ["EnablePullRequestPreview"] = false
        });

        template.ResourceCountIs("AWS::Amplify::Webhook", 1);
    }

    [Fact]
    public void Stack_ProtegeSecretosConParametrosNoEchoYMinimoPrivilegioEnCompute()
    {
        var template = Sintetizar();

        template.HasParameter("GitHubToken", new Dictionary<string, object>
        {
            ["NoEcho"] = true
        });
        template.HasParameter("AuthSessionSecret", new Dictionary<string, object>
        {
            ["NoEcho"] = true
        });

        template.HasResourceProperties("AWS::IAM::Policy", new Dictionary<string, object>
        {
            ["PolicyDocument"] = Match.ObjectLike(new Dictionary<string, object>
            {
                ["Statement"] = new[]
                {
                    Match.ObjectLike(new Dictionary<string, object>
                    {
                        ["Sid"] = "RegistrosCloudWatchAmplifySsr",
                        ["Effect"] = "Allow"
                    })
                }
            })
        });
    }

    [Fact]
    public void Stack_RechazaRegionDistintaDeUsEast2ORepoInvalido()
    {
        var app = new App();

        Assert.Throws<ArgumentException>(() =>
            new CorteLimpioFrontStack(app, "RegionMala", new StackProps
            {
                Env = new Amazon.CDK.Environment { Region = "us-east-1" }
            }));

        Assert.Throws<ArgumentException>(() =>
            new CorteLimpioFrontStack(app, "RepoMalo", new StackProps
            {
                Env = new Amazon.CDK.Environment { Region = CorteLimpioFrontStack.RegionPermitida }
            }, "http://inseguro.com/repo"));
    }
}
