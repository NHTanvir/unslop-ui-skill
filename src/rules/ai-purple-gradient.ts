import { type ClassInfo, findPlain, locate, onClasses, type Token } from "../classes.ts";
import { createRule } from "../rule.ts";

const PURPLE = /^(indigo|violet|purple|fuchsia)$/;
const FAMILY = /^(indigo|violet|purple|fuchsia|blue|sky|cyan|pink|rose)$/;

/** Only strong colours count: a pale `from-indigo-50 to-blue-100` tint is a normal background. */
function isPurpleGradient(list: Token[]): boolean {
  if (!findPlain(list, /^bg-(gradient-to-|linear-|radial|conic)/)) return false;
  const stops = list.filter((item) => /^(from|via|to)-[a-z]/.test(item.text));
  const colors = stops.map((item) => /^(?:from|via|to)-([a-z]+)-(\d+)(?:\/\d+)?$/.exec(item.text));
  if (colors.length < 2) return false;
  return (
    colors.every((color) => color !== null && FAMILY.test(color[1] ?? "") && Number(color[2]) >= 300) &&
    colors.some((color) => PURPLE.test(color?.[1] ?? ""))
  );
}

/** Hue in degrees of a #rrggbb colour, or null for a grey one. */
export function hue(hex: string): number | null {
  const [r = 0, g = 0, b = 0] = [1, 3, 5].map((index) => Number.parseInt(hex.slice(index, index + 2), 16));
  const max = Math.max(r, g, b);
  const range = max - Math.min(r, g, b);
  if (max === 0 || range / max < 0.25) return null;
  const sector = max === r ? ((g - b) / range + 6) % 6 : max === g ? (b - r) / range + 2 : (r - g) / range + 4;
  return sector * 60;
}

function isPurpleCss(css: string): boolean {
  const hues = [...(/gradient\((.*)\)/s.exec(css)?.[1] ?? "").matchAll(/#[0-9a-f]{6}\b/gi)].map(([hex]) => hue(hex));
  return hues.length > 1 && hues.every((item) => item !== null && item >= 190 && item <= 345) && hues.some((item) => item !== null && item >= 238 && item <= 300);
}

export default createRule({
  name: "ai-purple-gradient",
  recommended: true,
  description: "No purple-to-blue or purple-to-pink gradient",
  why: "This gradient is the default look of generated pages, so it says nothing about the product. The rule needs at least two strong colour stops, all of them from blue to pink and one of them purple. It reads Tailwind classes and hex colours in CSS strings.",
  bad: `<section className="bg-gradient-to-r from-purple-500 to-blue-500" />`,
  good: `<section className="bg-brand" />`,
  messages: { gradient: "Purple gradients are the stock look of generated pages. Use one colour from the brand." },
  create: (context) => ({
    ...onClasses((info: ClassInfo) => {
      const list = info.lists.find(isPurpleGradient);
      const stop = list && findPlain(list, /^from-/) ;
      if (list) context.report({ loc: stop ? locate(context, stop) : info.node.loc!, messageId: "gradient" });
    }),
    Literal: (node) => {
      if (typeof node.value === "string" && isPurpleCss(node.value)) context.report({ node, messageId: "gradient" });
    },
  }),
});
