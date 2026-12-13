// src/jsx.ts
var HEADING = /^h[1-6]$/;
var OVERLAY = /(Dialog|Modal|Popover|Tooltip|Dropdown|Menu|Sheet|Drawer|Portal|HoverCard|Toast)/;
function elementName(node) {
  const name = node.openingElement.name;
  if (name.type === "JSXIdentifier") return name.name;
  return name.type === "JSXMemberExpression" ? name.property.name : "";
}
var isHeading = (node) => HEADING.test(elementName(node));
var isComponent = (node) => /^[A-Z]/.test(elementName(node));
var isOverlay = (node) => OVERLAY.test(elementName(node));
function attribute(node, ...names) {
  return node.openingElement.attributes.find(
    (item) => item.type === "JSXAttribute" && item.name.type === "JSXIdentifier" && names.includes(item.name.name)
  );
}
var hasSpread = (node) => node.openingElement.attributes.some((item) => item.type === "JSXSpreadAttribute");
function stringValue(node) {
  if (node?.type === "JSXExpressionContainer") return stringValue(node.expression);
  if (node?.type === "Literal") return typeof node.value === "string" ? node.value : null;
  if (node?.type === "TemplateLiteral" && node.expressions.length === 0) return node.quasis[0]?.value.cooked ?? null;
  return null;
}
function staticText(node) {
  let text = "";
  for (const child of node.children) {
    let part = null;
    if (child.type === "JSXText") part = child.value;
    else if (child.type === "JSXElement") part = isComponent(child) ? null : staticText(child);
    else if (child.type === "JSXExpressionContainer") {
      part = child.expression.type === "JSXEmptyExpression" ? "" : stringValue(child);
    }
    if (part === null) return null;
    text += part;
  }
  return text.replace(/\s+/g, " ").trim();
}
function* ancestors(node) {
  if (node.type === "JSXElement" && isOverlay(node)) return;
  for (let up = node.parent; up; up = up.parent) {
    if (up.type === "JSXAttribute") return;
    if (up.type !== "JSXElement") continue;
    if (isOverlay(up)) return;
    yield up;
  }
}
function nextElement(node) {
  const parent = node.parent;
  if (parent.type !== "JSXElement" && parent.type !== "JSXFragment") return null;
  for (const child of parent.children.slice(parent.children.indexOf(node) + 1)) {
    if (child.type === "JSXElement") return child;
    if (child.type !== "JSXText" || child.value.trim()) return null;
  }
  return null;
}
function* descendants(node) {
  for (const child of node.children) {
    if (child.type !== "JSXElement") continue;
    yield child;
    yield* descendants(child);
  }
}

// src/classes.ts
var JOIN = /^(cn|clsx|cx|classNames|classnames|twMerge|twJoin)$/;
var VARIANTS = /^(cva|tv)$/;
var isAttribute = (name) => name === "className" || name === "class";
var Reader = class {
  fixed = [];
  optional = [];
  complete = true;
  /** `start` is the position of the first character of `raw`. `glued` ends touch a `${}` and are not whole classes. */
  words(raw, start, into, gluedStart = false, gluedEnd = false) {
    for (const match of raw.matchAll(/\S+/g)) {
      const end = match.index + match[0].length;
      if (gluedStart && match.index === 0 || gluedEnd && end === raw.length) continue;
      into.push({ text: match[0], range: [start + match.index, start + end] });
    }
  }
  read(node, into) {
    const at = node?.range?.[0] ?? 0;
    switch (node?.type) {
      case void 0:
        return;
      case "JSXExpressionContainer":
        return this.read(node.expression, into);
      case "Literal":
        if (typeof node.value === "string") this.words(node.raw?.slice(1, -1) ?? "", at + 1, into);
        return;
      case "TemplateLiteral":
        node.quasis.forEach((part, index) => {
          const [start, end] = part.range ?? [0, 0];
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
  branch(node) {
    const list = [];
    this.read(node, list);
    if (list.length > 0) this.optional.push(list);
  }
  call(node, into) {
    const name = node.callee.type === "Identifier" ? node.callee.name : "";
    if (JOIN.test(name)) node.arguments.forEach((item) => this.read(item, into));
    else if (VARIANTS.test(name)) {
      this.read(node.arguments[0], into);
      this.values(node.arguments[1]);
    } else this.complete = false;
  }
  /** cva() keeps classes in the values of a nested object. */
  values(node) {
    if (node?.type !== "ObjectExpression") return;
    for (const item of node.properties) {
      if (item.type !== "Property") continue;
      const key = item.key.type === "Identifier" ? item.key.name : "";
      if (key === "defaultVariants") continue;
      if (item.value.type === "ObjectExpression") this.values(item.value);
      else this.branch(item.value);
    }
  }
  result(node) {
    return { node, complete: this.complete, lists: [this.fixed, ...this.optional.map((list) => [...this.fixed, ...list])] };
  }
};
function classesOf(element) {
  const found = attribute(element, "className", "class");
  if (!found) return null;
  const reader = new Reader();
  reader.read(found.value, reader.fixed);
  return reader.result(found);
}
function onClasses(check) {
  const isClassCall = (node) => node.type === "CallExpression" && node.callee.type === "Identifier" && (JOIN.test(node.callee.name) || VARIANTS.test(node.callee.name));
  const readAlready = (node) => {
    for (let up = node.parent; up; up = up.parent) {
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
    }
  };
}
function utility(token) {
  let depth = 0;
  let start = 0;
  for (const [index, char] of [...token].entries()) {
    if (char === "[" || char === "(") depth++;
    else if (char === "]" || char === ")") depth--;
    else if (char === ":" && depth === 0) start = index + 1;
  }
  return token.slice(start).replace(/^!|!$/g, "");
}
var find = (list, pattern) => list.find((item) => pattern.test(utility(item.text)));
var findPlain = (list, pattern) => list.find((item) => pattern.test(item.text.replace(/^!|!$/g, "")));
function locate(context, token) {
  const { sourceCode } = context;
  return { start: sourceCode.getLocFromIndex(token.range[0]), end: sourceCode.getLocFromIndex(token.range[1]) };
}

// src/rule.ts
var PAGE = "https://github.com/NHTanvir/unslop-ui-skill/blob/master/skills/unslop-ui/references/rules.md";
function createRule(rule) {
  const { name, messages, hasSuggestions = false, create, ...docs } = rule;
  return {
    meta: { type: "suggestion", schema: [], hasSuggestions, messages, docs: { ...docs, url: `${PAGE}#${name}` } },
    create: (context) => create(context)
  };
}

// src/rules/ai-purple-gradient.ts
var PURPLE = /^(indigo|violet|purple|fuchsia)$/;
var FAMILY = /^(indigo|violet|purple|fuchsia|blue|sky|cyan|pink|rose)$/;
function isPurpleGradient(list) {
  if (!findPlain(list, /^bg-(gradient-to-|linear-|radial|conic)/)) return false;
  const stops = list.filter((item) => /^(from|via|to)-[a-z]/.test(item.text));
  const colors = stops.map((item) => /^(?:from|via|to)-([a-z]+)-(\d+)(?:\/\d+)?$/.exec(item.text));
  if (colors.length < 2) return false;
  return colors.every((color) => color !== null && FAMILY.test(color[1] ?? "") && Number(color[2]) >= 300) && colors.some((color) => PURPLE.test(color?.[1] ?? ""));
}
function hue(hex) {
  const [r = 0, g = 0, b = 0] = [1, 3, 5].map((index) => Number.parseInt(hex.slice(index, index + 2), 16));
  const max = Math.max(r, g, b);
  const range = max - Math.min(r, g, b);
  if (max === 0 || range / max < 0.25) return null;
  const sector = max === r ? ((g - b) / range + 6) % 6 : max === g ? (b - r) / range + 2 : (r - g) / range + 4;
  return sector * 60;
}
function isPurpleCss(css) {
  const hues = [...(/gradient\((.*)\)/s.exec(css)?.[1] ?? "").matchAll(/#[0-9a-f]{6}\b/gi)].map(([hex]) => hue(hex));
  return hues.length > 1 && hues.every((item) => item !== null && item >= 190 && item <= 345) && hues.some((item) => item !== null && item >= 238 && item <= 300);
}
var ai_purple_gradient_default = createRule({
  name: "ai-purple-gradient",
  recommended: true,
  description: "No purple-to-blue or purple-to-pink gradient",
  why: "This gradient is the default look of generated pages, so it says nothing about the product. The rule needs at least two strong colour stops, all of them from blue to pink and one of them purple. It reads Tailwind classes and hex colours in CSS strings.",
  bad: `<section className="bg-gradient-to-r from-purple-500 to-blue-500" />`,
  good: `<section className="bg-brand" />`,
  messages: { gradient: "Purple gradients are the stock look of generated pages. Use one colour from the brand." },
  create: (context) => ({
    ...onClasses((info) => {
      const list = info.lists.find(isPurpleGradient);
      const stop = list && findPlain(list, /^from-/);
      if (list) context.report({ loc: stop ? locate(context, stop) : info.node.loc, messageId: "gradient" });
    }),
    Literal: (node) => {
      if (typeof node.value === "string" && isPurpleCss(node.value)) context.report({ node, messageId: "gradient" });
    }
  })
});

// src/rules/clickable-div.ts
var STATIC = /^(div|span|p|li|section|article|i|img|svg)$/;
var CONTROL = /^(a|button|input|select|textarea|summary|Link|NavLink|Button|IconButton)$/;
function onlyStops(node) {
  if (node?.type !== "JSXExpressionContainer" || node.expression.type !== "ArrowFunctionExpression") return false;
  const { body } = node.expression;
  const steps = body.type === "BlockStatement" ? body.body.map((item) => item.type === "ExpressionStatement" ? item.expression : item) : [body];
  return steps.every(
    (step) => step.type === "CallExpression" && step.callee.type === "MemberExpression" && step.callee.property.type === "Identifier" && /^(stopPropagation|preventDefault)$/.test(step.callee.property.name)
  );
}
var hasControl = (node) => [...descendants(node)].some((item) => CONTROL.test(elementName(item)));
var clickable_div_default = createRule({
  name: "clickable-div",
  recommended: true,
  description: "Use a button or a link for clicks",
  why: "A `div` with `onClick` cannot be reached with the Tab key and a screen reader does not announce it as a control. Elements with a `role`, with spread props or with a real control inside are not reported, because the keyboard path may be there.",
  bad: `<div onClick={openPlan}>Change plan</div>`,
  good: `<button type="button" onClick={openPlan}>Change plan</button>`,
  messages: { click: '<{{name}} onClick> does not work with a keyboard. Use <button type="button">, or <a href> when it opens a page.' },
  create: (context) => ({
    JSXElement: (node) => {
      const name = elementName(node);
      const click = attribute(node, "onClick");
      if (!click || !STATIC.test(name) || hasSpread(node) || attribute(node, "role", "aria-hidden")) return;
      if (onlyStops(click.value) || hasControl(node)) return;
      context.report({ node: node.openingElement, messageId: "click", data: { name } });
    }
  })
});

// src/rules/dead-link.ts
var dead_link_default = createRule({
  name: "dead-link",
  recommended: true,
  description: "No links that go nowhere",
  why: '`href="#"` jumps to the top of the page and puts a useless step into the browser history. A "Back to top" link is the one real use and is not reported.',
  bad: `<a href="#">Pricing</a>`,
  good: `<a href="/pricing">Pricing</a>`,
  messages: {
    dead: 'href="{{href}}" goes nowhere. Add the real address, or leave the link out until the page exists.',
    button: 'href="{{href}}" with onClick is a button. Use <button type="button">.'
  },
  create: (context) => ({
    JSXElement: (node) => {
      if (!/^(a|Link|NavLink)$/.test(elementName(node))) return;
      const found = attribute(node, "href", "to");
      const href = found && stringValue(found.value)?.trim();
      if (href === void 0 || href === null || !/^(#!?|javascript:.*|)$/i.test(href)) return;
      if (href === "#" && /\btop\b/i.test(staticText(node) ?? "top")) return;
      context.report({ node: found, messageId: attribute(node, "onClick") ? "button" : "dead", data: { href } });
    }
  })
});

// src/copy.ts
var KEYS = /^(title|subtitle|heading|headline|description|text|label|message|tagline|caption|body|content|quote|alt)$/;
function onCopy(check) {
  const element = (node) => node.type === "JSXElement" ? node : null;
  return {
    JSXText: (node) => {
      const text = node.value.replace(/\s+/g, " ").trim();
      if (text) check({ text, node, name: "", element: element(node.parent) });
    },
    Literal: (node) => {
      if (typeof node.value !== "string") return;
      const text = node.value.replace(/\s+/g, " ").trim();
      if (!text) return;
      let up = node.parent;
      if (up.type === "Property") {
        const key = up.key.type === "Identifier" ? up.key.name : "";
        if (up.value === node && KEYS.test(key)) check({ text, node, name: key, element: null });
        return;
      }
      while (up.type === "ConditionalExpression" || up.type === "LogicalExpression") up = up.parent;
      if (up.type === "JSXExpressionContainer") up = up.parent;
      if (up.type === "JSXElement" || up.type === "JSXFragment") check({ text, node, name: "", element: element(up) });
      else if (up.type === "JSXAttribute" && typeof up.name.name === "string" && KEYS.test(up.name.name)) {
        check({ text, node, name: up.name.name, element: element(up.parent.parent) });
      }
    }
  };
}
var EMOJI = new RegExp("(?:\\p{Emoji_Presentation}|\\p{Extended_Pictographic}\uFE0F)(?:\\p{Emoji_Modifier}|\u200D|\uFE0F|\\p{Extended_Pictographic})*", "gu");

// src/rules/emoji-heading.ts
var emoji_heading_default = createRule({
  name: "emoji-heading",
  recommended: false,
  hasSuggestions: true,
  description: "No emoji in headings",
  why: "An emoji before every heading is decoration that carries no meaning, and a screen reader reads it out each time. Some brands do write this way, so the rule is only in `strict`.",
  bad: `<h2>\u{1F680} Deploy in one command</h2>`,
  good: `<h2>Deploy in one command</h2>`,
  messages: { emoji: "The emoji in this heading adds no information. Remove it.", remove: "Remove the emoji" },
  create: (context) => onCopy(({ text, node, name, element }) => {
    if (name || !element || !isHeading(element) || text.search(EMOJI) < 0) return;
    const source = context.sourceCode.getText(node);
    const emoji = new RegExp(`[ \\t]*(?:${EMOJI.source})[ \\t]*`, "gu");
    const clean = source.replace(
      emoji,
      (match, at) => /[^\s"'`]/.test(source[at - 1] ?? "") && /[^\s"'`]/.test(source[at + match.length] ?? "") ? " " : ""
    );
    context.report({
      node,
      messageId: "emoji",
      suggest: [{ messageId: "remove", fix: (fixer) => fixer.replaceText(node, clean) }]
    });
  })
});

// src/rules/emoji-only-control.ts
var CONTROL2 = /^(a|button|Link|NavLink|Button|IconButton)$/;
var emoji_only_control_default = createRule({
  name: "emoji-only-control",
  recommended: true,
  description: "No button or link with only an emoji in it",
  why: `A screen reader announces the emoji's own name, such as "rocket", and not what the button does. The drawing also differs on every system and ignores the text colour.`,
  bad: `<button type="button" onClick={launch}>\u{1F680}</button>`,
  good: `<button type="button" onClick={launch} aria-label="Launch the campaign"><RocketIcon /></button>`,
  messages: { emoji: '"{{emoji}}" is the only name of this {{name}}. Use an icon from the icon set and an `aria-label` that says what happens.' },
  create: (context) => ({
    JSXElement: (node) => {
      const name = elementName(node);
      if (!CONTROL2.test(name) || hasSpread(node) || attribute(node, "aria-label", "aria-labelledby", "title")) return;
      const text = staticText(node);
      if (!text || text.replace(EMOJI, "").trim()) return;
      context.report({ node: node.openingElement, messageId: "emoji", data: { emoji: text, name } });
    }
  })
});

// src/rules/filler-copy.ts
var PHRASES = [
  /\bunlock (the (full |true )?(power|potential)|your (full |true )?potential)\b/,
  /\bsupercharge your\b/,
  /\belevate your\b/,
  /\btake (your|the) [\w -]{2,40} to the next level\b/,
  /\bin today['’]s (fast-paced|digital|modern|competitive)\b/,
  /\brevolutioni[sz](e|ing) (the way|how|your)\b/,
  /\bseamless(ly)? (integrat\w+|experience)\b/,
  /\b(cutting-edge|game-changing|best-in-class|next-generation) (solutions?|platform|technology|tools?)\b/,
  /\bbuilt for the modern\b/,
  /\bsay goodbye to\b/
];
var filler_copy_default = createRule({
  name: "filler-copy",
  recommended: false,
  description: "No marketing phrases that fit any product",
  why: "If a sentence could stand on the page of any other product, it does not help the reader decide. Say what the product does, for whom, with a number or a name. Wording is a brand choice, so the rule is only in `strict`.",
  bad: `<p>Unlock your potential with cutting-edge solutions.</p>`,
  good: `<p>Send an invoice in two minutes and see when the client opens it.</p>`,
  messages: { filler: '"{{phrase}}" fits any product. Say what this one does.' },
  create: (context) => onCopy(({ text, node }) => {
    const found = PHRASES.map((phrase2) => phrase2.exec(text.toLowerCase())).find((match) => match !== null);
    if (!found) return;
    const phrase = text.slice(found.index, found.index + found[0].length);
    context.report({ node, messageId: "filler", data: { phrase } });
  })
});

// src/rules/generic-error-copy.ts
var GENERIC = /^(something went wrong|an? (unexpected |unknown )?error (has )?occurr?ed|an? (unexpected|unknown) error|something unexpected happened)$/;
var OOPS = /^(oops|whoops|uh[ -]?oh|oh no)\b[\s!.,:-]*/;
var CALLS = /^(alert|toast|setError|setErrorMessage|showError)$/;
function isGeneric(text) {
  const plain = text.toLowerCase().replace(EMOJI, "").replace(/[\s!.…]+$/, "").trim();
  const rest = plain.replace(OOPS, "").replace(/[\s!.,:;–—-]*(please |and )?(try|refresh|reload)( the page)?( and try)?( again)?( later)?$/, "").trim();
  return GENERIC.test(rest) || OOPS.test(`${plain} `) && rest === "";
}
var isDynamic = (node) => node.type === "JSXExpressionContainer" && node.expression.type !== "JSXEmptyExpression" && stringValue(node) === null;
var contains = (outer, inner) => (outer.range?.[0] ?? 0) <= (inner.range?.[0] ?? 0) && (inner.range?.[1] ?? 0) <= (outer.range?.[1] ?? 0);
function hasDetail({ name, element, node }) {
  if (!element) return false;
  if (name) {
    const others = ["description", "message", "children", "subtitle"].filter((item) => item !== name);
    const other = attribute(element, ...others);
    return other !== void 0 && !isGeneric(stringValue(other.value) ?? "detail") || element.children.some((child) => child.type !== "JSXText");
  }
  const own = element.children.some((child) => isDynamic(child) && !contains(child, node));
  const parent = element.parent;
  if (own || parent.type !== "JSXElement" && parent.type !== "JSXFragment") return own;
  return parent.children.slice(parent.children.indexOf(element) + 1).some((child) => {
    if (isDynamic(child)) return true;
    if (child.type !== "JSXElement" || /^(a|button|Button|Link)$/.test(elementName(child))) return false;
    const text = staticText(child);
    return text === null || text.split(" ").length > 3 && !isGeneric(text) && !/^please try again/i.test(text);
  });
}
var generic_error_copy_default = createRule({
  name: "generic-error-copy",
  recommended: true,
  description: "Error messages say what failed",
  why: '"Oops! Something went wrong" tells people nothing they can act on. Name the thing that failed and the next step. The text passes as a title when details follow it, such as `{error.message}` or a sentence with the reason.',
  bad: `<p role="alert">Oops! Something went wrong. Please try again later.</p>`,
  good: `<p role="alert">We could not save the invoice. Check your connection and press Save again.</p>`,
  messages: { generic: '"{{text}}" does not say what failed. Name the action and the next step.' },
  create: (context) => ({
    ...onCopy((copy) => {
      if (isGeneric(copy.text) && !hasDetail(copy)) context.report({ node: copy.node, messageId: "generic", data: { text: copy.text } });
    }),
    CallExpression: (node) => {
      const { callee } = node;
      const target = callee.type === "MemberExpression" ? callee.object : callee;
      const text = stringValue(node.arguments[0]);
      if (target.type !== "Identifier" || !CALLS.test(target.name) || node.arguments.length !== 1 || !text) return;
      if (isGeneric(text)) context.report({ node: node.arguments[0], messageId: "generic", data: { text } });
    }
  })
});

// src/rules/gradient-text.ts
var gradient_text_default = createRule({
  name: "gradient-text",
  recommended: true,
  description: "No gradient-filled text",
  why: "The fill makes a headline harder to read, its contrast changes from letter to letter, and it disappears in forced-colours mode. Size, weight and one solid colour give the same emphasis.",
  bad: `<h1 className="bg-gradient-to-r from-teal-500 to-lime-500 bg-clip-text text-transparent">Ship faster</h1>`,
  good: `<h1 className="text-5xl font-semibold text-teal-900">Ship faster</h1>`,
  messages: { text: "Gradient text is hard to read. Use a solid colour and let size or weight carry the emphasis." },
  create: (context) => onClasses((info) => {
    const list = info.lists.find((item) => findPlain(item, /^bg-clip-text$/) && findPlain(item, /^text-transparent$/));
    const clip = list && findPlain(list, /^bg-clip-text$/);
    if (clip) context.report({ loc: locate(context, clip), messageId: "text" });
  })
});

// src/rules/icon-tile.ts
function isTile(list) {
  const has = (pattern) => findPlain(list, pattern) !== void 0;
  const square = has(/^size-(8|9|10|11|12|14|16)$/) || has(/^w-(8|9|10|11|12|14|16)$/) && has(/^h-(8|9|10|11|12|14|16)$/);
  return square && has(/^rounded(-(md|lg|xl|2xl|3xl|full))?$/) && has(/^bg-/);
}
var icon_tile_default = createRule({
  name: "icon-tile",
  recommended: false,
  description: "No tinted icon square above every heading",
  why: "A small icon in a rounded, tinted box above a heading is the feature card that every generated page has. The icon repeats the heading and pushes the text down. It is a matter of taste, so the rule is only in `strict`.",
  bad: `<li><div className="flex size-12 items-center justify-center rounded-lg bg-blue-100"><BoltIcon /></div><h3>Fast builds</h3></li>`,
  good: `<li><h3>Builds finish in 40 seconds</h3></li>`,
  messages: { tile: "An icon in a tinted box above the heading adds nothing the heading does not say. Remove it, or show a real example." },
  create: (context) => ({
    JSXElement: (node) => {
      const children = node.children.filter((child) => child.type !== "JSXText" || child.value.trim());
      const [icon] = children;
      if (children.length !== 1 || icon?.type !== "JSXElement" || !(isComponent(icon) || /^(svg|i)$/.test(elementName(icon)))) return;
      if (!classesOf(node)?.lists.some(isTile)) return;
      const next = nextElement(node);
      if (next && (isHeading(next) || elementName(next) === "CardTitle")) context.report({ node: node.openingElement, messageId: "tile" });
    }
  })
});

// src/rules/nested-cards.ts
var BOX = /^(div|section|article|aside|ul|ol|li|main|form|figure|fieldset)$/;
function looksLikeCard(list) {
  const has = (pattern) => findPlain(list, pattern) !== void 0;
  if (has(/^card$/)) return true;
  const edge = has(/^border(-[248])?$/) || has(/^shadow(-(xs|sm|md|lg|xl|2xl))?$/) || has(/^ring(-[12])?$/);
  const space = has(/^p-([3-9]|1\d)$/) || has(/^px-([3-9]|1\d)$/) && has(/^py-([3-9]|1\d)$/);
  return has(/^rounded-(lg|xl|2xl|3xl|4xl)$/) && edge && space;
}
function isCard(node) {
  if (elementName(node) === "Card") return true;
  return BOX.test(elementName(node)) && (classesOf(node)?.lists.some(looksLikeCard) ?? false);
}
var nested_cards_default = createRule({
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
    }
  })
});

// src/rules/outline-none-without-focus.ts
var CONTROL3 = /^(a|button|input|select|textarea|summary)$/;
var REMOVES = /^outline-(none|hidden|0)$/;
var FOCUS = /focus/;
var showsFocus = (token) => FOCUS.test(token.text) && !REMOVES.test(utility(token.text));
var outline_none_without_focus_default = createRule({
  name: "outline-none-without-focus",
  recommended: true,
  hasSuggestions: true,
  description: "Do not remove the focus outline without a replacement",
  why: "Without an outline a keyboard user cannot see where they are. The rule checks controls and elements with `tabIndex={0}`. It is silent when another focus style is there, when a parent uses `focus-within:`, and when part of the class list is only known at run time.",
  bad: `<button className="rounded px-3 outline-none">Save</button>`,
  good: `<button className="rounded px-3 outline-none focus-visible:ring-2">Save</button>`,
  messages: {
    noFocus: "`{{name}}` removes the focus outline and nothing replaces it. Add a visible `focus-visible:` style.",
    addRing: "Add `focus-visible:ring-2`"
  },
  create: (context) => ({
    JSXElement: (node) => {
      const tab = attribute(node, "tabIndex")?.value;
      const focusable = tab?.type === "JSXExpressionContainer" && tab.expression.type === "Literal" && tab.expression.value === 0;
      if (!CONTROL3.test(elementName(node)) && !focusable && stringValue(tab) !== "0") return;
      const info = classesOf(node);
      const tokens = info?.lists.flat() ?? [];
      const removed = tokens.find((token) => REMOVES.test(utility(token.text)));
      if (!info?.complete || !removed || tokens.some(showsFocus)) return;
      if (tokens.some((token) => /^(peer|sr-only)(\/|$)/.test(token.text))) return;
      for (const parent of ancestors(node)) if (classesOf(parent)?.lists.flat().some(showsFocus)) return;
      context.report({
        loc: locate(context, removed),
        messageId: "noFocus",
        data: { name: removed.text },
        suggest: [{ messageId: "addRing", fix: (fixer) => fixer.insertTextAfterRange(removed.range, " focus-visible:ring-2") }]
      });
    }
  })
});

// src/rules/placeholder-content.ts
var TEXT = /\b(lorem ipsum|dolor sit amet|john doe|jane doe|your (text|content|title|description) here)\b/i;
var IMAGE = /^(https?:)?\/\/(via\.placeholder\.com|placehold\.co|placeholder\.com|picsum\.photos|dummyimage\.com)\b|^\/?(api\/)?placeholder(\.svg|\/\d)/;
var placeholder_content_default = createRule({
  name: "placeholder-content",
  recommended: true,
  description: "No placeholder text or images",
  why: 'Sample text and stock placeholder images tend to stay until a customer finds them. The `placeholder` prop of an input is not checked, because "Jane Doe" is a fair hint there.',
  bad: `<figure><img src="https://placehold.co/400" alt="" /><figcaption>Jane Doe</figcaption></figure>`,
  good: `<figure><img src={member.photo} alt="" /><figcaption>{member.name}</figcaption></figure>`,
  messages: {
    text: '"{{text}}" is sample text. Use the real content, or leave the element out until there is some.',
    image: "{{src}} is a placeholder image. Use a real asset."
  },
  create: (context) => ({
    ...onCopy(({ text, node }) => {
      const found = TEXT.exec(text);
      if (found) context.report({ node, messageId: "text", data: { text: found[0] } });
    }),
    JSXAttribute: (node) => {
      const element = node.parent.parent;
      const src = stringValue(node.value);
      if (node.name.name !== "src" || src === null || element.type !== "JSXElement") return;
      if (/^(img|Image|source|AvatarImage)$/.test(elementName(element)) && IMAGE.test(src)) {
        context.report({ node, messageId: "image", data: { src } });
      }
    }
  })
});

// src/rules/pulsing-dot.ts
var isDot = (list) => findPlain(list, /^rounded-full$/) !== void 0 && (findPlain(list, /^size-(1|1\.5|2|2\.5|3)$/) !== void 0 || findPlain(list, /^w-(1|1\.5|2|2\.5|3)$/) !== void 0 && findPlain(list, /^h-(1|1\.5|2|2\.5|3)$/) !== void 0);
var pulsing_dot_default = createRule({
  name: "pulsing-dot",
  recommended: false,
  description: "No blinking status dot as decoration",
  why: 'A dot that pulses forever says "this is live right now" and keeps pulling the eye. Keep it for a state that really changes, and stop it for people who ask for less motion. A recording or online marker can be right, so the rule is only in `strict`. Larger shapes, such as a loading skeleton, are ignored.',
  bad: `<span className="size-2 rounded-full bg-green-500 animate-pulse" />`,
  good: `<span className="size-2 rounded-full bg-green-600" />`,
  messages: { dot: "`{{name}}` on a small dot never stops. Use a still dot with a text label." },
  create: (context) => onClasses((info) => {
    const list = info.lists.find((item) => isDot(item) && find(item, /^animate-(pulse|ping)$/));
    const token = list && find(list, /^animate-(pulse|ping)$/);
    if (token) context.report({ loc: locate(context, token), messageId: "dot", data: { name: token.text } });
  })
});

// src/rules/transition-all.ts
var LAYOUT = /:!?-?(w|h|size|min-w|min-h|max-w|max-h|p[xytrbl]?|m[xytrbl]?|gap|inset|top|right|bottom|left|grid-cols|grid-rows|basis|rounded|border)-/;
var transition_all_default = createRule({
  name: "transition-all",
  recommended: true,
  hasSuggestions: true,
  description: "Name the properties instead of `transition-all`",
  why: "It animates every property that changes, including width, height and padding, which makes the browser lay out the page on each frame. Tailwind's `transition` covers colours, opacity, shadow, filter and transform.",
  bad: `<button className="transition-all hover:bg-slate-800">Save</button>`,
  good: `<button className="transition-colors hover:bg-slate-800">Save</button>`,
  messages: {
    all: "`transition-all` also animates layout. Name what changes, such as `transition-colors` or `transition-transform`.",
    useTransition: "Use `transition` (colours, opacity, shadow, filter and transform)"
  },
  create: (context) => ({
    ...onClasses((info) => {
      const tokens = new Map(info.lists.flat().map((token) => [token.range[0], token]));
      const layout = [...tokens.values()].some((token) => LAYOUT.test(token.text));
      for (const token of tokens.values()) {
        if (utility(token.text) !== "transition-all") continue;
        const text = token.text.replace("transition-all", "transition");
        context.report({
          loc: locate(context, token),
          messageId: "all",
          suggest: layout ? [] : [{ messageId: "useTransition", fix: (fixer) => fixer.replaceTextRange(token.range, text) }]
        });
      }
    }),
    Literal: (node) => {
      const parent = node.parent;
      if (parent.type !== "Property" || parent.value !== node || parent.key.type !== "Identifier") return;
      if (parent.key.name === "transition" && /^all\b/.test(String(node.value))) context.report({ node, messageId: "all" });
    }
  })
});

// src/rules/unsourced-stat.ts
var NUMBER = /^[$€£]?\d[\d.,]*\s?([KMB]|million|billion|thousand)?\+$/i;
var UPTIME = /^9\d(\.\d+)?\s?%$/;
var CLAIM = /\b(trusted|loved|used|chosen) by (over |more than )?([\d.,]+\s?[KMB]?\b\+?|thousands|millions|hundreds)/i;
var STAT_KEY = /^(value|number|stat|metric|figure)$/;
var unsourced_stat_default = createRule({
  name: "unsourced-stat",
  recommended: false,
  description: "Numbers in marketing copy need a source",
  why: '"10,000+" and "99.9%" are the numbers a generated page makes up. The rule cannot know if yours is true, so it is only in `strict`. It is silent when a `source:` comment stands close to the number, or when a parent has a `data-source` prop.',
  bad: `<dl><dt>Active users</dt><dd>10,000+</dd></dl>`,
  good: `<dl>{/* source: billing export, 2026-11-30 */}<dt>Paying teams</dt><dd>1,240+</dd></dl>`,
  messages: { stat: '"{{text}}" has no source. Read it from data, add a `source:` comment, or remove it.' },
  create: (context) => {
    const { sourceCode } = context;
    const hasSource = (node) => {
      let up = node.parent;
      for (let level = 0; up && level < 6; up = up.parent) {
        if (up.type === "JSXElement") {
          level++;
          if (attribute(up, "data-source")) return true;
        }
        if (up.type === "Program" || up.type === "BlockStatement") return false;
        const comments = [...sourceCode.getCommentsBefore(up), ...level < 4 ? sourceCode.getCommentsInside(up) : []];
        if (comments.some((comment) => /\bsources?:/i.test(comment.value))) return true;
      }
      return false;
    };
    const check = (text, node, number) => {
      const found = number ? NUMBER.test(text) || UPTIME.test(text) : CLAIM.test(text);
      if (found && !hasSource(node)) context.report({ node, messageId: "stat", data: { text } });
    };
    const copy = onCopy(({ text, node, name }) => check(text, node, !name && !CLAIM.test(text)));
    return {
      ...copy,
      Literal: (node) => {
        copy.Literal?.(node);
        const parent = node.parent;
        if (typeof node.value !== "string" || parent.type !== "Property" || parent.value !== node) return;
        if (parent.key.type === "Identifier" && STAT_KEY.test(parent.key.name)) check(node.value.trim(), node, true);
      }
    };
  }
});

// src/index.ts
var rules = {
  "ai-purple-gradient": ai_purple_gradient_default,
  "clickable-div": clickable_div_default,
  "dead-link": dead_link_default,
  "emoji-only-control": emoji_only_control_default,
  "generic-error-copy": generic_error_copy_default,
  "gradient-text": gradient_text_default,
  "nested-cards": nested_cards_default,
  "outline-none-without-focus": outline_none_without_focus_default,
  "placeholder-content": placeholder_content_default,
  "transition-all": transition_all_default,
  "emoji-heading": emoji_heading_default,
  "filler-copy": filler_copy_default,
  "icon-tile": icon_tile_default,
  "pulsing-dot": pulsing_dot_default,
  "unsourced-stat": unsourced_stat_default
};
var plugin = { meta: { name: "unslop-ui-skill", version: "0.1.0" }, rules };
function config(name, names) {
  return {
    name: `unslop-ui/${name}`,
    files: ["**/*.{jsx,tsx}"],
    languageOptions: { parserOptions: { ecmaFeatures: { jsx: true } } },
    plugins: { "unslop-ui": plugin },
    rules: Object.fromEntries(names.map((rule) => [`unslop-ui/${rule}`, "error"]))
  };
}
var all = Object.keys(rules);
var configs = {
  recommended: config("recommended", all.filter((name) => rules[name]?.meta.docs.recommended)),
  strict: config("strict", all)
};
var index_default = Object.assign(plugin, { configs });
export {
  configs,
  index_default as default,
  rules
};
