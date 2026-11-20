import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // engines/ 與 core/ 必須是純函式：不得依賴 Next、LLM、資料庫、網路。
  {
    files: ["src/engines/**", "src/core/**"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            { group: ["next", "next/*", "react", "react-dom"], message: "engine 不得依賴 UI 框架" },
            { group: ["ai", "@ai-sdk/*", "@openrouter/*", "@anthropic-ai/*"], message: "engine 不得呼叫 LLM" },
            { group: ["@/llm/*", "@/orchestrator/*", "@/app/*", "@/components/*"], message: "engine 只能依賴 @/core 與 @/data" },
            { group: ["node:fs", "fs", "node:http", "node:https", "drizzle-orm", "drizzle-orm/*"], message: "engine 不得做 I/O" },
          ],
        },
      ],
      "no-restricted-globals": ["error", { name: "fetch", message: "engine 不得連網" }],
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // agent 的 git worktree
    ".claude/**",
  ]),
]);

export default eslintConfig;
