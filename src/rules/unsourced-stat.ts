import { onCopy } from "../copy.ts";
import { attribute } from "../jsx.ts";
import { type Ast, createRule } from "../rule.ts";

const NUMBER = /^[$€£]?\d[\d.,]*\s?([KMB]|million|billion|thousand)?\+$/i;
const UPTIME = /^9\d(\.\d+)?\s?%$/;
const CLAIM = /\b(trusted|loved|used|chosen) by (over |more than )?([\d.,]+\s?[KMB]?\b\+?|thousands|millions|hundreds)/i;
const STAT_KEY = /^(value|number|stat|metric|figure)$/;

export default createRule({
  name: "unsourced-stat",
  recommended: false,
  description: "Numbers in marketing copy need a source",
  why: "\"10,000+\" and \"99.9%\" are the numbers a generated page makes up. The rule cannot know if yours is true, so it is only in `strict`. It is silent when a `source:` comment stands close to the number, or when a parent has a `data-source` prop.",
  bad: `<dl><dt>Active users</dt><dd>10,000+</dd></dl>`,
  good: `<dl>{/* source: billing export, 2026-11-30 */}<dt>Paying teams</dt><dd>1,240+</dd></dl>`,
  messages: { stat: "\"{{text}}\" has no source. Read it from data, add a `source:` comment, or remove it." },
  create: (context) => {
    const { sourceCode } = context;
    const hasSource = (node: Ast): boolean => {
      let up = node.parent as Ast | null;
      for (let level = 0; up && level < 6; up = up.parent as Ast | null) {
        if (up.type === "JSXElement") {
          level++;
          if (attribute(up, "data-source")) return true;
        }
        if (up.type === "Program" || up.type === "BlockStatement") return false;
        const comments = [...sourceCode.getCommentsBefore(up), ...(level < 4 ? sourceCode.getCommentsInside(up) : [])];
        if (comments.some((comment) => /\bsources?:/i.test(comment.value))) return true;
      }
      return false;
    };
    const check = (text: string, node: Ast, number: boolean): void => {
      const found = number ? NUMBER.test(text) || UPTIME.test(text) : CLAIM.test(text);
      if (found && !hasSource(node)) context.report({ node, messageId: "stat", data: { text } });
    };
    const copy = onCopy(({ text, node, name }) => check(text, node, !name && !CLAIM.test(text)));
    return {
      ...copy,
      Literal: (node) => {
        copy.Literal?.(node);
        const parent = node.parent as Ast;
        if (typeof node.value !== "string" || parent.type !== "Property" || parent.value !== node) return;
        if (parent.key.type === "Identifier" && STAT_KEY.test(parent.key.name)) check(node.value.trim(), node, true);
      },
    };
  },
});
