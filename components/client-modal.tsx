"use client";

import { useState } from "react";
import { addDebt, addPayment, remainingOf, type Client } from "@/lib/db";
import { formatMoney, parseMoney } from "@/lib/money";
import { amountError, MoneyField, Remaining } from "./fields";
import { Modal } from "./modal";

type Props = {
  client: Client;
  onSaved: () => Promise<void>;
  onClose: () => void;
};

const MODES = [
  { value: "payment", label: "Abono" },
  { value: "debt", label: "Nueva deuda" },
] as const;

type Mode = (typeof MODES)[number]["value"];

export function ClientModal({ client, onSaved, onClose }: Props) {
  const owed = remainingOf(client);
  const settled = owed === 0;
  // Quien ya liquidó no tiene nada que abonar: solo puede sumar deuda.
  const [mode, setMode] = useState<Mode>(settled ? "debt" : "payment");
  const [text, setText] = useState("");

  const isDebt = mode === "debt";
  const amount = parseMoney(text);
  const error = amountError(text, amount, isDebt ? null : owed);
  const change = error ? 0 : (amount ?? 0);

  return (
    <Modal
      title={client.name}
      submitLabel={isDebt ? "Agregar" : "Abonar"}
      canSubmit={Boolean(amount) && !error}
      onClose={onClose}
      onSubmit={async () => {
        await (isDebt ? addDebt : addPayment)(client.id, amount ?? 0);
        await onSaved();
      }}
    >
      <p className="-mt-3 text-muted">
        {settled ? "Liquidado" : `Debe ${formatMoney(owed)}`}
      </p>
      {!settled && (
        <fieldset className="grid grid-cols-2 gap-1 rounded-xl bg-page p-1">
          <legend className="sr-only">Tipo de movimiento</legend>
          {MODES.map(({ value, label }) => (
            <label
              key={value}
              className="grid min-h-11 place-items-center rounded-lg font-medium text-muted has-checked:bg-accent has-checked:text-on-accent has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent"
            >
              <input
                type="radio"
                name="mode"
                value={value}
                checked={mode === value}
                onChange={() => setMode(value)}
                className="sr-only"
              />
              {label}
            </label>
          ))}
        </fieldset>
      )}
      <MoneyField
        label={isDebt ? "Monto de la nueva deuda" : "Monto del abono"}
        value={text}
        onChange={setText}
        error={error}
      />
      <Remaining cents={isDebt ? owed + change : owed - change} />
    </Modal>
  );
}
