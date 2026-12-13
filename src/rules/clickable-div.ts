import type { JSXElement, Node } from "estree-jsx";
import { attribute, descendants, elementName, hasSpread } from "../jsx.ts";
import { createRule } from "../rule.ts";

const STATIC = /^(div|span|p|li|section|article|i|img|svg)$/;
const CONTROL = /^(a|button|input|select|textarea|summary|Link|NavLink|Button|IconButton)$/;

/** `(e) => e.stopPropagation()` guards a click, it does not add one. */
function onlyStops(node: Node | null | undefined): boolean {
  if (node?.type !== "JSXExpressionContainer" || node.expression.type !== "ArrowFunctionExpression") return false;
  const { body } = node.expression;
  const steps = body.type === "BlockStatement" ? body.body.map((item) => (item.type === "ExpressionStatement" ? item.expression : item)) : [body];
  return steps.every(
    (step) =>
      step.type === "CallExpression" &&
      step.callee.type === "MemberExpression" &&
      step.callee.property.type === "Identifier" &&
      /^(stopPropagation|preventDefault)$/.test(step.callee.property.name),
  );
}

const hasControl = (node: JSXElement): boolean => [...descendants(node)].some((item) => CONTROL.test(elementName(item)));

export default createRule({
  name: "clickable-div",
  recommended: true,
  description: "Use a button or a link for clicks",
  why: "A `div` with `onClick` cannot be reached with the Tab key and a screen reader does not announce it as a control. Elements with a `role`, with spread props or with a real control inside are not reported, because the keyboard path may be there.",
  bad: `<div onClick={openPlan}>Change plan</div>`,
  good: `<button type="button" onClick={openPlan}>Change plan</button>`,
  messages: { click: "<{{name}} onClick> does not work with a keyboard. Use <button type=\"button\">, or <a href> when it opens a page." },
  create: (context) => ({
    JSXElement: (node) => {
      const name = elementName(node);
      const click = attribute(node, "onClick");
      if (!click || !STATIC.test(name) || hasSpread(node) || attribute(node, "role", "aria-hidden")) return;
      if (onlyStops(click.value) || hasControl(node)) return;
      context.report({ node: node.openingElement, messageId: "click", data: { name } });
    },
  }),
});
