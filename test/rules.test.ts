// Every case runs twice: as JSX with ESLint's own parser and as TSX with the TypeScript parser.
import { describe, it } from "node:test";
import * as typescript from "@typescript-eslint/parser";
import { RuleTester } from "eslint";
import { rules } from "../src/index.ts";

RuleTester.describe = describe;
RuleTester.it = it;

const languages = {
  jsx: { ecmaVersion: "latest", sourceType: "module", parserOptions: { ecmaFeatures: { jsx: true } } },
  tsx: { parser: typescript, parserOptions: { ecmaFeatures: { jsx: true } } },
} as const;

interface Bad {
  code: string;
  id: string;
  /** The code after the quick fix. */
  fixed?: string;
  line?: number;
  column?: number;
  count?: number;
}

function check(name: string, suggestion: string | null, valid: string[], invalid: Bad[]): void {
  for (const [language, languageOptions] of Object.entries(languages)) {
    const tester = new RuleTester({ languageOptions: languageOptions as never });
    tester.run(`${name} (${language})`, rules[name]!, {
      valid: valid.map((code) => ({ code, filename: `case.${language}` })),
      invalid: invalid.map(({ code, id, fixed, line, column, count = 1 }) => ({
        code,
        filename: `case.${language}`,
        errors: Array.from({ length: count }, () => ({
          messageId: id,
          ...(line ? { line } : {}),
          ...(column ? { column } : {}),
          ...(fixed && suggestion ? { suggestions: [{ messageId: suggestion, output: fixed }] } : {}),
        })),
      })),
    });
  }
}

const card = "rounded-xl border p-6";

check(
  "nested-cards",
  null,
  [
    // Two cards next to each other are not nested.
    `<div className="grid"><div className="card">A</div><div className="card">B</div></div>`,
    `<><Card>A</Card><Card>B</Card></>`,
    `<Card><CardHeader>Plan</CardHeader><CardContent className="p-6">Pro</CardContent></Card>`,
    // A badge, a field and a code block have a border too, but they are not cards.
    `<Card><span className="rounded-full border px-2 py-1">New</span><input className="rounded-lg border px-3 py-3" /></Card>`,
    `<Card><pre className="rounded-lg border p-4">npm ci</pre></Card>`,
    // A dialog is drawn above the page, and a prop is not a child.
    `<Card><Dialog><DialogContent className="${card}">Sure?</DialogContent></Dialog></Card>`,
    `<Card footer={<Card>Total</Card>}>Plan</Card>`,
    // Unknown classes are not guessed.
    `<div className={\`rounded-xl \${look}\`}><div className={styles.card}>A</div></div>`,
    // The border and the padding belong to two different states.
    `<Card><div className={cn("rounded-xl", open ? "border" : "p-6")}>A</div></Card>`,
  ],
  [
    { code: `<div className="${card}"><div className="${card}">A</div></div>`, id: "nested" },
    { code: `<div className="card"><section><div className="card">A</div></section></div>`, id: "nested" },
    { code: `<Card>\n  <ul>{plans.map((plan) => <li key={plan.id} className="rounded-lg shadow-sm px-4 py-3">{plan.name}</li>)}</ul>\n</Card>`, id: "nested", line: 2 },
    { code: `<Card><div className={cn("rounded-xl p-6", active && "border")}>A</div></Card>`, id: "nested" },
    { code: `<Card><Card><Card>A</Card></Card></Card>`, id: "nested", count: 2 },
  ],
);

check(
  "ai-purple-gradient",
  null,
  [
    `<div className="bg-gradient-to-r from-emerald-500 to-teal-600" />`,
    `<div className="bg-gradient-to-r from-blue-500 to-cyan-500" />`,
    // One brand purple to transparent, and a pale tint, are normal backgrounds.
    `<div className="bg-gradient-to-t from-purple-600 to-transparent" />`,
    `<div className="bg-gradient-to-b from-indigo-50 to-blue-100" />`,
    // No gradient: the stops do nothing.
    `<div className="from-purple-500 to-blue-500" />`,
    `<div className={\`bg-gradient-to-r from-\${color}-500 to-blue-500\`} />`,
    `<div style={{ background: "linear-gradient(90deg, #0f766e 0%, #65a30d 100%)" }} />`,
    `<div style={{ color: "#764ba2" }} />`,
  ],
  [
    { code: `<div className="bg-gradient-to-r from-purple-500 to-blue-500" />`, id: "gradient", column: 34 },
    { code: `<div className={cn("bg-gradient-to-r", "from-purple-500", "to-blue-500")} />`, id: "gradient" },
    { code: `<div className="bg-linear-to-br from-indigo-600/80 via-violet-500 to-pink-500" />`, id: "gradient" },
    { code: `const hero = cva("bg-gradient-to-r", { variants: { look: { loud: "from-violet-500 to-pink-500" } } });`, id: "gradient" },
    { code: `<div style={{ background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)" }} />`, id: "gradient" },
  ],
);

check(
  "gradient-text",
  null,
  [`<h1 className="text-teal-900">Hi</h1>`, `<h1 className="bg-clip-text">Hi</h1>`, `<i className="text-transparent" />`],
  [
    { code: `<h1 className="bg-gradient-to-r from-red-500 to-amber-500 bg-clip-text text-transparent">Hi</h1>`, id: "text" },
    { code: `<h1 className={clsx("text-transparent", { "bg-clip-text": loud })}>Hi</h1>`, id: "text" },
  ],
);

check(
  "transition-all",
  "useTransition",
  [
    `<a className="transition-colors" />`,
    `<a className="my-transition-all" />`,
    `<a className={\`transition-\${kind}\`} />`,
    `<a style={{ transition: "opacity 0.2s" }} />`,
    `const words = ["transition-all"];`,
  ],
  [
    { code: `<a className="p-2 transition-all duration-200" />`, id: "all", column: 19, fixed: `<a className="p-2 transition duration-200" />` },
    { code: `<a className={cn("p-2", big && "md:transition-all")} />`, id: "all", fixed: `<a className={cn("p-2", big && "md:transition")} />` },
    { code: `<a className={\`transition-all \${extra}\`} />`, id: "all", fixed: `<a className={\`transition \${extra}\`} />` },
    { code: `const button = cva("transition-all", { variants: {} });`, id: "all", fixed: `const button = cva("transition", { variants: {} });` },
    // The width is animated on purpose, so there is no quick fix that would break it.
    { code: `<a className="w-4 transition-all hover:w-8" />`, id: "all" },
    { code: `<a style={{ transition: "all 0.3s ease" }} />`, id: "all" },
  ],
);

check(
  "clickable-div",
  null,
  [
    `<button type="button" onClick={open}>Open</button>`,
    `<div role="button" tabIndex={0} onClick={open} onKeyDown={key}>Open</div>`,
    `<div onClick={(event) => event.stopPropagation()}>Menu</div>`,
    `<div {...dragProps} onClick={open}>Row</div>`,
    // The link inside is the way in for the keyboard.
    `<li onClick={open}><a href="/plan">Plan</a></li>`,
    `<div aria-hidden="true" onClick={close} />`,
    `<Row onClick={open}>Plan</Row>`,
  ],
  [
    { code: `<div onClick={open}>Open</div>`, id: "click" },
    { code: `<span className="underline" onClick={() => { event.stopPropagation(); open(); }}>Open</span>`, id: "click" },
  ],
);

check(
  "outline-none-without-focus",
  "addRing",
  [
    `<button className="outline-none focus-visible:ring-2">Save</button>`,
    `<input className="focus:outline-none focus:border-blue-600" />`,
    `<label className="focus-within:ring-2"><input className="outline-none" /></label>`,
    `<div tabIndex={-1} className="outline-none">Panel</div>`,
    `<input className={cn("outline-none", styles.field)} />`,
    `<input className="peer sr-only outline-none" />`,
  ],
  [
    { code: `<button className="px-3 outline-none">Save</button>`, id: "noFocus", fixed: `<button className="px-3 outline-none focus-visible:ring-2">Save</button>` },
    { code: `<input className={cn("focus:outline-none", wide && "w-full")} />`, id: "noFocus", fixed: `<input className={cn("focus:outline-none focus-visible:ring-2", wide && "w-full")} />` },
    { code: `<div tabIndex={0} className="outline-none">Row</div>`, id: "noFocus", fixed: `<div tabIndex={0} className="outline-none focus-visible:ring-2">Row</div>` },
  ],
);

check(
  "emoji-only-control",
  null,
  [
    `<button aria-label="Launch">🚀</button>`,
    `<button>🚀 Launch</button>`,
    `<button><span>🚀</span><span className="sr-only">Launch</span></button>`,
    `<button>×</button>`,
    `<button>{icon}</button>`,
    `<span>🚀</span>`,
  ],
  [
    { code: `<button>🚀</button>`, id: "emoji" },
    { code: `<a href="/x"><span aria-hidden="true">❤️</span></a>`, id: "emoji" },
    { code: `<Button size="icon">{"👩‍💻"}</Button>`, id: "emoji" },
  ],
);

check(
  "emoji-heading",
  "remove",
  [`<h2>Deploy in one command</h2>`, `<p>🚀 Deployed</p>`, `<h2>Acme™ → 2 × faster ✓</h2>`],
  [
    { code: `<h2>🚀 Deploy</h2>`, id: "emoji", fixed: `<h2>Deploy</h2>` },
    { code: `<h3>{"Ship it ✨"}</h3>`, id: "emoji", fixed: `<h3>{"Ship it"}</h3>` },
    { code: `<h2>\n  Ship it ✨\n</h2>`, id: "emoji", fixed: `<h2>\n  Ship it\n</h2>` },
    { code: `<h3>Fast ⚡ builds</h3>`, id: "emoji", fixed: `<h3>Fast builds</h3>` },
  ],
);

check(
  "generic-error-copy",
  null,
  [
    `<p>We could not save the invoice. Press Save again.</p>`,
    `<p>Something went wrong while we sent the invoice.</p>`,
    `<div><h2>Something went wrong</h2><p>{error.message}</p></div>`,
    `<div><h2>Something went wrong</h2><p>The bank refused the card ending in 4242.</p></div>`,
    `<p>Something went wrong: {reason}</p>`,
    `<p>Something went wrong. {reason}</p>`,
    `<Alert title="Something went wrong" description={reason} />`,
    `toast.error("Something went wrong", { description: reason });`,
    `throw new Error("Something went wrong");`,
  ],
  [
    { code: `<p>Oops! Something went wrong.</p>`, id: "generic" },
    { code: `<p>An unexpected error occurred. Please try again later.</p>`, id: "generic" },
    { code: `<p>{failed ? "Something went wrong" : "Saved"}</p>`, id: "generic" },
    { code: `<div><h2>Oops!</h2><p>Please try again later.</p><button>Retry</button></div>`, id: "generic" },
    { code: `<p>Something went wrong {/* TODO */}</p>`, id: "generic" },
    { code: `<Alert title="An error occurred" />`, id: "generic" },
    { code: `toast.error("Something went wrong. Please try again.");`, id: "generic" },
    { code: `setError("An unexpected error occurred");`, id: "generic" },
  ],
);

check(
  "filler-copy",
  null,
  [`<p>Send an invoice in two minutes.</p>`, `<p>Unlock the door with your phone.</p>`, `<p className="elevate your">Hi</p>`],
  [
    { code: `<h1>Unlock your potential</h1>`, id: "filler" },
    { code: `<Hero subtitle="Take your online store to the next level" />`, id: "filler" },
    { code: `const features = [{ title: "Sync", description: "Seamlessly integrate with your tools" }];`, id: "filler" },
  ],
);

check(
  "placeholder-content",
  null,
  [
    `<input placeholder="Jane Doe" />`,
    `<p>{member.name}</p>`,
    `<img src="/team/mia.jpg" alt="" />`,
    `<Skeleton src="https://placehold.co/40" />`,
  ],
  [
    { code: `<p>Lorem ipsum dolor sit amet</p>`, id: "text" },
    { code: `const people = [{ text: "John Doe said yes" }];`, id: "text" },
    { code: `<img src="https://placehold.co/400x300" alt="" />`, id: "image" },
    { code: `<Image src={"/placeholder.svg"} alt="" />`, id: "image" },
  ],
);

check(
  "dead-link",
  null,
  [`<a href="/pricing">Pricing</a>`, `<a href="#plans">Plans</a>`, `<a href="#">Back to top</a>`, `<a href={url}>Docs</a>`, `<a>Docs</a>`],
  [
    { code: `<a href="#">Pricing</a>`, id: "dead" },
    { code: `<Link to="">Docs</Link>`, id: "dead" },
    { code: `<a href="#" onClick={open}>Open</a>`, id: "button" },
    { code: `<a href={"javascript:void(0)"}>Open</a>`, id: "dead" },
  ],
);

check(
  "pulsing-dot",
  null,
  [
    `<span className="size-2 rounded-full bg-green-600" />`,
    `<div className="size-10 animate-pulse rounded-full bg-slate-200" />`,
    `<div className="h-4 w-40 animate-pulse rounded bg-slate-200" />`,
  ],
  [
    { code: `<span className="size-2 rounded-full bg-green-500 animate-pulse" />`, id: "dot" },
    { code: `<span className={cn("h-2 w-2 rounded-full", live && "motion-safe:animate-ping")} />`, id: "dot" },
  ],
);

check(
  "icon-tile",
  null,
  [
    `<li><BoltIcon /><h3>Fast</h3></li>`,
    `<li><div className="size-12 rounded-lg bg-blue-100"><BoltIcon /></div><p>Fast</p></li>`,
    `<li><div className="size-12 rounded-full bg-blue-100">MB</div><h3>Mia</h3></li>`,
    `<button className="size-10 rounded-lg bg-blue-100"><BoltIcon /></button>`,
  ],
  [
    { code: `<li><div className="size-12 rounded-lg bg-blue-100"><BoltIcon /></div><h3>Fast</h3></li>`, id: "tile" },
    { code: `<li>\n  <div className="flex h-10 w-10 rounded-full bg-blue-100">\n    <svg />\n  </div>\n  <CardTitle>Fast</CardTitle>\n</li>`, id: "tile", line: 2 },
  ],
);

check(
  "unsourced-stat",
  null,
  [
    `<dl>{/* source: billing export */}<dd>10,000+</dd></dl>`,
    `<div data-source="billing"><p><b>99.9%</b></p></div>`,
    `// source: status page, 2026-11\nconst stats = [{ value: "99.9%", label: "Uptime" }];`,
    `<dd>{count}+</dd>`,
    `<p>Node 22+</p>`,
    `<td>42</td>`,
  ],
  [
    { code: `<dd>10,000+</dd>`, id: "stat" },
    { code: `<dd>99.9%</dd>`, id: "stat" },
    { code: `<p>Trusted by 5,000+ teams</p>`, id: "stat" },
    { code: `const stats = [{ value: "50K+", label: "Users" }];`, id: "stat" },
  ],
);
