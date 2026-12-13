// Questions about JSX elements: their name, attributes, text and real ancestors.
import type { JSXAttribute, JSXElement, Node } from "estree-jsx";
import type { Ast } from "./rule.ts";

const HEADING = /^h[1-6]$/;
/** Their content is drawn in another layer of the page, not inside the parent. */
const OVERLAY = /(Dialog|Modal|Popover|Tooltip|Dropdown|Menu|Sheet|Drawer|Portal|HoverCard|Toast)/;

export function elementName(node: JSXElement): string {
  const name = node.openingElement.name;
  if (name.type === "JSXIdentifier") return name.name;
  return name.type === "JSXMemberExpression" ? name.property.name : "";
}

export const isHeading = (node: JSXElement): boolean => HEADING.test(elementName(node));
export const isComponent = (node: JSXElement): boolean => /^[A-Z]/.test(elementName(node));
export const isOverlay = (node: JSXElement): boolean => OVERLAY.test(elementName(node));

export function attribute(node: JSXElement, ...names: string[]): JSXAttribute | undefined {
  return node.openingElement.attributes.find(
    (item): item is JSXAttribute =>
      item.type === "JSXAttribute" && item.name.type === "JSXIdentifier" && names.includes(item.name.name),
  );
}

export const hasSpread = (node: JSXElement): boolean =>
  node.openingElement.attributes.some((item) => item.type === "JSXSpreadAttribute");

/** The text of a string, or of a template without `${}`. Anything else is unknown: null. */
export function stringValue(node: Node | null | undefined): string | null {
  if (node?.type === "JSXExpressionContainer") return stringValue(node.expression);
  if (node?.type === "Literal") return typeof node.value === "string" ? node.value : null;
  if (node?.type === "TemplateLiteral" && node.expressions.length === 0) return node.quasis[0]?.value.cooked ?? null;
  return null;
}

/** All text inside an element, or null when a part is only known at run time. */
export function staticText(node: JSXElement): string | null {
  let text = "";
  for (const child of node.children) {
    let part: string | null = null;
    if (child.type === "JSXText") part = child.value;
    else if (child.type === "JSXElement") part = isComponent(child) ? null : staticText(child);
    else if (child.type === "JSXExpressionContainer") {
      part = child.expression.type === "JSXEmptyExpression" ? "" : stringValue(child);
    }
    if (part === null) return null;
    text += part;
  }
  return text.replace(/\s+/g, " ").trim();
}

/** Elements that really contain this one, nearest first. Stops at props, overlays and function bodies outside JSX. */
export function* ancestors(node: Node): Generator<Ast<JSXElement>> {
  if (node.type === "JSXElement" && isOverlay(node)) return;
  for (let up = (node as Ast).parent as Ast | null; up; up = up.parent as Ast | null) {
    if (up.type === "JSXAttribute") return;
    if (up.type !== "JSXElement") continue;
    if (isOverlay(up)) return;
    yield up;
  }
}

/** The next element after this one inside the same parent. Null when something dynamic is in between. */
export function nextElement(node: Ast<JSXElement>): JSXElement | null {
  const parent = node.parent as Node;
  if (parent.type !== "JSXElement" && parent.type !== "JSXFragment") return null;
  for (const child of parent.children.slice(parent.children.indexOf(node) + 1)) {
    if (child.type === "JSXElement") return child;
    if (child.type !== "JSXText" || child.value.trim()) return null;
  }
  return null;
}

export function* descendants(node: JSXElement): Generator<JSXElement> {
  for (const child of node.children) {
    if (child.type !== "JSXElement") continue;
    yield child;
    yield* descendants(child);
  }
}
