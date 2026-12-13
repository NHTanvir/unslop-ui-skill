---
name: unslop-ui
description: Finds and fixes AI-looking UI in React and Tailwind code with the unslop-ui ESLint rules. Use after writing or changing .jsx or .tsx files, when the user says that a page looks AI-generated or generic, or when they ask to remove purple gradients, nested cards, emoji icons, filler copy or placeholder content.
---
# unslop-ui

The rules run inside the project's own ESLint. Find with the linter, fix with judgement, then run it again.

## 1. Check that the plugin is there

Look for `unslop-ui-skill` in `package.json` and for `unslop.configs` in `eslint.config.*`. If it is missing, ask the user before you add a dependency, then:

```sh
npm install -D eslint github:NHTanvir/unslop-ui-skill
```

```js
// eslint.config.js
import unslop from "unslop-ui-skill";

export default [unslop.configs.recommended]; // or unslop.configs.strict for all rules
```

Put the config into the existing array when there is one. `.tsx` files also need the TypeScript parser, which most projects have through `typescript-eslint`.

## 2. Lint only what you changed

```sh
npx eslint --format json src/Hero.tsx src/Pricing.tsx
```

Exit code 0 means no errors, 1 means findings, 2 means that ESLint could not run. Read `ruleId`, `line` and `message` of each item with a `ruleId` that starts with `unslop-ui/`.

## 3. Fix each finding

1. Look the rule up in [references/rules.md](references/rules.md). It says why the pattern is a problem and shows a better version.
2. When the finding has `suggestions`, apply the one that keeps the meaning of the code.
3. Write new copy by hand from facts in the repo or from the user. Never invent a number, a customer or a quote to fill a gap. If you do not know the fact, remove the element and say so.
4. When you remove a nested card, keep the grouping: use space, a heading or one dividing line.
5. When you change a `div` to a `button`, check that it still looks right, because a button has its own font, padding and border.

Do not swap one cliche for the next. A purple gradient that becomes a teal gradient is the same mistake. Take colours and type from the project's tokens.

## 4. Run the linter again

Stop when no `unslop-ui/*` finding is left. If a finding is wrong for this project, leave the code as it is and add a comment with the reason:

```jsx
// eslint-disable-next-line unslop-ui/pulsing-dot -- the recording is live
```

Never disable a rule only to get a green run. At the end, tell the user what you changed, what you removed for lack of a fact, and which rules you disabled.
