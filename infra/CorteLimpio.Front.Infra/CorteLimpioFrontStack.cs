using System.Collections.Generic;
using Amazon.CDK;
using Amazon.CDK.AWS.Amplify;
using Amazon.CDK.AWS.IAM;
using Constructs;

namespace CorteLimpio.Front.Infra;

public sealed class CorteLimpioFrontStack : Stack
{
    public const string RegionPermitida = "us-east-2";
    public const string RepoPorDefecto = "https://github.com/Elrorro334/aws-hack-corte-limpio-front";

    public CorteLimpioFrontStack(
        Construct scope,
        string id,
        IStackProps props,
        string? githubRepoUrl = null) : base(scope, id, props)
    {
        if (props.Env?.Region is not null && props.Env.Region != RegionPermitida)
        {
            throw new ArgumentException($"La región debe ser {RegionPermitida}.", nameof(props));
        }

        var repo = string.IsNullOrWhiteSpace(githubRepoUrl) ? RepoPorDefecto : githubRepoUrl.Trim();
        if (!repo.StartsWith("https://github.com/", StringComparison.Ordinal))
        {
            throw new ArgumentException("La URL del repositorio debe apuntar a GitHub por HTTPS.", nameof(githubRepoUrl));
        }

        var paramGitHubToken = new CfnParameter(this, "GitHubToken", new CfnParameterProps
        {
            Type = "String",
            NoEcho = true,
            MinLength = 1,
            Description = "Token de acceso de GitHub solo para conectar Amplify Hosting (nunca se versiona)."
        });

        var paramApiBaseUrl = new CfnParameter(this, "ApiBaseUrl", new CfnParameterProps
        {
            Type = "String",
            Default = "",
            Description = "Salida ApiUrl del stack del backend."
        });

        var paramAppBaseUrl = new CfnParameter(this, "AppBaseUrl", new CfnParameterProps
        {
            Type = "String",
            Default = "",
            Description = "URL pública del frontend; si se omite usa el dominio de Amplify en main."
        });

        var paramAuthSessionSecret = new CfnParameter(this, "AuthSessionSecret", new CfnParameterProps
        {
            Type = "String",
            NoEcho = true,
            Default = "",
            Description = "Llave de cifrado AES-256-GCM para cookies de sesión (>= 32 caracteres)."
        });

        var paramCognitoDomain = new CfnParameter(this, "CognitoDomain", new CfnParameterProps
        {
            Type = "String",
            Default = "",
            Description = "Salida CognitoDominio del stack del backend."
        });

        var paramCognitoClientId = new CfnParameter(this, "CognitoClientId", new CfnParameterProps
        {
            Type = "String",
            Default = "",
            Description = "Salida CognitoClientId del stack del backend."
        });

        var paramCognitoIssuer = new CfnParameter(this, "CognitoIssuer", new CfnParameterProps
        {
            Type = "String",
            Default = "",
            Description = "Salida CognitoEmisor del stack del backend."
        });

        var tieneAppBaseUrl = new CfnCondition(this, "TieneAppBaseUrl", new CfnConditionProps
        {
            Expression = Fn.ConditionNot(Fn.ConditionEquals(paramAppBaseUrl.ValueAsString, ""))
        });

        var rolServicio = new Role(this, "RolServicioAmplify", new RoleProps
        {
            RoleName = "corte-limpio-front-amplify-build",
            Description = "Rol de compilación y despliegue de AWS Amplify Hosting para Corte Limpio.",
            AssumedBy = new ServicePrincipal("amplify.amazonaws.com"),
            ManagedPolicies =
            [
                ManagedPolicy.FromAwsManagedPolicyName("AdministratorAccess-Amplify")
            ]
        });

        var rolCompute = new Role(this, "RolComputeSsr", new RoleProps
        {
            RoleName = "corte-limpio-front-amplify-ssr",
            Description = "Rol de ejecución SSR con mínimo privilegio (solo CloudWatch Logs) para Next.js BFF.",
            AssumedBy = new ServicePrincipal("amplify.amazonaws.com")
        });

        rolCompute.AddToPolicy(new PolicyStatement(new PolicyStatementProps
        {
            Sid = "RegistrosCloudWatchAmplifySsr",
            Actions =
            [
                "logs:CreateLogGroup",
                "logs:CreateLogStream",
                "logs:PutLogEvents",
                "logs:DescribeLogGroups",
                "logs:DescribeLogStreams"
            ],
            Resources =
            [
                $"arn:{Partition}:logs:{Region}:{Account}:log-group:/aws/amplify/*"
            ]
        }));

        var app = new CfnApp(this, "AmplifyApp", new CfnAppProps
        {
            Name = "corte-limpio-front",
            Platform = "WEB_COMPUTE",
            Repository = repo,
            AccessToken = paramGitHubToken.ValueAsString,
            IamServiceRole = rolServicio.RoleArn,
            ComputeRoleArn = rolCompute.RoleArn,
            EnableBranchAutoDeletion = false,
            Description = "Corte Limpio: frontend Next.js 16 SSR + BFF en us-east-2"
        });

        var appBaseUrlEfectiva = Fn.ConditionIf(
            tieneAppBaseUrl.LogicalId,
            paramAppBaseUrl.ValueAsString,
            Fn.Sub("https://main.${Domain}", new Dictionary<string, string>
            {
                ["Domain"] = app.AttrDefaultDomain
            })).ToString();

        var ramaMain = new CfnBranch(this, "RamaMain", new CfnBranchProps
        {
            AppId = app.AttrAppId,
            BranchName = "main",
            Framework = "Next.js - SSR",
            Stage = "PRODUCTION",
            EnableAutoBuild = false,
            EnablePullRequestPreview = false,
            EnvironmentVariables = new CfnBranch.EnvironmentVariableProperty[]
            {
                new() { Name = "API_BASE_URL", Value = paramApiBaseUrl.ValueAsString },
                new() { Name = "APP_BASE_URL", Value = appBaseUrlEfectiva },
                new() { Name = "AUTH_SESSION_SECRET", Value = paramAuthSessionSecret.ValueAsString },
                new() { Name = "COGNITO_DOMAIN", Value = paramCognitoDomain.ValueAsString },
                new() { Name = "COGNITO_CLIENT_ID", Value = paramCognitoClientId.ValueAsString },
                new() { Name = "COGNITO_ISSUER", Value = paramCognitoIssuer.ValueAsString }
            }
        });

        var webhook = new CfnWebhook(this, "WebhookDespliegueMain", new CfnWebhookProps
        {
            AppId = app.AttrAppId,
            BranchName = ramaMain.BranchName,
            Description = "Dispara despliegue en main desde GitHub Actions tras pasar CI."
        });
        webhook.AddResourceDependency(ramaMain);

        _ = new CfnOutput(this, "AmplifyAppId", new CfnOutputProps
        {
            Value = app.AttrAppId,
            Description = "Identificador de la app en AWS Amplify Hosting."
        });

        _ = new CfnOutput(this, "AmplifyUrl", new CfnOutputProps
        {
            Value = Fn.Sub("https://main.${Domain}", new Dictionary<string, string>
            {
                ["Domain"] = app.AttrDefaultDomain
            }),
            Description = "URL pública del frontend en main (registrar en CORS_ORIGINS del backend y smoke tests)."
        });

        _ = new CfnOutput(this, "AmplifyWebhookId", new CfnOutputProps
        {
            Value = webhook.AttrWebhookId,
            Description = "ID del webhook de despliegue para main."
        });
    }
}
