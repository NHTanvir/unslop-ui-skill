// Writes the rule reference of the skill and the rule table of the README from the rule metadata.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { rules } from "../src/index.ts";

const root = join(import.meta.dirname, "..");
export const REFERENCE = join(root, "skills/unslop-ui/references/rules.md");
export const README = join(root, "README.md");
const START = "<!-- rules:start (written by npm run docs) -->";
const END = "<!-- rules:end -->";

const entries = Object.entries(rules);
const preset = (name: string): string => (rules[name]?.meta.docs.recommended ? "recommended, strict" : "strict");

export function reference(): string {
  const sections = entries.map(([name, { meta }]) =>
    [
      `## ${name}`,
      `${meta.docs.description}. Config: ${preset(name)}.${meta.hasSuggestions ? " Has a quick fix." : ""}`,
      meta.docs.why,
      ["Bad:", "```jsx", meta.docs.bad, "```"].join("\n"),
      ["Good:", "```jsx", meta.docs.good, "```"].join("\n"),
    ].join("\n\n"),
  );
  const index = entries.map(([name]) => `- [${name}](#${name})`).join("\n");
  return `# Rules of unslop-ui\n\n<!-- Written by \`npm run docs\` from src/rules. Do not edit by hand. -->\n\n${index}\n\n${sections.join("\n\n")}\n`;
}

export function withTable(readme: string): string {
  const rows = entries.map(
    ([name, { meta }]) =>
      `| [\`${name}\`](skills/unslop-ui/references/rules.md#${name}) | ${meta.docs.description} | ${meta.docs.recommended ? "yes" : "strict only"} | ${meta.hasSuggestions ? "yes" : ""} |`,
  );
  const table = ["| Rule | What it asks for | In `recommended` | Quick fix |", "| --- | --- | --- | --- |", ...rows].join("\n");
  const start = readme.indexOf(START);
  const end = readme.indexOf(END);
  if (start < 0 || end < start) throw new Error("README.md has no rules:start and rules:end markers");
  return `${readme.slice(0, start + START.length)}\n${table}\n${readme.slice(end)}`;
}

if (process.argv[1] === import.meta.filename) {
  writeFileSync(REFERENCE, reference());
  writeFileSync(README, withTable(readFileSync(README, "utf8")));
}
