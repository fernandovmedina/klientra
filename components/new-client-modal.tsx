"use client";

import { useState } from "react";
import { addClient } from "@/lib/db";
import { parseMoney } from "@/lib/money";
import { amountError, MoneyField, Remaining, TextField } from "./fields";
import { Modal } from "./modal";

type Props = { onSaved: () => Promise<void>; onClose: () => void };

export function NewClientModal({ onSaved, onClose }: Props) {
  const [name, setName] = useState("");
  const [totalText, setTotalText] = useState("");
  const [hasDeposit, setHasDeposit] = useState(false);
  const [depositText, setDepositText] = useState("");

  const total = parseMoney(totalText);
  const deposit = hasDeposit ? parseMoney(depositText) : 0;
  const depositError = hasDeposit
    ? amountError(depositText, deposit, total)
    : null;
  const depositReady =
    !hasDeposit || (deposit !== null && deposit > 0 && !depositError);

  return (
    <Modal
      title="Nuevo cliente"
      submitLabel="Guardar"
      canSubmit={Boolean(name.trim()) && Boolean(total) && depositReady}
      onClose={onClose}
      onSubmit={async () => {
        await addClient(name.trim(), total ?? 0, deposit ?? 0);
        await onSaved();
      }}
    >
      <TextField label="Nombre" value={name} onChange={setName} />
      <MoneyField
        label="Total que debe"
        value={totalText}
        onChange={setTotalText}
        error={amountError(totalText, total)}
      />
      <label className="flex min-h-11 items-center justify-between gap-3 font-medium">
        ¿Deja abono?
        <input
          type="checkbox"
          checked={hasDeposit}
          onChange={(event) => setHasDeposit(event.target.checked)}
          className="size-6 accent-accent"
        />
      </label>
      {hasDeposit && (
        <MoneyField
          label="Monto del abono"
          value={depositText}
          onChange={setDepositText}
          error={depositError}
        />
      )}
      {total !== null && !depositError && (
        <Remaining cents={total - (deposit ?? 0)} />
      )}
    </Modal>
  );
}
