import { locate, onClasses, utility } from "../classes.ts";
import { createRule } from "../rule.ts";

/** `transition` does not cover these, so the quick fix would remove an animation that is there on purpose. */
const LAYOUT = /:!?-?(w|h|size|min-w|min-h|max-w|max-h|p[xytrbl]?|m[xytrbl]?|gap|inset|top|right|bottom|left|grid-cols|grid-rows|basis|rounded|border)-/;

export default createRule({
  name: "transition-all",
  recommended: true,
  hasSuggestions: true,
  description: "Name the properties instead of `transition-all`",
  why: "It animates every property that changes, including width, height and padding, which makes the browser lay out the page on each frame. Tailwind's `transition` covers colours, opacity, shadow, filter and transform.",
  bad: `<button className="transition-all hover:bg-slate-800">Save</button>`,
  good: `<button className="transition-colors hover:bg-slate-800">Save</button>`,
  messages: {
    all: "`transition-all` also animates layout. Name what changes, such as `transition-colors` or `transition-transform`.",
    useTransition: "Use `transition` (colours, opacity, shadow, filter and transform)",
  },
  create: (context) => ({
    ...onClasses((info) => {
      const tokens = new Map(info.lists.flat().map((token) => [token.range[0], token]));
      const layout = [...tokens.values()].some((token) => LAYOUT.test(token.text));
      for (const token of tokens.values()) {
        if (utility(token.text) !== "transition-all") continue;
        const text = token.text.replace("transition-all", "transition");
        context.report({
          loc: locate(context, token),
          messageId: "all",
          suggest: layout ? [] : [{ messageId: "useTransition", fix: (fixer) => fixer.replaceTextRange(token.range, text) }],
        });
      }
    }),
    Literal: (node) => {
      const parent = node.parent;
      if (parent.type !== "Property" || parent.value !== node || parent.key.type !== "Identifier") return;
      if (parent.key.name === "transition" && /^all\b/.test(String(node.value))) context.report({ node, messageId: "all" });
    },
  }),
});
