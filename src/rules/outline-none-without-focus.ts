import { classesOf, locate, type Token, utility } from "../classes.ts";
import { ancestors, attribute, elementName, stringValue } from "../jsx.ts";
import { createRule } from "../rule.ts";

const CONTROL = /^(a|button|input|select|textarea|summary)$/;
const REMOVES = /^outline-(none|hidden|0)$/;
const FOCUS = /focus/;

/** A focus style that shows something: any focus variant that does more than remove the outline. */
const showsFocus = (token: Token): boolean => FOCUS.test(token.text) && !REMOVES.test(utility(token.text));

export default createRule({
  name: "outline-none-without-focus",
  recommended: true,
  hasSuggestions: true,
  description: "Do not remove the focus outline without a replacement",
  why: "Without an outline a keyboard user cannot see where they are. The rule checks controls and elements with `tabIndex={0}`. It is silent when another focus style is there, when a parent uses `focus-within:`, and when part of the class list is only known at run time.",
  bad: `<button className="rounded px-3 outline-none">Save</button>`,
  good: `<button className="rounded px-3 outline-none focus-visible:ring-2">Save</button>`,
  messages: {
    noFocus: "`{{name}}` removes the focus outline and nothing replaces it. Add a visible `focus-visible:` style.",
    addRing: "Add `focus-visible:ring-2`",
  },
  create: (context) => ({
    JSXElement: (node) => {
      const tab = attribute(node, "tabIndex")?.value;
      const focusable = tab?.type === "JSXExpressionContainer" && tab.expression.type === "Literal" && tab.expression.value === 0;
      if (!CONTROL.test(elementName(node)) && !focusable && stringValue(tab) !== "0") return;
      const info = classesOf(node);
      const tokens = info?.lists.flat() ?? [];
      const removed = tokens.find((token) => REMOVES.test(utility(token.text)));
      if (!info?.complete || !removed || tokens.some(showsFocus)) return;
      if (tokens.some((token) => /^(peer|sr-only)(\/|$)/.test(token.text))) return;
      for (const parent of ancestors(node)) if (classesOf(parent)?.lists.flat().some(showsFocus)) return;
      context.report({
        loc: locate(context, removed),
        messageId: "noFocus",
        data: { name: removed.text },
        suggest: [{ messageId: "addRing", fix: (fixer) => fixer.insertTextAfterRange(removed.range, " focus-visible:ring-2") }],
      });
    },
  }),
});
