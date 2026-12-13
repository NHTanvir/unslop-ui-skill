import type { ESLint, Linter, Rule } from "eslint";

export declare const rules: Record<string, Rule.RuleModule>;
export declare const configs: Record<"recommended" | "strict", Linter.Config>;
declare const plugin: ESLint.Plugin & { configs: typeof configs };
export default plugin;
