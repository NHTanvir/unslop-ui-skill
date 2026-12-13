// The plugin: all rules and two flat configs. `recommended` has the rules that are rarely wrong, `strict` has all.
import type { ESLint, Linter } from "eslint";
import type { UnslopRule } from "./rule.ts";
import aiPurpleGradient from "./rules/ai-purple-gradient.ts";
import clickableDiv from "./rules/clickable-div.ts";
import deadLink from "./rules/dead-link.ts";
import emojiHeading from "./rules/emoji-heading.ts";
import emojiOnlyControl from "./rules/emoji-only-control.ts";
import fillerCopy from "./rules/filler-copy.ts";
import genericErrorCopy from "./rules/generic-error-copy.ts";
import gradientText from "./rules/gradient-text.ts";
import iconTile from "./rules/icon-tile.ts";
import nestedCards from "./rules/nested-cards.ts";
import outlineNoneWithoutFocus from "./rules/outline-none-without-focus.ts";
import placeholderContent from "./rules/placeholder-content.ts";
import pulsingDot from "./rules/pulsing-dot.ts";
import transitionAll from "./rules/transition-all.ts";
import unsourcedStat from "./rules/unsourced-stat.ts";

export const rules: Record<string, UnslopRule> = {
  "ai-purple-gradient": aiPurpleGradient,
  "clickable-div": clickableDiv,
  "dead-link": deadLink,
  "emoji-only-control": emojiOnlyControl,
  "generic-error-copy": genericErrorCopy,
  "gradient-text": gradientText,
  "nested-cards": nestedCards,
  "outline-none-without-focus": outlineNoneWithoutFocus,
  "placeholder-content": placeholderContent,
  "transition-all": transitionAll,
  "emoji-heading": emojiHeading,
  "filler-copy": fillerCopy,
  "icon-tile": iconTile,
  "pulsing-dot": pulsingDot,
  "unsourced-stat": unsourcedStat,
};

const plugin: ESLint.Plugin = { meta: { name: "unslop-ui-skill", version: "0.1.0" }, rules };

function config(name: string, names: string[]): Linter.Config {
  return {
    name: `unslop-ui/${name}`,
    files: ["**/*.{jsx,tsx}"],
    languageOptions: { parserOptions: { ecmaFeatures: { jsx: true } } },
    plugins: { "unslop-ui": plugin },
    rules: Object.fromEntries(names.map((rule) => [`unslop-ui/${rule}`, "error"])),
  };
}

const all = Object.keys(rules);
export const configs: Record<"recommended" | "strict", Linter.Config> = {
  recommended: config("recommended", all.filter((name) => rules[name]?.meta.docs.recommended)),
  strict: config("strict", all),
};

export default Object.assign(plugin, { configs });
