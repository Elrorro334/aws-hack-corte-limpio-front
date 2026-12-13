import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import nextCoreWebVitals from "eslint-config-next/core-web-vitals";
import nextTypescript from "eslint-config-next/typescript";
import boundaries from "eslint-plugin-boundaries";
import security from "eslint-plugin-security";

const __dirname = dirname(fileURLToPath(import.meta.url));

const eslintConfig = [
  {
    ignores: [
      ".next/**",
      "coverage/**",
      ".stryker-tmp/**",
      "playwright-report/**",
      "test-results/**",
      "cdk.out/**",
      "infra/**",
      "tests/CorteLimpio.Front.Infra.Tests/**",
      "next-env.d.ts",
      "src/shared/infrastructure/api/tipos.ts",
    ],
  },
  ...nextCoreWebVitals,
  ...nextTypescript,
  security.configs.recommended,
  {
    files: ["src/**/*.ts", "src/**/*.tsx"],
    plugins: {
      boundaries,
    },
    settings: {
      "import/resolver": {
        typescript: {
          alwaysTryTypes: true,
          project: `${__dirname}/tsconfig.json`,
        },
      },
      "boundaries/include": ["src/**/*"],
      "boundaries/ignore": ["src/**/*.test.ts", "src/**/*.test.tsx", "src/**/*.spec.ts"],
      "boundaries/elements": [
        { type: "app-api", pattern: "src/app/api/**/*", mode: "file" },
        { type: "app", pattern: "src/app/**/*", mode: "file" },
        { type: "middleware", pattern: "src/middleware.ts", mode: "file" },
        { type: "server", pattern: "src/server/**/*", mode: "file" },
        {
          type: "module-index",
          pattern: "src/modules/*/index.ts",
          capture: ["module"],
          mode: "file",
        },
        {
          type: "domain",
          pattern: "src/modules/*/domain/**/*",
          capture: ["module"],
          mode: "file",
        },
        {
          type: "application",
          pattern: "src/modules/*/application/**/*",
          capture: ["module"],
          mode: "file",
        },
        {
          type: "infrastructure",
          pattern: "src/modules/*/infrastructure/**/*",
          capture: ["module"],
          mode: "file",
        },
        {
          type: "ui",
          pattern: "src/modules/*/ui/**/*",
          capture: ["module"],
          mode: "file",
        },
        { type: "shared-core", pattern: "src/shared/core/**/*", mode: "file" },
        { type: "shared-infra", pattern: "src/shared/infrastructure/**/*", mode: "file" },
        { type: "shared-ui", pattern: "src/shared/ui/**/*", mode: "file" },
      ],
    },
    rules: {
      "security/detect-object-injection": "off",
      "boundaries/element-types": [
        "error",
        {
          default: "disallow",
          rules: [
            {
              from: "app-api",
              allow: ["server", "shared-core", "shared-infra"],
            },
            {
              from: "app",
              allow: ["app", "module-index", "shared-ui", "shared-core", "server"],
            },
            {
              from: "middleware",
              allow: ["server", "shared-core", "shared-infra"],
            },
            {
              from: "server",
              allow: ["server", "shared-core", "shared-infra"],
            },
            {
              from: "module-index",
              allow: [
                ["ui", { module: "${from.module}" }],
                ["application", { module: "${from.module}" }],
                ["domain", { module: "${from.module}" }],
                ["infrastructure", { module: "${from.module}" }],
                "shared-core",
                "shared-infra",
                "shared-ui",
              ],
            },
            {
              from: "ui",
              allow: [
                ["ui", { module: "${from.module}" }],
                ["application", { module: "${from.module}" }],
                ["domain", { module: "${from.module}" }],
                "module-index",
                "shared-ui",
                "shared-core",
              ],
            },
            {
              from: "application",
              allow: [
                ["application", { module: "${from.module}" }],
                ["domain", { module: "${from.module}" }],
                "shared-core",
              ],
            },
            {
              from: "domain",
              allow: [["domain", { module: "${from.module}" }], "shared-core"],
            },
            {
              from: "infrastructure",
              allow: [
                ["infrastructure", { module: "${from.module}" }],
                ["application", { module: "${from.module}" }],
                ["domain", { module: "${from.module}" }],
                "shared-core",
                "shared-infra",
              ],
            },
            {
              from: "shared-core",
              allow: ["shared-core"],
            },
            {
              from: "shared-infra",
              allow: ["shared-infra", "shared-core"],
            },
            {
              from: "shared-ui",
              allow: ["shared-ui", "shared-core"],
            },
          ],
        },
      ],
    },
  },
  {
    files: ["src/modules/**/*", "src/shared/**/*"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["@/server*", "**/server/**"],
              message: "src/server solo puede importarse desde route handlers, Server Components o middleware.",
            },
          ],
        },
      ],
    },
  },
];

export default eslintConfig;
