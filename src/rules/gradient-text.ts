import { findPlain, locate, onClasses } from "../classes.ts";
import { createRule } from "../rule.ts";

export default createRule({
  name: "gradient-text",
  recommended: true,
  description: "No gradient-filled text",
  why: "The fill makes a headline harder to read, its contrast changes from letter to letter, and it disappears in forced-colours mode. Size, weight and one solid colour give the same emphasis.",
  bad: `<h1 className="bg-gradient-to-r from-teal-500 to-lime-500 bg-clip-text text-transparent">Ship faster</h1>`,
  good: `<h1 className="text-5xl font-semibold text-teal-900">Ship faster</h1>`,
  messages: { text: "Gradient text is hard to read. Use a solid colour and let size or weight carry the emphasis." },
  create: (context) =>
    onClasses((info) => {
      const list = info.lists.find((item) => findPlain(item, /^bg-clip-text$/) && findPlain(item, /^text-transparent$/));
      const clip = list && findPlain(list, /^bg-clip-text$/);
      if (clip) context.report({ loc: locate(context, clip), messageId: "text" });
    }),
});
