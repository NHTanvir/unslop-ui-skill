import type { JSXElement } from "estree-jsx";
import { type Copy, EMOJI, onCopy } from "../copy.ts";
import { attribute, elementName, staticText, stringValue } from "../jsx.ts";
import { type Ast, createRule } from "../rule.ts";

const GENERIC = /^(something went wrong|an? (unexpected |unknown )?error (has )?occurr?ed|an? (unexpected|unknown) error|something unexpected happened)$/;
const OOPS = /^(oops|whoops|uh[ -]?oh|oh no)\b[\s!.,:-]*/;
const CALLS = /^(alert|toast|setError|setErrorMessage|showError)$/;

export function isGeneric(text: string): boolean {
  const plain = text.toLowerCase().replace(EMOJI, "").replace(/[\s!.…]+$/, "").trim();
  const rest = plain
    .replace(OOPS, "")
    .replace(/[\s!.,:;–—-]*(please |and )?(try|refresh|reload)( the page)?( and try)?( again)?( later)?$/, "")
    .trim();
  return GENERIC.test(rest) || (OOPS.test(`${plain} `) && rest === "");
}

type Child = JSXElement["children"][number];

const isDynamic = (node: Child): boolean =>
  node.type === "JSXExpressionContainer" && node.expression.type !== "JSXEmptyExpression" && stringValue(node) === null;
const contains = (outer: Child, inner: Ast): boolean =>
  (outer.range?.[0] ?? 0) <= (inner.range?.[0] ?? 0) && (inner.range?.[1] ?? 0) <= (outer.range?.[1] ?? 0);

/** The text is fine as a title when something next to it gives the detail. */
function hasDetail({ name, element, node }: Copy): boolean {
  if (!element) return false;
  if (name) {
    const others = ["description", "message", "children", "subtitle"].filter((item) => item !== name);
    const other = attribute(element, ...others);
    return (other !== undefined && !isGeneric(stringValue(other.value) ?? "detail")) || element.children.some((child) => child.type !== "JSXText");
  }
  const own = element.children.some((child) => isDynamic(child) && !contains(child, node));
  const parent = element.parent as Ast;
  if (own || (parent.type !== "JSXElement" && parent.type !== "JSXFragment")) return own;
  return parent.children.slice(parent.children.indexOf(element) + 1).some((child) => {
    if (isDynamic(child)) return true;
    if (child.type !== "JSXElement" || /^(a|button|Button|Link)$/.test(elementName(child as JSXElement))) return false;
    const text = staticText(child);
    return text === null || (text.split(" ").length > 3 && !isGeneric(text) && !/^please try again/i.test(text));
  });
}

export default createRule({
  name: "generic-error-copy",
  recommended: true,
  description: "Error messages say what failed",
  why: "\"Oops! Something went wrong\" tells people nothing they can act on. Name the thing that failed and the next step. The text passes as a title when details follow it, such as `{error.message}` or a sentence with the reason.",
  bad: `<p role="alert">Oops! Something went wrong. Please try again later.</p>`,
  good: `<p role="alert">We could not save the invoice. Check your connection and press Save again.</p>`,
  messages: { generic: "\"{{text}}\" does not say what failed. Name the action and the next step." },
  create: (context) => ({
    ...onCopy((copy) => {
      if (isGeneric(copy.text) && !hasDetail(copy)) context.report({ node: copy.node, messageId: "generic", data: { text: copy.text } });
    }),
    CallExpression: (node) => {
      const { callee } = node;
      const target = callee.type === "MemberExpression" ? callee.object : callee;
      const text = stringValue(node.arguments[0]);
      if (target.type !== "Identifier" || !CALLS.test(target.name) || node.arguments.length !== 1 || !text) return;
      if (isGeneric(text)) context.report({ node: node.arguments[0]!, messageId: "generic", data: { text } });
    },
  }),
});
