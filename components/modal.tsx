"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

type Props = {
  title: string;
  submitLabel: string;
  canSubmit: boolean;
  onSubmit: () => Promise<void>;
  onClose: () => void;
  children: ReactNode;
};

/** Formulario dentro de un <dialog> nativo: foco, Escape y botón atrás los maneja el navegador. */
export function Modal({
  title,
  submitLabel,
  canSubmit,
  onSubmit,
  onClose,
  children,
}: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog || dialog.open) return;
    dialog.showModal();
    // Abre el teclado directo en el primer campo de texto.
    dialog.querySelector<HTMLInputElement>("input:not([type=radio])")?.focus();
  }, []);

  async function submit() {
    if (!canSubmit || saving) return;
    setSaving(true);
    setFailed(false);
    try {
      await onSubmit();
      ref.current?.close();
    } catch {
      setFailed(true);
      setSaving(false);
    }
  }

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      aria-labelledby="modal-title"
      className="mx-auto mt-[max(3rem,10dvh)] max-h-[85dvh] w-[calc(100%-2rem)] max-w-sm overflow-y-auto rounded-2xl bg-surface p-5 text-ink backdrop:bg-black/50"
    >
      <form
        noValidate
        autoComplete="off"
        className="flex flex-col gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          void submit();
        }}
      >
        <h2 id="modal-title" className="text-xl font-semibold">
          {title}
        </h2>
        {children}
        {failed && (
          <p role="alert" className="text-danger">
            No se pudo guardar. Inténtalo de nuevo.
          </p>
        )}
        <div className="grid grid-cols-2 gap-3 pt-1">
          <button
            type="button"
            onClick={() => ref.current?.close()}
            className="h-12 rounded-xl border border-line font-medium active:bg-line"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={!canSubmit || saving}
            className="h-12 rounded-xl bg-accent font-semibold text-on-accent active:opacity-80 disabled:opacity-40"
          >
            {submitLabel}
          </button>
        </div>
      </form>
    </dialog>
  );
}
