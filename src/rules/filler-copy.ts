import { onCopy } from "../copy.ts";
import { createRule } from "../rule.ts";

const PHRASES = [
  /\bunlock (the (full |true )?(power|potential)|your (full |true )?potential)\b/,
  /\bsupercharge your\b/,
  /\belevate your\b/,
  /\btake (your|the) [\w -]{2,40} to the next level\b/,
  /\bin today['’]s (fast-paced|digital|modern|competitive)\b/,
  /\brevolutioni[sz](e|ing) (the way|how|your)\b/,
  /\bseamless(ly)? (integrat\w+|experience)\b/,
  /\b(cutting-edge|game-changing|best-in-class|next-generation) (solutions?|platform|technology|tools?)\b/,
  /\bbuilt for the modern\b/,
  /\bsay goodbye to\b/,
];

export default createRule({
  name: "filler-copy",
  recommended: false,
  description: "No marketing phrases that fit any product",
  why: "If a sentence could stand on the page of any other product, it does not help the reader decide. Say what the product does, for whom, with a number or a name. Wording is a brand choice, so the rule is only in `strict`.",
  bad: `<p>Unlock your potential with cutting-edge solutions.</p>`,
  good: `<p>Send an invoice in two minutes and see when the client opens it.</p>`,
  messages: { filler: "\"{{phrase}}\" fits any product. Say what this one does." },
  create: (context) =>
    onCopy(({ text, node }) => {
      const found = PHRASES.map((phrase) => phrase.exec(text.toLowerCase())).find((match) => match !== null);
      if (!found) return;
      const phrase = text.slice(found.index, found.index + found[0].length);
      context.report({ node, messageId: "filler", data: { phrase } });
    }),
});
