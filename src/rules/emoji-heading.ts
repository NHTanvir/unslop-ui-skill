import { EMOJI, onCopy } from "../copy.ts";
import { isHeading } from "../jsx.ts";
import { createRule } from "../rule.ts";

export default createRule({
  name: "emoji-heading",
  recommended: false,
  hasSuggestions: true,
  description: "No emoji in headings",
  why: "An emoji before every heading is decoration that carries no meaning, and a screen reader reads it out each time. Some brands do write this way, so the rule is only in `strict`.",
  bad: `<h2>🚀 Deploy in one command</h2>`,
  good: `<h2>Deploy in one command</h2>`,
  messages: { emoji: "The emoji in this heading adds no information. Remove it.", remove: "Remove the emoji" },
  create: (context) =>
    onCopy(({ text, node, name, element }) => {
      if (name || !element || !isHeading(element) || text.search(EMOJI) < 0) return;
      const source = context.sourceCode.getText(node);
      const emoji = new RegExp(`[ \\t]*(?:${EMOJI.source})[ \\t]*`, "gu");
      // Between two words one space stays; next to a quote, a line break or a tag nothing stays.
      const clean = source.replace(emoji, (match, at: number) =>
        /[^\s"'`]/.test(source[at - 1] ?? "") && /[^\s"'`]/.test(source[at + match.length] ?? "") ? " " : "",
      );
      context.report({
        node,
        messageId: "emoji",
        suggest: [{ messageId: "remove", fix: (fixer) => fixer.replaceText(node, clean) }],
      });
    }),
});
