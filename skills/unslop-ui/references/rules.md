# Rules of unslop-ui

<!-- Written by `npm run docs` from src/rules. Do not edit by hand. -->

- [ai-purple-gradient](#ai-purple-gradient)
- [clickable-div](#clickable-div)
- [dead-link](#dead-link)
- [emoji-only-control](#emoji-only-control)
- [generic-error-copy](#generic-error-copy)
- [gradient-text](#gradient-text)
- [nested-cards](#nested-cards)
- [outline-none-without-focus](#outline-none-without-focus)
- [placeholder-content](#placeholder-content)
- [transition-all](#transition-all)
- [emoji-heading](#emoji-heading)
- [filler-copy](#filler-copy)
- [icon-tile](#icon-tile)
- [pulsing-dot](#pulsing-dot)
- [unsourced-stat](#unsourced-stat)

## ai-purple-gradient

No purple-to-blue or purple-to-pink gradient. Config: recommended, strict.

This gradient is the default look of generated pages, so it says nothing about the product. The rule needs at least two strong colour stops, all of them from blue to pink and one of them purple. It reads Tailwind classes and hex colours in CSS strings.

Bad:
```jsx
<section className="bg-gradient-to-r from-purple-500 to-blue-500" />
```

Good:
```jsx
<section className="bg-brand" />
```

## clickable-div

Use a button or a link for clicks. Config: recommended, strict.

A `div` with `onClick` cannot be reached with the Tab key and a screen reader does not announce it as a control. Elements with a `role`, with spread props or with a real control inside are not reported, because the keyboard path may be there.

Bad:
```jsx
<div onClick={openPlan}>Change plan</div>
```

Good:
```jsx
<button type="button" onClick={openPlan}>Change plan</button>
```

## dead-link

No links that go nowhere. Config: recommended, strict.

`href="#"` jumps to the top of the page and puts a useless step into the browser history. A "Back to top" link is the one real use and is not reported.

Bad:
```jsx
<a href="#">Pricing</a>
```

Good:
```jsx
<a href="/pricing">Pricing</a>
```

## emoji-only-control

No button or link with only an emoji in it. Config: recommended, strict.

A screen reader announces the emoji's own name, such as "rocket", and not what the button does. The drawing also differs on every system and ignores the text colour.

Bad:
```jsx
<button type="button" onClick={launch}>🚀</button>
```

Good:
```jsx
<button type="button" onClick={launch} aria-label="Launch the campaign"><RocketIcon /></button>
```

## generic-error-copy

Error messages say what failed. Config: recommended, strict.

"Oops! Something went wrong" tells people nothing they can act on. Name the thing that failed and the next step. The text passes as a title when details follow it, such as `{error.message}` or a sentence with the reason.

Bad:
```jsx
<p role="alert">Oops! Something went wrong. Please try again later.</p>
```

Good:
```jsx
<p role="alert">We could not save the invoice. Check your connection and press Save again.</p>
```

## gradient-text

No gradient-filled text. Config: recommended, strict.

The fill makes a headline harder to read, its contrast changes from letter to letter, and it disappears in forced-colours mode. Size, weight and one solid colour give the same emphasis.

Bad:
```jsx
<h1 className="bg-gradient-to-r from-teal-500 to-lime-500 bg-clip-text text-transparent">Ship faster</h1>
```

Good:
```jsx
<h1 className="text-5xl font-semibold text-teal-900">Ship faster</h1>
```

## nested-cards

No card inside another card. Config: recommended, strict.

A box in a box adds a second border, a second radius and double padding, and the reader can no longer see which group matters. The rule looks at real parent elements, so two cards next to each other are never reported. Dialogs and popovers start a new layer and are ignored.

Bad:
```jsx
<Card><div className="rounded-xl border p-4">Plan</div></Card>
```

Good:
```jsx
<Card><div className="border-t pt-4">Plan</div></Card>
```

## outline-none-without-focus

Do not remove the focus outline without a replacement. Config: recommended, strict. Has a quick fix.

Without an outline a keyboard user cannot see where they are. The rule checks controls and elements with `tabIndex={0}`. It is silent when another focus style is there, when a parent uses `focus-within:`, and when part of the class list is only known at run time.

Bad:
```jsx
<button className="rounded px-3 outline-none">Save</button>
```

Good:
```jsx
<button className="rounded px-3 outline-none focus-visible:ring-2">Save</button>
```

## placeholder-content

No placeholder text or images. Config: recommended, strict.

Sample text and stock placeholder images tend to stay until a customer finds them. The `placeholder` prop of an input is not checked, because "Jane Doe" is a fair hint there.

Bad:
```jsx
<figure><img src="https://placehold.co/400" alt="" /><figcaption>Jane Doe</figcaption></figure>
```

Good:
```jsx
<figure><img src={member.photo} alt="" /><figcaption>{member.name}</figcaption></figure>
```

## transition-all

Name the properties instead of `transition-all`. Config: recommended, strict. Has a quick fix.

It animates every property that changes, including width, height and padding, which makes the browser lay out the page on each frame. Tailwind's `transition` covers colours, opacity, shadow, filter and transform.

Bad:
```jsx
<button className="transition-all hover:bg-slate-800">Save</button>
```

Good:
```jsx
<button className="transition-colors hover:bg-slate-800">Save</button>
```

## emoji-heading

No emoji in headings. Config: strict. Has a quick fix.

An emoji before every heading is decoration that carries no meaning, and a screen reader reads it out each time. Some brands do write this way, so the rule is only in `strict`.

Bad:
```jsx
<h2>🚀 Deploy in one command</h2>
```

Good:
```jsx
<h2>Deploy in one command</h2>
```

## filler-copy

No marketing phrases that fit any product. Config: strict.

If a sentence could stand on the page of any other product, it does not help the reader decide. Say what the product does, for whom, with a number or a name. Wording is a brand choice, so the rule is only in `strict`.

Bad:
```jsx
<p>Unlock your potential with cutting-edge solutions.</p>
```

Good:
```jsx
<p>Send an invoice in two minutes and see when the client opens it.</p>
```

## icon-tile

No tinted icon square above every heading. Config: strict.

A small icon in a rounded, tinted box above a heading is the feature card that every generated page has. The icon repeats the heading and pushes the text down. It is a matter of taste, so the rule is only in `strict`.

Bad:
```jsx
<li><div className="flex size-12 items-center justify-center rounded-lg bg-blue-100"><BoltIcon /></div><h3>Fast builds</h3></li>
```

Good:
```jsx
<li><h3>Builds finish in 40 seconds</h3></li>
```

## pulsing-dot

No blinking status dot as decoration. Config: strict.

A dot that pulses forever says "this is live right now" and keeps pulling the eye. Keep it for a state that really changes, and stop it for people who ask for less motion. A recording or online marker can be right, so the rule is only in `strict`. Larger shapes, such as a loading skeleton, are ignored.

Bad:
```jsx
<span className="size-2 rounded-full bg-green-500 animate-pulse" />
```

Good:
```jsx
<span className="size-2 rounded-full bg-green-600" />
```

## unsourced-stat

Numbers in marketing copy need a source. Config: strict.

"10,000+" and "99.9%" are the numbers a generated page makes up. The rule cannot know if yours is true, so it is only in `strict`. It is silent when a `source:` comment stands close to the number, or when a parent has a `data-source` prop.

Bad:
```jsx
<dl><dt>Active users</dt><dd>10,000+</dd></dl>
```

Good:
```jsx
<dl>{/* source: billing export, 2026-11-30 */}<dt>Paying teams</dt><dd>1,240+</dd></dl>
```
