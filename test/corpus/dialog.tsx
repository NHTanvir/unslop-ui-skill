import * as Dialog from "@radix-ui/react-dialog";
import type { ReactNode } from "react";

export function ConfirmDialog({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  return (
    <section className="rounded-xl border p-6">
      <Dialog.Root open={open} onOpenChange={onClose}>
        <Dialog.DialogContent className="fixed inset-0 m-auto h-fit max-w-md rounded-xl border bg-white p-6 shadow-xl outline-none">
          <Dialog.Title className="text-lg font-semibold">{title}</Dialog.Title>
          <div className="mt-2 text-slate-600">{children}</div>
          <button type="button" aria-label="Close" className="absolute right-4 top-4 rounded focus-visible:ring-2" onClick={onClose}>
            ×
          </button>
        </Dialog.DialogContent>
      </Dialog.Root>
    </section>
  );
}
