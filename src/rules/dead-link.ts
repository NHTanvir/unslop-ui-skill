import { attribute, elementName, staticText, stringValue } from "../jsx.ts";
import { createRule } from "../rule.ts";

export default createRule({
  name: "dead-link",
  recommended: true,
  description: "No links that go nowhere",
  why: "`href=\"#\"` jumps to the top of the page and puts a useless step into the browser history. A \"Back to top\" link is the one real use and is not reported.",
  bad: `<a href="#">Pricing</a>`,
  good: `<a href="/pricing">Pricing</a>`,
  messages: {
    dead: "href=\"{{href}}\" goes nowhere. Add the real address, or leave the link out until the page exists.",
    button: "href=\"{{href}}\" with onClick is a button. Use <button type=\"button\">.",
  },
  create: (context) => ({
    JSXElement: (node) => {
      if (!/^(a|Link|NavLink)$/.test(elementName(node))) return;
      const found = attribute(node, "href", "to");
      const href = found && stringValue(found.value)?.trim();
      if (href === undefined || href === null || !/^(#!?|javascript:.*|)$/i.test(href)) return;
      if (href === "#" && /\btop\b/i.test(staticText(node) ?? "top")) return;
      context.report({ node: found!, messageId: attribute(node, "onClick") ? "button" : "dead", data: { href } });
    },
  }),
});
