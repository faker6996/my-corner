// ESLint flat config: TypeScript + React Hooks + Next.js core web vitals.
import nextPlugin from "@next/eslint-plugin-next";
import tseslint from "@typescript-eslint/eslint-plugin";
import tsParser from "@typescript-eslint/parser";
import reactHooks from "eslint-plugin-react-hooks";

export default [
  {
    ignores: ["node_modules/**", ".next/**", "data/**", "next-env.d.ts"],
  },
  {
    files: ["**/*.{ts,tsx}"],
    languageOptions: {
      parser: tsParser,
      parserOptions: { ecmaVersion: "latest", sourceType: "module", ecmaFeatures: { jsx: true } },
    },
    plugins: {
      "@typescript-eslint": tseslint,
      "react-hooks": reactHooks,
      "@next/next": nextPlugin,
    },
    rules: {
      ...tseslint.configs.recommended.rules,
      ...nextPlugin.configs["core-web-vitals"].rules,
      "react-hooks/rules-of-hooks": "error",
      "react-hooks/exhaustive-deps": "warn",
      "@typescript-eslint/no-unused-vars": ["error", { argsIgnorePattern: "^_", varsIgnorePattern: "^_", destructuredArrayIgnorePattern: "^_" }],
      "@typescript-eslint/no-explicit-any": "error",
      "no-console": ["warn", { allow: ["warn", "error"] }],
    },
  },
  // ---- Architecture boundaries (see CLAUDE.md) --------------------------------
  // Pages, layouts and components go through applications, never SQL.
  {
    files: ["app/**/*.{ts,tsx}", "components/**/*.{ts,tsx}"],
    rules: {
      "@typescript-eslint/no-restricted-imports": [
        "error",
        {
          patterns: [
            { group: ["**/repositories/*", "**/repositories"], message: "UI and routes call lib/modules/*/applications, not repositories." },
            { group: ["@/lib/core/db"], message: "Database access belongs in a repository." },
          ],
        },
      ],
    },
  },
  // Client-only folders must not pull server code into the browser bundle (types are fine).
  // A later block setting the same rule replaces its options instead of merging them,
  // so the layer patterns above are repeated here or they stop applying to these folders.
  {
    files: ["components/admin/**/*.{ts,tsx}", "components/ui/**/*.{ts,tsx}", "lib/client/**/*.ts"],
    rules: {
      "@typescript-eslint/no-restricted-imports": [
        "error",
        {
          patterns: [
            { group: ["**/repositories/*", "**/repositories"], message: "UI and routes call lib/modules/*/applications, not repositories." },
            { group: ["@/lib/core/db"], message: "Database access belongs in a repository." },
            {
              group: ["@/lib/core/*", "@/lib/modules/*", "@/lib/auth/*", "@/lib/http/*", "@/lib/integrations/*", "@/lib/content/*"],
              allowTypeImports: true,
              message: "Server-only module in client code. Call the API through lib/client/api instead.",
            },
          ],
        },
      ],
    },
  },
  // Cache invalidation goes through lib/core/cache (tags + profile in one place).
  {
    files: ["**/*.{ts,tsx}"],
    ignores: ["lib/core/cache.ts"],
    rules: {
      "no-restricted-imports": ["error", { paths: [{ name: "next/cache", message: "Use cached()/invalidate() from @/lib/core/cache." }] }],
    },
  },
  // Localised routes must keep the locale prefix: use the next-intl navigation helpers.
  {
    files: ["app/\\[locale\\]/**/*.{ts,tsx}", "components/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          paths: [
            { name: "next/cache", message: "Use cached()/invalidate() from @/lib/core/cache." },
            { name: "next/link", message: "Use Link from @/i18n/navigation so the locale prefix is kept." },
          ],
        },
      ],
    },
  },
  {
    files: ["lib/core/logger.ts"],
    rules: { "no-console": "off" },
  },
  {
    files: ["scripts/**/*.mjs"],
    languageOptions: { ecmaVersion: "latest", sourceType: "module", globals: { process: "readonly", console: "readonly" } },
    rules: { "no-console": "off" },
  },
];
