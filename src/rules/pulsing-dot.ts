import { find, findPlain, locate, onClasses, type Token } from "../classes.ts";
import { createRule } from "../rule.ts";

const isDot = (list: Token[]): boolean =>
  findPlain(list, /^rounded-full$/) !== undefined &&
  (findPlain(list, /^size-(1|1\.5|2|2\.5|3)$/) !== undefined ||
    (findPlain(list, /^w-(1|1\.5|2|2\.5|3)$/) !== undefined && findPlain(list, /^h-(1|1\.5|2|2\.5|3)$/) !== undefined));

export default createRule({
  name: "pulsing-dot",
  recommended: false,
  description: "No blinking status dot as decoration",
  why: "A dot that pulses forever says \"this is live right now\" and keeps pulling the eye. Keep it for a state that really changes, and stop it for people who ask for less motion. A recording or online marker can be right, so the rule is only in `strict`. Larger shapes, such as a loading skeleton, are ignored.",
  bad: `<span className="size-2 rounded-full bg-green-500 animate-pulse" />`,
  good: `<span className="size-2 rounded-full bg-green-600" />`,
  messages: { dot: "`{{name}}` on a small dot never stops. Use a still dot with a text label." },
  create: (context) =>
    onClasses((info) => {
      const list = info.lists.find((item) => isDot(item) && find(item, /^animate-(pulse|ping)$/));
      const token = list && find(list, /^animate-(pulse|ping)$/);
      if (token) context.report({ loc: locate(context, token), messageId: "dot", data: { name: token.text } });
    }),
});
