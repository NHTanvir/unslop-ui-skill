// Reads Tailwind classes from className, clsx()/cn() arguments and cva()/tv() definitions.
import type { AST } from "eslint";
import type { CallExpression, JSXElement, Node } from "estree-jsx";
import { attribute } from "./jsx.ts";
import type { Ast, Context, Visitor } from "./rule.ts";

export interface Token {
  text: string;
  /** Position of the class in the source file. */
  range: [number, number];
}

export interface ClassInfo {
  node: Ast;
  /** One list for each way the classes can be combined: the fixed classes alone, and with each conditional part. */
  lists: Token[][];
  /** False when some classes are only known at run time, so nothing can be said about a missing class. */
  complete: boolean;
}

const JOIN = /^(cn|clsx|cx|classNames|classnames|twMerge|twJoin)$/;
const VARIANTS = /^(cva|tv)$/;
const isAttribute = (name: unknown): boolean => name === "className" || name === "class";

class Reader {
  fixed: Token[] = [];
  optional: Token[][] = [];
  complete = true;

  /** `start` is the position of the first character of `raw`. `glued` ends touch a `${}` and are not whole classes. */
  words(raw: string, start: number, into: Token[], gluedStart = false, gluedEnd = false): void {
    for (const match of raw.matchAll(/\S+/g)) {
      const end = match.index + match[0].length;
      if ((gluedStart && match.index === 0) || (gluedEnd && end === raw.length)) continue;
      into.push({ text: match[0], range: [start + match.index, start + end] });
    }
  }

  read(node: Node | null | undefined, into: Token[]): void {
    const at = (node as Ast | null | undefined)?.range?.[0] ?? 0;
    switch (node?.type) {
      case undefined:
        return;
      case "JSXExpressionContainer":
        return this.read(node.expression, into);
      case "Literal":
        if (typeof node.value === "string") this.words(node.raw?.slice(1, -1) ?? "", at + 1, into);
        return;
      case "TemplateLiteral":
        node.quasis.forEach((part, index) => {
          const [start, end] = (part as unknown as Ast).range ?? [0, 0];
          // Some parsers count the ` or } before the text as part of it, others do not.
          const offset = end - start > part.value.raw.length ? 1 : 0;
          this.words(part.value.raw, start + offset, into, index > 0, index < node.quasis.length - 1);
        });
        if (node.expressions.length > 0) this.complete = false;
        return;
      case "ConditionalExpression":
        this.branch(node.consequent);
        return this.branch(node.alternate);
      case "LogicalExpression":
        return this.branch(node.right);
      case "ArrayExpression":
        return node.elements.forEach((item) => this.read(item, into));
      case "CallExpression":
        return this.call(node, into);
      case "ObjectExpression":
        for (const item of node.properties) if (item.type === "Property") this.branch(item.key);
        return;
      default:
        this.complete = false;
    }
  }

  branch(node: Node): void {
    const list: Token[] = [];
    this.read(node, list);
    if (list.length > 0) this.optional.push(list);
  }

  call(node: CallExpression, into: Token[]): void {
    const name = node.callee.type === "Identifier" ? node.callee.name : "";
    if (JOIN.test(name)) node.arguments.forEach((item) => this.read(item, into));
    else if (VARIANTS.test(name)) {
      this.read(node.arguments[0], into);
      this.values(node.arguments[1]);
    } else this.complete = false;
  }

  /** cva() keeps classes in the values of a nested object. */
  values(node: Node | undefined): void {
    if (node?.type !== "ObjectExpression") return;
    for (const item of node.properties) {
      if (item.type !== "Property") continue;
      const key = item.key.type === "Identifier" ? item.key.name : "";
      if (key === "defaultVariants") continue;
      if (item.value.type === "ObjectExpression") this.values(item.value);
      else this.branch(item.value);
    }
  }

  result(node: Ast): ClassInfo {
    return { node, complete: this.complete, lists: [this.fixed, ...this.optional.map((list) => [...this.fixed, ...list])] };
  }
}

export function classesOf(element: JSXElement): ClassInfo | null {
  const found = attribute(element, "className", "class");
  if (!found) return null;
  const reader = new Reader();
  reader.read(found.value, reader.fixed);
  return reader.result(found as Ast);
}

/** Calls `check` once for every className and for every cn()/cva() call that stands on its own. */
export function onClasses(check: (info: ClassInfo) => void): Visitor {
  const isClassCall = (node: Ast): boolean =>
    node.type === "CallExpression" &&
    node.callee.type === "Identifier" &&
    (JOIN.test(node.callee.name) || VARIANTS.test(node.callee.name));
  const readAlready = (node: Ast): boolean => {
    for (let up = node.parent as Ast | null; up; up = up.parent as Ast | null) {
      if (up.type === "JSXAttribute") return isAttribute(up.name.name);
      if (isClassCall(up)) return true;
    }
    return false;
  };
  return {
    JSXElement: (node) => {
      const info = classesOf(node);
      if (info) check(info);
    },
    CallExpression: (node) => {
      if (!isClassCall(node) || readAlready(node)) return;
      const reader = new Reader();
      reader.call(node, reader.fixed);
      check(reader.result(node));
    },
  };
}

/** The class without its variants and its important mark: `md:hover:!p-4` gives `p-4`. */
export function utility(token: string): string {
  let depth = 0;
  let start = 0;
  for (const [index, char] of [...token].entries()) {
    if (char === "[" || char === "(") depth++;
    else if (char === "]" || char === ")") depth--;
    else if (char === ":" && depth === 0) start = index + 1;
  }
  return token.slice(start).replace(/^!|!$/g, "");
}

export const variants = (token: string): string => token.slice(0, token.lastIndexOf(utility(token)));
export const find = (list: Token[], pattern: RegExp): Token | undefined => list.find((item) => pattern.test(utility(item.text)));
/** Like `find`, but only for classes that always apply: no hover:, dark: or md: in front. */
export const findPlain = (list: Token[], pattern: RegExp): Token | undefined =>
  list.find((item) => pattern.test(item.text.replace(/^!|!$/g, "")));

/** Where a class is in the file, for a report that points at the class and not at the whole element. */
export function locate(context: Context, token: Token): AST.SourceLocation {
  const { sourceCode } = context;
  return { start: sourceCode.getLocFromIndex(token.range[0]), end: sourceCode.getLocFromIndex(token.range[1]) };
}
