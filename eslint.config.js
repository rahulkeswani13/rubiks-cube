import js from "@eslint/js";
import reactHooks from "eslint-plugin-react-hooks";
import tseslint from "typescript-eslint";

export default tseslint.config(
  { ignores: ["dist/**", "coverage/**", "scripts/**", "test-results/**", "playwright-report/**", ".lighthouseci/**"] },
  js.configs.recommended,
  tseslint.configs.strict,
  reactHooks.configs.flat.recommended,
  {
    files: ["playwright.config.ts", "e2e/**/*.ts"],
    languageOptions: {
      globals: {
        process: "readonly",
      },
    },
  },
  {
    rules: {
      // The cube hook writes refs during render, and the pages mirror media and demo state from effects.
      "react-hooks/refs": "off",
      "react-hooks/set-state-in-effect": "off",
      "react-hooks/exhaustive-deps": "error",
    },
  },
);
