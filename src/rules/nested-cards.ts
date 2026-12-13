import type { JSXElement } from "estree-jsx";
import { classesOf, findPlain, type Token } from "../classes.ts";
import { ancestors, elementName } from "../jsx.ts";
import { createRule } from "../rule.ts";

const BOX = /^(div|section|article|aside|ul|ol|li|main|form|figure|fieldset)$/;

function looksLikeCard(list: Token[]): boolean {
  const has = (pattern: RegExp): boolean => findPlain(list, pattern) !== undefined;
  if (has(/^card$/)) return true;
  const edge = has(/^border(-[248])?$/) || has(/^shadow(-(xs|sm|md|lg|xl|2xl))?$/) || has(/^ring(-[12])?$/);
  const space = has(/^p-([3-9]|1\d)$/) || (has(/^px-([3-9]|1\d)$/) && has(/^py-([3-9]|1\d)$/));
  return has(/^rounded-(lg|xl|2xl|3xl|4xl)$/) && edge && space;
}

function isCard(node: JSXElement): boolean {
  if (elementName(node) === "Card") return true;
  return BOX.test(elementName(node)) && (classesOf(node)?.lists.some(looksLikeCard) ?? false);
}

export default createRule({
  name: "nested-cards",
  recommended: true,
  description: "No card inside another card",
  why: "A box in a box adds a second border, a second radius and double padding, and the reader can no longer see which group matters. The rule looks at real parent elements, so two cards next to each other are never reported. Dialogs and popovers start a new layer and are ignored.",
  bad: `<Card><div className="rounded-xl border p-4">Plan</div></Card>`,
  good: `<Card><div className="border-t pt-4">Plan</div></Card>`,
  messages: { nested: "This card is inside the card on line {{line}}. Group with space, a heading or one dividing line instead." },
  create: (context) => ({
    JSXElement: (node) => {
      if (!isCard(node)) return;
      for (const parent of ancestors(node)) {
        if (!isCard(parent)) continue;
        context.report({ node: node.openingElement, messageId: "nested", data: { line: String(parent.loc?.start.line) } });
        return;
      }
    },
  }),
});
