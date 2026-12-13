// The plugin as a user gets it: presets, clean code, the examples in the docs, and the committed bundle.
import assert from "node:assert/strict";
import { globSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import * as typescript from "@typescript-eslint/parser";
import { Linter } from "eslint";
import bundle from "../dist/index.js";
import { README, REFERENCE, reference, withTable } from "../scripts/docs.ts";
import plugin, { configs, rules } from "../src/index.ts";

const root = join(import.meta.dirname, "..");
const read = (file: string): string => readFileSync(join(root, file), "utf8");
const linter = new Linter();

function lint(code: string, preset: "recommended" | "strict", file = "case.jsx", from: typeof configs = configs): string[] {
  const parser = file.endsWith(".tsx") ? [{ files: ["**/*.tsx"], languageOptions: { parser: typescript } }] : [];
  const messages = linter.verify(code, [from[preset], ...parser] as Linter.Config[], file);
  return messages.map((item) => item.ruleId ?? `${file}: ${item.message}`);
}

const corpus = globSync("test/corpus/*.tsx", { cwd: root });
test("the corpus has clean components", () => assert.ok(corpus.length >= 12));
for (const file of corpus) {
  test(`${file}: no findings with strict`, () => assert.deepEqual(lint(read(file), "strict", file), []));
}

for (const [name, rule] of Object.entries(rules)) {
  test(`${name}: the examples in the docs are right`, () => {
    assert.ok(lint(rule.meta.docs.bad, "strict").includes(`unslop-ui/${name}`), "the bad example must be reported");
    assert.deepEqual(lint(rule.meta.docs.good, "strict"), [], "the good example must be clean");
    assert.ok(rule.meta.docs.url.endsWith(`/rules.md#${name}`));
  });
}

test("recommended leaves out the rules that need a human decision", () => {
  const strictOnly = Object.keys(configs.strict.rules ?? {}).filter((name) => !(name in (configs.recommended.rules ?? {})));
  assert.deepEqual(strictOnly.sort(), ["emoji-heading", "filler-copy", "icon-tile", "pulsing-dot", "unsourced-stat"].map((name) => `unslop-ui/${name}`));
  assert.deepEqual(lint(`<h2>🚀 Trusted by 5,000+ teams</h2>`, "recommended"), []);
});

test("an ESLint disable comment works, because these are normal rules", () => {
  const code = `// eslint-disable-next-line unslop-ui/dead-link -- the page opens in May\nconst link = <a href="#">Docs</a>;`;
  assert.deepEqual(lint(code, "strict"), []);
});

test("the configs only touch .jsx and .tsx files", () => {
  const [message] = linter.verify(`const a = "Lorem ipsum";`, [configs.strict], "a.css");
  assert.match(message?.message ?? "", /No matching configuration/);
});

test("the committed bundle has the same rules and finds the same things", () => {
  assert.deepEqual(Object.keys(bundle.rules ?? {}), Object.keys(rules));
  const code = read("examples/generated-page.jsx");
  const found = lint(code, "strict", "page.jsx");
  assert.ok(new Set(found).size >= 10);
  assert.deepEqual(lint(code, "strict", "page.jsx", bundle.configs as typeof configs), found);
});

test("the version of the plugin is the version of the package", () => {
  assert.equal(plugin.meta?.version, (JSON.parse(read("package.json")) as { version: string }).version);
});

test("the generated docs are up to date (npm run docs)", () => {
  assert.equal(readFileSync(REFERENCE, "utf8"), reference());
  const readme = readFileSync(README, "utf8");
  assert.equal(readme, withTable(readme));
});
