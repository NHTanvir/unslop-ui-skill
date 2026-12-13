// Finds the words a visitor reads: JSX text, text props, and text in data objects such as a feature list.
import type { JSXElement, Node } from "estree-jsx";
import type { Ast, Visitor } from "./rule.ts";

export interface Copy {
  text: string;
  node: Ast;
  /** "" for text between tags, otherwise the name of the prop or object key. */
  name: string;
  /** The element that shows the text, when there is one. */
  element: Ast<JSXElement> | null;
}

const KEYS = /^(title|subtitle|heading|headline|description|text|label|message|tagline|caption|body|content|quote|alt)$/;

export function onCopy(check: (copy: Copy) => void): Visitor {
  const element = (node: Node): Ast<JSXElement> | null => (node.type === "JSXElement" ? (node as Ast<JSXElement>) : null);
  return {
    JSXText: (node) => {
      const text = node.value.replace(/\s+/g, " ").trim();
      if (text) check({ text, node: node as unknown as Ast, name: "", element: element(node.parent) });
    },
    Literal: (node) => {
      if (typeof node.value !== "string") return;
      const text = node.value.replace(/\s+/g, " ").trim();
      if (!text) return;
      let up = node.parent as Ast;
      if (up.type === "Property") {
        const key = up.key.type === "Identifier" ? up.key.name : "";
        if (up.value === node && KEYS.test(key)) check({ text, node, name: key, element: null });
        return;
      }
      while (up.type === "ConditionalExpression" || up.type === "LogicalExpression") up = up.parent as Ast;
      if (up.type === "JSXExpressionContainer") up = up.parent as Ast;
      if (up.type === "JSXElement" || up.type === "JSXFragment") check({ text, node, name: "", element: element(up) });
      else if (up.type === "JSXAttribute" && typeof up.name.name === "string" && KEYS.test(up.name.name)) {
        check({ text, node, name: up.name.name, element: element((up.parent as Ast).parent) });
      }
    },
  };
}

/** Characters shown as a colour emoji. Plain symbols such as ©, ™, ✓ and → are not. */
export const EMOJI = /(?:\p{Emoji_Presentation}|\p{Extended_Pictographic}️)(?:\p{Emoji_Modifier}|‍|️|\p{Extended_Pictographic})*/gu;
