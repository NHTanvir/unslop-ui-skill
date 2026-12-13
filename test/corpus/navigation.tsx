import { useState } from "react";

const links = [
  { href: "/orders", label: "Orders" },
  { href: "/stock", label: "Stock" },
];

export function Navigation({ current }: { current: string }) {
  const [open, setOpen] = useState(false);
  return (
    <header className="border-b">
      <a href="#main" className="sr-only focus:not-sr-only">
        Skip to content
      </a>
      <button type="button" aria-expanded={open} aria-controls="menu" onClick={() => setOpen(!open)} className="md:hidden">
        {open ? "Close menu" : "Menu"}
      </button>
      <nav id="menu" className={`${open ? "block" : "hidden"} md:block`}>
        {links.map((link) => (
          <a
            key={link.href}
            href={link.href}
            aria-current={current === link.href ? "page" : undefined}
            className={`px-3 py-2 transition-opacity ${current === link.href ? "font-semibold" : "opacity-80 hover:opacity-100"}`}
          >
            {link.label}
          </a>
        ))}
      </nav>
      <footer>
        <a href="#">Back to top</a>
      </footer>
    </header>
  );
}
