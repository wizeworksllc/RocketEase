import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { FlatCompat } from "@eslint/eslintrc";

// Next's own rules (core web vitals + TypeScript), through the flat-config bridge Next 15 documents.
const compat = new FlatCompat({ baseDirectory: dirname(fileURLToPath(import.meta.url)) });

const config = [
  { ignores: [".next/**", "node_modules/**", "next-env.d.ts", "e2e/test-results/**", "playwright-report/**"] },
  ...compat.extends("next/core-web-vitals", "next/typescript"),
  {
    rules: {
      // Pictures are user files behind private storage links, data URIs and blob previews; next/image fits none.
      "@next/next/no-img-element": "off",
      // `const { secret: _secret, ...rest } = row` drops a field on purpose.
      "@typescript-eslint/no-unused-vars": ["warn", { argsIgnorePattern: "^_", varsIgnorePattern: "^_", ignoreRestSiblings: true }],
    },
  },
  // Reports and the brand export are whole HTML documents rendered to a string, not Next pages.
  { files: ["lib/reports/render/**", "lib/brand/export/**"], rules: { "@next/next/no-head-element": "off" } },
];
export default config;
