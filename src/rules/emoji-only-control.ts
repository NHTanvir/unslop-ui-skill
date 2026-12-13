import { EMOJI } from "../copy.ts";
import { attribute, elementName, hasSpread, staticText } from "../jsx.ts";
import { createRule } from "../rule.ts";

const CONTROL = /^(a|button|Link|NavLink|Button|IconButton)$/;

export default createRule({
  name: "emoji-only-control",
  recommended: true,
  description: "No button or link with only an emoji in it",
  why: "A screen reader announces the emoji's own name, such as \"rocket\", and not what the button does. The drawing also differs on every system and ignores the text colour.",
  bad: `<button type="button" onClick={launch}>🚀</button>`,
  good: `<button type="button" onClick={launch} aria-label="Launch the campaign"><RocketIcon /></button>`,
  messages: { emoji: "\"{{emoji}}\" is the only name of this {{name}}. Use an icon from the icon set and an `aria-label` that says what happens." },
  create: (context) => ({
    JSXElement: (node) => {
      const name = elementName(node);
      if (!CONTROL.test(name) || hasSpread(node) || attribute(node, "aria-label", "aria-labelledby", "title")) return;
      const text = staticText(node);
      if (!text || text.replace(EMOJI, "").trim()) return;
      context.report({ node: node.openingElement, messageId: "emoji", data: { emoji: text, name } });
    },
  }),
});
