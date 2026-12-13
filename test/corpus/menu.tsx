import { useRef, type KeyboardEvent, type ReactNode } from "react";

export function Menu({ items, children }: { items: { id: string; label: string; run: () => void }[]; children: ReactNode }) {
  const list = useRef<HTMLDivElement>(null);

  function move(event: KeyboardEvent) {
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    event.preventDefault();
    const next = event.key === "ArrowDown" ? "nextElementSibling" : "previousElementSibling";
    (document.activeElement?.[next] as HTMLElement | null)?.focus();
  }

  return (
    <div className="relative" onClick={(event) => event.stopPropagation()}>
      {children}
      <div ref={list} role="menu" tabIndex={-1} onKeyDown={move} className="absolute mt-1 rounded-lg border bg-white p-1 shadow-lg outline-none">
        {items.map((item) => (
          <button key={item.id} type="button" role="menuitem" onClick={item.run} className="block w-full px-3 py-2 text-left outline-none focus:bg-slate-100">
            {item.label}
          </button>
        ))}
      </div>
    </div>
  );
}
