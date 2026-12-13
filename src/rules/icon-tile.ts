import { classesOf, findPlain, type Token } from "../classes.ts";
import { isComponent, isHeading, elementName, nextElement } from "../jsx.ts";
import { createRule } from "../rule.ts";

function isTile(list: Token[]): boolean {
  const has = (pattern: RegExp): boolean => findPlain(list, pattern) !== undefined;
  const square = has(/^size-(8|9|10|11|12|14|16)$/) || (has(/^w-(8|9|10|11|12|14|16)$/) && has(/^h-(8|9|10|11|12|14|16)$/));
  return square && has(/^rounded(-(md|lg|xl|2xl|3xl|full))?$/) && has(/^bg-/);
}

export default createRule({
  name: "icon-tile",
  recommended: false,
  description: "No tinted icon square above every heading",
  why: "A small icon in a rounded, tinted box above a heading is the feature card that every generated page has. The icon repeats the heading and pushes the text down. It is a matter of taste, so the rule is only in `strict`.",
  bad: `<li><div className="flex size-12 items-center justify-center rounded-lg bg-blue-100"><BoltIcon /></div><h3>Fast builds</h3></li>`,
  good: `<li><h3>Builds finish in 40 seconds</h3></li>`,
  messages: { tile: "An icon in a tinted box above the heading adds nothing the heading does not say. Remove it, or show a real example." },
  create: (context) => ({
    JSXElement: (node) => {
      const children = node.children.filter((child) => child.type !== "JSXText" || child.value.trim());
      const [icon] = children;
      if (children.length !== 1 || icon?.type !== "JSXElement" || !(isComponent(icon) || /^(svg|i)$/.test(elementName(icon)))) return;
      if (!classesOf(node)?.lists.some(isTile)) return;
      const next = nextElement(node);
      if (next && (isHeading(next) || elementName(next) === "CardTitle")) context.report({ node: node.openingElement, messageId: "tile" });
    },
  }),
});
