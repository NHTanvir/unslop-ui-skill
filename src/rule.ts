// One small wrapper around ESLint's rule format: typed JSX visitors and the texts the docs are generated from.
import type { Rule } from "eslint";
import type { CallExpression, JSXAttribute, JSXElement, JSXText, Literal, Node } from "estree-jsx";

export type Ast<T extends Node = Node> = T & Rule.NodeParentExtension;
export type Context = Rule.RuleContext;

export interface Visitor {
  JSXElement?: (node: Ast<JSXElement>) => void;
  JSXAttribute?: (node: Ast<JSXAttribute>) => void;
  JSXText?: (node: Ast<JSXText>) => void;
  Literal?: (node: Ast<Literal>) => void;
  CallExpression?: (node: Ast<CallExpression>) => void;
}

export interface RuleDocs {
  description: string;
  url: string;
  recommended: boolean;
  why: string;
  bad: string;
  good: string;
}

export interface UnslopRule extends Rule.RuleModule {
  meta: Rule.RuleMetaData & { docs: RuleDocs; messages: Record<string, string> };
}

interface Definition extends Omit<RuleDocs, "url"> {
  name: string;
  messages: Record<string, string>;
  hasSuggestions?: boolean;
  create: (context: Context) => Visitor;
}

const PAGE = "https://github.com/NHTanvir/unslop-ui-skill/blob/master/skills/unslop-ui/references/rules.md";

export function createRule(rule: Definition): UnslopRule {
  const { name, messages, hasSuggestions = false, create, ...docs } = rule;
  return {
    meta: { type: "suggestion", schema: [], hasSuggestions, messages, docs: { ...docs, url: `${PAGE}#${name}` } },
    create: (context) => create(context) as Rule.RuleListener,
  };
}
