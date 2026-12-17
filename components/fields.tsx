"use client";

import { useId } from "react";
import { formatMoney } from "@/lib/money";

const inputClass =
  "h-12 w-full rounded-xl border border-line bg-page px-3 text-lg outline-none focus:border-accent focus:ring-2 focus:ring-accent/30";

type FieldProps = {
  label: string;
  value: string;
  onChange: (value: string) => void;
};

export function TextField({ label, value, onChange }: FieldProps) {
  const id = useId();
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="font-medium">
        {label}
      </label>
      <input
        id={id}
        value={value}
        maxLength={80}
        autoCapitalize="words"
        enterKeyHint="next"
        onChange={(event) => onChange(event.target.value)}
        className={inputClass}
      />
    </div>
  );
}

export function MoneyField({
  label,
  value,
  onChange,
  error,
}: FieldProps & { error?: string | null }) {
  const id = useId();
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="font-medium">
        {label}
      </label>
      <input
        id={id}
        value={value}
        inputMode="decimal"
        placeholder="0.00"
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : undefined}
        onChange={(event) => onChange(event.target.value)}
        className={`${inputClass} tabular-nums placeholder:text-muted`}
      />
      {error && (
        <p id={`${id}-error`} role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  );
}

export function Remaining({ cents }: { cents: number }) {
  return (
    <p className="flex items-baseline justify-between gap-3 border-t border-line pt-3">
      <span className="text-muted">Restante</span>
      <output className="text-xl font-semibold tabular-nums">
        {formatMoney(cents)}
      </output>
    </p>
  );
}

/** Mensaje para un monto escrito; null si está vacío o es correcto. */
export function amountError(
  text: string,
  cents: number | null,
  max?: number | null,
): string | null {
  if (!text.trim()) return null;
  if (cents === null) return "Escribe un monto válido, por ejemplo 1500.50";
  if (max != null && cents > max) {
    return `El abono no puede ser mayor a ${formatMoney(max)}`;
  }
  return null;
}
