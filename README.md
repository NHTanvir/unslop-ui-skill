# unslop-ui-skill — unslop AI-looking UI with an ESLint plugin and agent skill for React and Tailwind

[![CI](https://github.com/NHTanvir/unslop-ui-skill/actions/workflows/ci.yml/badge.svg)](https://github.com/NHTanvir/unslop-ui-skill/actions/workflows/ci.yml)
[![Node 22.18+](https://img.shields.io/badge/node-22.18%2B-3c873a)](https://nodejs.org/)
[![MIT](https://img.shields.io/badge/license-MIT-blue)](LICENSE)

An ESLint plugin with 15 rules for the patterns that make a React and Tailwind page look generated: purple gradients, cards in cards, emoji as icons, vague errors, dead links. The skill teaches a coding agent to run the rules and fix what they find. For people who already run ESLint in their editor and CI.

## Install

The plugin, with ESLint 9 or 10 and a flat config:

```sh
npm install -D eslint github:NHTanvir/unslop-ui-skill
```

```js
// eslint.config.js
import unslop from "unslop-ui-skill";

export default [unslop.configs.recommended]; // or unslop.configs.strict for all rules
```

Both configs apply to `.jsx` and `.tsx` files. For `.tsx`, ESLint needs the TypeScript parser. Put `tseslint.configs.base` from [typescript-eslint](https://typescript-eslint.io/getting-started/) before this config if your project does not have it yet.

The agent skill: `npx skills add NHTanvir/unslop-ui-skill`, or copy `skills/unslop-ui/` into `.claude/skills/`.

## Use

This is [examples/generated-page.jsx](examples/generated-page.jsx), copied to `src/Page.jsx`, with the `recommended` config:

```console
$ npx eslint src
/app/src/Page.jsx
   5:39  error  Purple gradients are the stock look of generated pages. Use one colour from the brand                            unslop-ui/ai-purple-gradient
   5:67  error  Gradient text is hard to read. Use a solid colour and let size or weight carry the emphasis                      unslop-ui/gradient-text
   6:10  error  "Lorem ipsum" is sample text. Use the real content, or leave the element out until there is some                 unslop-ui/placeholder-content
   8:9   error  This card is inside the card on line 7. Group with space, a heading or one dividing line instead                 unslop-ui/nested-cards
   8:47  error  `transition-all` also animates layout. Name what changes, such as `transition-colors` or `transition-transform`  unslop-ui/transition-all
  14:7   error  <div onClick> does not work with a keyboard. Use <button type="button">, or <a href> when it opens a page        unslop-ui/clickable-div
  15:7   error  "🚀" is the only name of this button. Use an icon from the icon set and an `aria-label` that says what happens   unslop-ui/emoji-only-control
  15:40  error  `outline-none` removes the focus outline and nothing replaces it. Add a visible `focus-visible:` style           unslop-ui/outline-none-without-focus
  16:10  error  href="#" goes nowhere. Add the real address, or leave the link out until the page exists                         unslop-ui/dead-link
  17:23  error  "Oops! Something went wrong." does not say what failed. Name the action and the next step                        unslop-ui/generic-error-copy

✖ 10 problems (10 errors, 0 warnings)
```

ESLint exits with 0 when there are no errors, 1 when there are findings and 2 when it could not run. Quick fixes are suggestions: your editor offers them, `eslint --fix` never applies them.

With the skill installed, ask your agent: "Run unslop-ui on the files you changed and fix the findings."

## Rules

<!-- rules:start (written by npm run docs) -->
| Rule | What it asks for | In `recommended` | Quick fix |
| --- | --- | --- | --- |
| [`ai-purple-gradient`](skills/unslop-ui/references/rules.md#ai-purple-gradient) | No purple-to-blue or purple-to-pink gradient | yes |  |
| [`clickable-div`](skills/unslop-ui/references/rules.md#clickable-div) | Use a button or a link for clicks | yes |  |
| [`dead-link`](skills/unslop-ui/references/rules.md#dead-link) | No links that go nowhere | yes |  |
| [`emoji-only-control`](skills/unslop-ui/references/rules.md#emoji-only-control) | No button or link with only an emoji in it | yes |  |
| [`generic-error-copy`](skills/unslop-ui/references/rules.md#generic-error-copy) | Error messages say what failed | yes |  |
| [`gradient-text`](skills/unslop-ui/references/rules.md#gradient-text) | No gradient-filled text | yes |  |
| [`nested-cards`](skills/unslop-ui/references/rules.md#nested-cards) | No card inside another card | yes |  |
| [`outline-none-without-focus`](skills/unslop-ui/references/rules.md#outline-none-without-focus) | Do not remove the focus outline without a replacement | yes | yes |
| [`placeholder-content`](skills/unslop-ui/references/rules.md#placeholder-content) | No placeholder text or images | yes |  |
| [`transition-all`](skills/unslop-ui/references/rules.md#transition-all) | Name the properties instead of `transition-all` | yes | yes |
| [`emoji-heading`](skills/unslop-ui/references/rules.md#emoji-heading) | No emoji in headings | strict only | yes |
| [`filler-copy`](skills/unslop-ui/references/rules.md#filler-copy) | No marketing phrases that fit any product | strict only |  |
| [`icon-tile`](skills/unslop-ui/references/rules.md#icon-tile) | No tinted icon square above every heading | strict only |  |
| [`pulsing-dot`](skills/unslop-ui/references/rules.md#pulsing-dot) | No blinking status dot as decoration | strict only |  |
| [`unsourced-stat`](skills/unslop-ui/references/rules.md#unsourced-stat) | Numbers in marketing copy need a source | strict only |  |
<!-- rules:end -->

All rules are errors and none has options. Change the level in your config, for example `"unslop-ui/gradient-text": "off"`. The rules read `className`, `cn()`, `clsx()`, `twMerge()` and similar calls, and `cva()` and `tv()` definitions. A class list that is only known at run time is skipped, not guessed.

## Questions

### How do I make my React app look less AI-generated?

Start with `recommended` and fix what it reports. Then try `strict` once: it adds emoji in headings, filler copy, icon tiles, pulsing dots and numbers without a source. The rules only remove the stock patterns. What replaces them has to come from your product: its real words, real numbers and own colours.

### How do I stop nested cards in my component library?

`nested-cards` walks up the parsed JSX tree and reports a card only if a real parent element is a card too. Cards next to each other are fine, and so are dialogs and popovers opened from a card. A card counts as one when it is named `Card`, has the class `card`, or is a box with a large radius, a border or shadow, and padding. It cannot see a card that another component draws.

### Why is `transition-all` bad and what should I use?

It animates every property that changes, also width and padding, and those make the browser lay out the page again on each frame. Use `transition-colors`, `transition-opacity` or `transition-transform`. The quick fix writes `transition`, and is not offered when the same class list changes a size.

## When to use something else

[unslop-anything](https://github.com/erkamyaman/unslop-anything) covers much more ground: mobile apps, server templates, and a full review with scores and style presets. Use it for those. Use this plugin when you build with React and Tailwind and want a few precise rules inside the linter you already have. For full accessibility checks add [eslint-plugin-jsx-a11y](https://github.com/jsx-eslint/eslint-plugin-jsx-a11y).

## Limits

- Only JSX and TSX. No Vue, Svelte, Astro, CSS files or mobile code.
- The rules look at one file at a time. Styles inside an imported component are unknown.
- The copy rules know English only, and only fixed phrases.
- Classes are matched by their Tailwind names. A class prefix or renamed utilities are not recognised.
- `recommended` still has opinions, such as no gradient text. Turn off what does not fit your brand.
- Tested on Linux with ESLint 10, and tried from a packed tarball with ESLint 9.39 and 10.17. Not tested on Windows or macOS, or inside an editor.

## Contributing

```sh
npm ci --ignore-scripts
npm run check   # types, bundle, docs, tests
```

Each rule is one file in `src/rules/`. A new rule needs valid and invalid cases in `test/rules.test.ts` and must stay silent on the clean components in `test/corpus/`. Commit `dist/` and the generated docs with your change.

## License

[MIT](LICENSE)
