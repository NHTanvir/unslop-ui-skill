import { onCopy } from "../copy.ts";
import { elementName, stringValue } from "../jsx.ts";
import { type Ast, createRule } from "../rule.ts";

const TEXT = /\b(lorem ipsum|dolor sit amet|john doe|jane doe|your (text|content|title|description) here)\b/i;
const IMAGE = /^(https?:)?\/\/(via\.placeholder\.com|placehold\.co|placeholder\.com|picsum\.photos|dummyimage\.com)\b|^\/?(api\/)?placeholder(\.svg|\/\d)/;

export default createRule({
  name: "placeholder-content",
  recommended: true,
  description: "No placeholder text or images",
  why: "Sample text and stock placeholder images tend to stay until a customer finds them. The `placeholder` prop of an input is not checked, because \"Jane Doe\" is a fair hint there.",
  bad: `<figure><img src="https://placehold.co/400" alt="" /><figcaption>Jane Doe</figcaption></figure>`,
  good: `<figure><img src={member.photo} alt="" /><figcaption>{member.name}</figcaption></figure>`,
  messages: {
    text: "\"{{text}}\" is sample text. Use the real content, or leave the element out until there is some.",
    image: "{{src}} is a placeholder image. Use a real asset.",
  },
  create: (context) => ({
    ...onCopy(({ text, node }) => {
      const found = TEXT.exec(text);
      if (found) context.report({ node, messageId: "text", data: { text: found[0] } });
    }),
    JSXAttribute: (node) => {
      const element = (node.parent as Ast).parent as Ast;
      const src = stringValue(node.value);
      if (node.name.name !== "src" || src === null || element.type !== "JSXElement") return;
      if (/^(img|Image|source|AvatarImage)$/.test(elementName(element)) && IMAGE.test(src)) {
        context.report({ node, messageId: "image", data: { src } });
      }
    },
  }),
});
